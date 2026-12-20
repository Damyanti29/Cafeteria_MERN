import mongoose from 'mongoose'
import { createModel } from '../config/store.js'


const orderSchema = new mongoose.Schema({
    userId :{type:String,required:true},
    items :{type:Array,required:true},
    amount :{type:Number,required:true},
    address :{type:Object,required:true},
    status:{ type:String,default:"Food Processing"},
    date :{type:Date,default:Date.now()},
    payment:{type:Boolean,default:false}


})

const orderModel = createModel("orders",{
    required:["userId","items","amount","address"],
    prepare:(doc)=>({status:"Food Processing",date:new Date().toISOString(),payment:false,...doc})
},() => mongoose.models.order || mongoose.model("order",orderSchema))

export default orderModel;