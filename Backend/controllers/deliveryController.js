import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import validator from 'validator'
import riderModel from '../models/riderModel.js'
import orderModel from '../models/orderModel.js'
import userModel from '../models/userModel.js'
import { CASH_FIRST_MESSAGE, cashPending, orderView, paymentMethodOf, stageOf } from './orderRules.js'

// Delivered orders stay on the partner's list for this long, so they can look back at today's work.
const RECENT_MS = 24*60*60*1000;

const PHONE = /^\+?\d{10,13}$/;
const cleanName = (value)=>String(value ?? "").trim();
const cleanEmail = (value)=>String(value ?? "").trim().toLowerCase();
const cleanPhone = (value)=>String(value ?? "").replace(/[\s-]/g,"");

const findPartner = async (req,res)=>{
    const rider = req.body.id ? await riderModel.findById(req.body.id) : null;
    if (!rider) res.status(404).json({success:false,message:"Delivery partner not found"});
    return rider;
}

const partnerView = (rider)=>({
    _id:String(rider._id),
    name:rider.name,
    email:rider.email,
    phone:rider.phone,
    active:rider.active!==false,
    createdAt:rider.createdAt ?? null,
});

// ---------- Admin ----------

// Admin only: creates a delivery partner account. Body: { name, email, phone, password }.
const addPartner = async (req,res)=>{
    try {
        const name = cleanName(req.body.name);
        const email = cleanEmail(req.body.email);
        const phone = cleanPhone(req.body.phone);
        const password = String(req.body.password ?? "");
        if (!name) return res.status(400).json({success:false,message:"Please enter a name"});
        if (!validator.isEmail(email)) return res.status(400).json({success:false,message:"Please enter a valid email"});
        if (!PHONE.test(phone)) return res.status(400).json({success:false,message:"Please enter a valid phone number"});
        if (password.length<8) return res.status(400).json({success:false,message:"Password must be at least 8 characters"});
        if (await riderModel.findOne({email})) return res.status(409).json({success:false,message:"A delivery partner with this email already exists"});

        const rider = new riderModel({name,email,phone,password:await bcrypt.hash(password,10)});
        await rider.save();
        res.json({success:true,message:"Delivery partner added",data:partnerView(rider)});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: all partners with how many deliveries they have on the way and done.
const listPartners = async (req,res)=>{
    try {
        const [riders,orders] = await Promise.all([riderModel.find({}),orderModel.find({})]);
        const data = riders.map((rider)=>{
            const mine = orders.filter((order)=>String(order.riderId)===String(rider._id));
            return {
                ...partnerView(rider),
                onTheWay:mine.filter((order)=>stageOf(order.status)==="Dispatched").length,
                delivered:mine.filter((order)=>stageOf(order.status)==="Delivered").length,
            };
        }).sort((a,b)=>a.name.localeCompare(b.name));
        res.json({success:true,data});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: switches a partner's login off or back on. Body: { id, active }.
const setPartnerActive = async (req,res)=>{
    try {
        const rider = req.body.id ? await riderModel.findById(req.body.id) : null;
        if (!rider) return res.status(404).json({success:false,message:"Delivery partner not found"});
        const active = req.body.active===true;
        await riderModel.findByIdAndUpdate(rider._id,{active});
        res.json({success:true,message:active ? "Delivery partner can log in again" : "Delivery partner switched off"});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: changes a partner's name, login email and/or phone. Body: { id, name?, email?, phone? }.
// Fields left out stay the same. The partner stays logged in; next time they log in with the new email.
const updatePartner = async (req,res)=>{
    try {
        const rider = await findPartner(req,res);
        if (!rider) return;
        const changes = {};
        if (req.body.name!==undefined) {
            changes.name = cleanName(req.body.name);
            if (!changes.name) return res.status(400).json({success:false,message:"Please enter a name"});
        }
        if (req.body.email!==undefined) {
            changes.email = cleanEmail(req.body.email);
            if (!validator.isEmail(changes.email)) return res.status(400).json({success:false,message:"Please enter a valid email"});
            const owner = await riderModel.findOne({email:changes.email});
            if (owner && String(owner._id)!==String(rider._id)) return res.status(409).json({success:false,message:"A delivery partner with this email already exists"});
        }
        if (req.body.phone!==undefined) {
            changes.phone = cleanPhone(req.body.phone);
            if (!PHONE.test(changes.phone)) return res.status(400).json({success:false,message:"Please enter a valid phone number"});
        }
        if (Object.keys(changes).length===0) return res.status(400).json({success:false,message:"Nothing to change"});
        await riderModel.findByIdAndUpdate(rider._id,changes);
        res.json({success:true,message:"Delivery partner updated",data:{...partnerView(rider),...changes}});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: sets a new password for a partner. Body: { id, password }.
// Every device the partner is logged in on is logged out; they log in again with the new password.
const resetPartnerPassword = async (req,res)=>{
    try {
        const rider = await findPartner(req,res);
        if (!rider) return;
        const password = String(req.body.password ?? "");
        if (password.length<8) return res.status(400).json({success:false,message:"Password must be at least 8 characters"});
        await riderModel.findByIdAndUpdate(rider._id,{
            password:await bcrypt.hash(password,10),
            sessionVersion:(rider.sessionVersion ?? 0)+1,
        });
        res.json({success:true,message:`Password changed. ${rider.name} must log in again with the new password.`});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: deletes a partner account for good. Body: { id }.
// Refused while the partner still has orders on the way. Their past orders keep the partner's name.
const deletePartner = async (req,res)=>{
    try {
        const rider = await findPartner(req,res);
        if (!rider) return;
        const orders = await orderModel.find({riderId:String(rider._id)});
        const onTheWay = orders.filter((order)=>stageOf(order.status)==="Dispatched").length;
        if (onTheWay>0) {
            return res.status(409).json({success:false,message:`${rider.name} has ${onTheWay} order${onTheWay===1 ? "" : "s"} on the way. Give ${onTheWay===1 ? "it" : "them"} to another partner on the Delivery page, or mark ${onTheWay===1 ? "it" : "them"} delivered, before deleting.`});
        }
        for (const order of orders) await orderModel.findByIdAndUpdate(order._id,{riderName:rider.name});
        await riderModel.findByIdAndDelete(rider._id);
        res.json({success:true,message:`${rider.name} was deleted`});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// ---------- Delivery partner ----------

const loginPartner = async (req,res)=>{
    try {
        const email = String(req.body.email ?? "").trim().toLowerCase();
        const rider = email ? await riderModel.findOne({email}) : null;
        const matches = rider ? await bcrypt.compare(String(req.body.password ?? ""),rider.password) : false;
        if (!matches) return res.status(401).json({success:false,message:"Invalid Credential"});
        if (rider.active===false) return res.status(403).json({success:false,message:"Your account is switched off. Please contact the cafe."});
        const token = jwt.sign({id:String(rider._id),role:"delivery",v:rider.sessionVersion ?? 0},process.env.JWT_SECRET,{expiresIn:"7d"});
        res.json({success:true,token,name:rider.name});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Partner's own orders: the ones on the way, and the ones delivered in the last 24 hours.
const myDeliveries = async (req,res)=>{
    try {
        const [orders,users] = await Promise.all([orderModel.find({riderId:req.riderId}),userModel.find({})]);
        // Only what a delivery needs: the customer's name and phone.
        const customers = new Map(users.map((user)=>[String(user._id),{name:user.name,phone:user.phone ?? null}]));
        const now = Date.now();
        const data = orders
            .filter((order)=>{
                const stage = stageOf(order.status);
                return stage==="Dispatched" || (stage==="Delivered" && now-new Date(order.deliveredAt).getTime()<RECENT_MS);
            })
            .map((order)=>{ const {userId,riderId,rider,feedback,...view} = orderView(order,{customers}); return view; })
            .sort((a,b)=>new Date(a.etaAt ?? a.date)-new Date(b.etaAt ?? b.date));
        res.json({success:true,data,partner:{name:req.rider.name},serverTime:new Date().toISOString()});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

const findMyOrder = async (req,res)=>{
    const order = req.body.orderId ? await orderModel.findById(req.body.orderId) : null;
    // Orders given to someone else are reported as not found.
    if (!order || String(order.riderId)!==req.riderId) {
        res.status(404).json({success:false,message:"Order not found"});
        return null;
    }
    if (stageOf(order.status)!=="Dispatched") {
        res.status(409).json({success:false,message:"This order is not out for delivery"});
        return null;
    }
    return order;
}

// Partner records that the customer paid the order amount in cash.
const collectCash = async (req,res)=>{
    try {
        const order = await findMyOrder(req,res);
        if (!order) return;
        if (paymentMethodOf(order)!=="cod") return res.status(409).json({success:false,message:"This order was paid online. No cash to collect."});
        if (order.payment) return res.status(409).json({success:false,message:"Cash is already marked as received"});
        await orderModel.findByIdAndUpdate(order._id,{payment:true,cashCollectedAt:new Date().toISOString()});
        res.json({success:true,message:`Cash Rs.${order.amount} received`});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Partner marks the order delivered. Cash orders need the cash recorded first.
const markDelivered = async (req,res)=>{
    try {
        const order = await findMyOrder(req,res);
        if (!order) return;
        if (cashPending(order)) return res.status(409).json({success:false,message:CASH_FIRST_MESSAGE});
        await orderModel.findByIdAndUpdate(order._id,{status:"Delivered",deliveredAt:new Date().toISOString()});
        res.json({success:true,message:"Order delivered"});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

export {addPartner,listPartners,setPartnerActive,updatePartner,resetPartnerPassword,deletePartner,loginPartner,myDeliveries,collectCash,markDelivered}
