import mongoose from "mongoose";
import { createModel } from "../config/store.js";



const userSchema = new mongoose.Schema({

    name:{type:String,required:true},
    email:{type:String,required:true,unique:true},
    password:{type:String,required:true},
    cartData:{type:Object,default:{}},

},{minimize:false})

const userModel = createModel("users",{
    required:["name","email","password"],
    prepare:(doc)=>({cartData:{},...doc})
},() => mongoose.models.user || mongoose.model("user",userSchema))

export default userModel;