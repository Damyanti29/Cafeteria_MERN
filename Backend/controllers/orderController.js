import orderModel from "../models/orderModel.js";
import userModel from '../models/userModel.js'
import riderModel from '../models/riderModel.js'
import { randomBytes } from 'crypto'
import { STAGES, stageOf, PAYMENT_METHODS, cashPending, CASH_FIRST_MESSAGE, paymentMethodOf, orderView, riderMap } from './orderRules.js'
// import Stripe from 'stripe'

// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)


const placeOrder = async (req,res) => {


    const frontend_url = "http://localhost:5173"
    const {items,amount} = req.body;
    if (!Array.isArray(items) || items.length===0 || !(Number(amount)>0)) {
        return res.status(400).json({success:false,message:"Your cart is empty"})
    }
    const paymentMethod = req.body.paymentMethod ?? "cod";
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({success:false,message:"Please choose Cash on Delivery or Pay Online"})
    }
    try {
        const newOrder = new orderModel({
          userId:req.body.userId,
          items:req.body.items,
          amount:req.body.amount,
           address:req.body.address,
          paymentMethod,
          // Online payment is simulated: no real payment gateway is called, so it is recorded as paid with a demo reference.
          // A real gateway must confirm the payment on the server before an order is marked paid.
          payment:paymentMethod==="online",
          paymentId:paymentMethod==="online" ? `DEMO-${randomBytes(6).toString("hex").toUpperCase()}` : null,
        })

        await newOrder.save();
        // Empty the cart and keep the latest delivery details on the account.
        await userModel.findByIdAndUpdate(req.body.userId,{
            cartData:{},
            phone:req.body.address?.phone || null,
            address:req.body.address,
        });

        const line_items =req.body.items.map((item)=>({
            price_data:{
                currency:"inr",
                product_data:{
                    name:item.name,

                },

                unit_amount:item.price*100
            },
            quantity:item.quantity
        }))

        line_items.push({
            price_data:{
                currency:"inr",
                product_data:{
                    name:"Delivery Charges"
                },
                unit_amount:2*100
            },
            quantity:1
        })

        // const session = await stripe.checkout.sessions.create({
        //     line_items:line_items,
        //     mode:'payment',
        //     success_url:`${frontend_url}/verify?success=true&orderId=${newOrder._id}`,
        //     cancel_url:`${frontend_url}/verify?success=false&orderId=${newOrder._id}`

        // })
        // res.json({success:true,session_url:session.url})

        // Online payment is switched off above, so the order is confirmed directly.
        res.json({success:true,message:"Order Placed",orderId:newOrder._id,paymentId:newOrder.paymentId ?? null})

    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"})
        
    }
}
const MAX_DELIVERY_MINUTES = 240;

// Admin only: all orders, newest first, with the customer's name and email.
const listOrders = async (req,res) => {
    try {
        const [orders,users,riders] = await Promise.all([orderModel.find({}),userModel.find({}),riderModel.find({})]);
        const customers = new Map(users.map((user)=>[String(user._id),{name:user.name,email:user.email}]));
        const data = orders
            .map((order)=>orderView(order,{customers,riders:riderMap(riders)}))
            .sort((a,b)=>new Date(b.date)-new Date(a.date));
        res.json({success:true,data,serverTime:new Date().toISOString()});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Signed-in customer: their own orders, newest first.
const myOrders = async (req,res) => {
    try {
        const [orders,riders] = await Promise.all([orderModel.find({userId:req.userId}),riderModel.find({})]);
        const data = orders
            // The customer sees their delivery partner's name and phone, not internal ids.
            .map((order)=>{ const {userId,riderId,...view} = orderView(order,{riders:riderMap(riders)}); return view; })
            .sort((a,b)=>new Date(b.date)-new Date(a.date));
        // serverTime lets the website place the delivery scooter correctly even if the phone's clock is off.
        res.json({success:true,data,serverTime:new Date().toISOString()});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: moves an order to the next stage.
// Body: { orderId, status } where status is the next stage. "Dispatched" also needs { minutes } until delivery and can
// take { riderId } (the delivery partner; empty means the cafe delivers itself). Sending "Dispatched" again for an order
// already on its way changes the estimated time (and the partner, when riderId is sent).
// Cash orders cannot be marked "Delivered" until the cash is recorded (POST /api/order/cash).
const updateStatus = async (req,res) => {
    try {
        const {orderId,status} = req.body;
        const order = orderId ? await orderModel.findById(orderId) : null;
        if (!order) return res.status(404).json({success:false,message:"Order not found"});

        const current = stageOf(order.status);
        const now = new Date();
        const changes = {};

        let minutes = null;
        if (status==="Dispatched") {
            minutes = Number(req.body.minutes);
            if (!Number.isInteger(minutes) || minutes<1 || minutes>MAX_DELIVERY_MINUTES) {
                return res.status(400).json({success:false,message:`Please enter the delivery time in whole minutes, from 1 to ${MAX_DELIVERY_MINUTES}`});
            }
            changes.etaAt = new Date(now.getTime()+minutes*60000).toISOString();
            if (req.body.riderId!==undefined) {
                const riderId = req.body.riderId ? String(req.body.riderId) : null;
                if (riderId) {
                    const rider = await riderModel.findById(riderId);
                    if (!rider || rider.active===false) return res.status(400).json({success:false,message:"Please choose an active delivery partner"});
                }
                changes.riderId = riderId;
            }
        }

        if (status==="Dispatched" && current==="Dispatched") {
            await orderModel.findByIdAndUpdate(order._id,changes);
            return res.json({success:true,message:"Delivery time updated"});
        }
        if (!STAGES.includes(status) || STAGES.indexOf(status)!==STAGES.indexOf(current)+1) {
            const next = STAGES[STAGES.indexOf(current)+1];
            return res.status(409).json({success:false,message: next ? `This order is "${current}". The next step is "${next}".` : "This order is already delivered."});
        }

        if (status==="Delivered" && cashPending(order)) {
            return res.status(409).json({success:false,message:CASH_FIRST_MESSAGE});
        }

        changes.status = status;
        changes[{Accepted:"acceptedAt",Dispatched:"dispatchedAt",Delivered:"deliveredAt"}[status]] = now.toISOString();
        await orderModel.findByIdAndUpdate(order._id,changes);
        res.json({success:true,message:`Order ${status.toLowerCase()}`});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: records that the cash for an order on its way was received (when the cafe delivers it itself).
const recordCash = async (req,res) => {
    try {
        const order = req.body.orderId ? await orderModel.findById(req.body.orderId) : null;
        if (!order) return res.status(404).json({success:false,message:"Order not found"});
        if (stageOf(order.status)!=="Dispatched") return res.status(409).json({success:false,message:"This order is not out for delivery"});
        if (paymentMethodOf(order)!=="cod") return res.status(409).json({success:false,message:"This order was paid online. No cash to collect."});
        if (order.payment) return res.status(409).json({success:false,message:"Cash is already marked as received"});
        await orderModel.findByIdAndUpdate(order._id,{payment:true,cashCollectedAt:new Date().toISOString()});
        res.json({success:true,message:`Cash Rs.${order.amount} received`});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Signed-in customer: rates one of their delivered orders, once. Body: { orderId, rating 1-5, note (optional) }.
const giveFeedback = async (req,res) => {
    try {
        const {orderId} = req.body;
        const order = orderId ? await orderModel.findById(orderId) : null;
        // Someone else's order is reported as not found, so order ids cannot be probed.
        if (!order || String(order.userId)!==String(req.userId)) return res.status(404).json({success:false,message:"Order not found"});
        if (stageOf(order.status)!=="Delivered") return res.status(409).json({success:false,message:"You can rate an order after it is delivered"});
        if (order.feedback) return res.status(409).json({success:false,message:"You have already rated this order"});

        const rating = Number(req.body.rating);
        if (!Number.isInteger(rating) || rating<1 || rating>5) return res.status(400).json({success:false,message:"Please choose 1 to 5 stars"});
        const note = typeof req.body.note==="string" ? req.body.note.trim() : "";
        if (note.length>500) return res.status(400).json({success:false,message:"Please keep the note under 500 characters"});

        await orderModel.findByIdAndUpdate(order._id,{feedback:{rating,note,at:new Date().toISOString()}});
        res.json({success:true,message:"Thank you for your feedback"});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

// Admin only: all feedback, newest first, with the customer and the order.
const listFeedback = async (req,res) => {
    try {
        const [orders,users] = await Promise.all([orderModel.find({}),userModel.find({})]);
        const customers = new Map(users.map((user)=>[String(user._id),{name:user.name,email:user.email}]));
        const data = orders
            .filter((order)=>order.feedback)
            .map((order)=>({...orderView(order),customer:customers.get(String(order.userId)) ?? null}))
            .sort((a,b)=>new Date(b.feedback.at)-new Date(a.feedback.at));
        const average = data.length ? data.reduce((sum,order)=>sum+order.feedback.rating,0)/data.length : null;
        res.json({success:true,data,average});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"});
    }
}

export {placeOrder,listOrders,myOrders,updateStatus,recordCash,giveFeedback,listFeedback}


