import mongoose from "mongoose";
import { createModel } from "../config/store.js";



const userSchema = new mongoose.Schema({

    name:{type:String,required:true},
    email:{type:String,required:true,unique:true},
    password:{type:String,required:true},
    cartData:{type:Object,default:{}},
    phone:{type:String},
    address:{type:Object},
    createdAt:{type:Date,default:Date.now},

},{minimize:false})

const userModel = createModel("users",{
    required:["name","email","password"],
    prepare:(doc)=>({cartData:{},createdAt:new Date().toISOString(),...doc})
},() => mongoose.models.user || mongoose.model("user",userSchema))

export default userModel;