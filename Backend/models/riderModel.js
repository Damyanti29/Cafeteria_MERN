import mongoose from "mongoose";
import { createModel } from "../config/store.js";

// Delivery partners. The admin creates their accounts; they log in to see and complete their deliveries.
const riderSchema = new mongoose.Schema({
    name:{type:String,required:true},
    email:{type:String,required:true,unique:true},
    phone:{type:String,required:true},
    password:{type:String,required:true},
    // Switched off by the admin when someone stops delivering. Their past deliveries are kept.
    active:{type:Boolean,default:true},
    createdAt:{type:Date,default:Date.now},
    // Goes up by 1 when the admin resets the password, which logs out every older login.
    sessionVersion:{type:Number,default:0},
})

const riderModel = createModel("riders",{
    required:["name","email","phone","password"],
    prepare:(doc)=>({active:true,createdAt:new Date().toISOString(),...doc})
},() => mongoose.models.rider || mongoose.model("rider",riderSchema))

export default riderModel;
