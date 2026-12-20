import mongoose from 'mongoose'
import { createModel } from '../config/store.js'


const orderSchema = new mongoose.Schema({
    userId :{type:String,required:true},
    items :{type:Array,required:true},
    amount :{type:Number,required:true},
    address :{type:Object,required:true},
    status:{ type:String,default:"Placed"},
    date :{type:Date,default:Date.now()},
    payment:{type:Boolean,default:false},
    // Delivery progress, set by the admin.
    acceptedAt:{type:Date,default:null},
    dispatchedAt:{type:Date,default:null},
    etaAt:{type:Date,default:null},
    deliveredAt:{type:Date,default:null},
    // The customer's rating after delivery: { rating, note, at }.
    feedback:{type:Object,default:null},
    // "cod" (cash on delivery) or "online". paymentId is the (demo) online payment reference.
    paymentMethod:{type:String,default:"cod"},
    paymentId:{type:String,default:null},
    cashCollectedAt:{type:Date,default:null},
    // The delivery partner taking the order.
    riderId:{type:String,default:null},
    // The partner's name, kept on the order when the partner account is deleted.
    riderName:{type:String,default:null}


})

const orderModel = createModel("orders",{
    required:["userId","items","amount","address"],
    prepare:(doc)=>({status:"Placed",date:new Date().toISOString(),payment:false,...doc})
},() => mongoose.models.order || mongoose.model("order",orderSchema))

export default orderModel;