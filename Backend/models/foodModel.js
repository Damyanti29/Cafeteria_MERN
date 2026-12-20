import mongoose from "mongoose";
import { createModel } from "../config/store.js";
import { foodSeed } from "../config/foodSeed.js";
const foodSchema =new mongoose.Schema({
    name:{type:String,required:true},
    description:{type:String,required:true},
   price:{type:Number,required:true},
   image:{type:String,required:true},
   category:{type:String,required:true}
})

const foodModel = createModel("foods",{
    required:["name","description","price","image","category"],
    prepare:(doc)=>({...doc,price:doc.price ? Number(doc.price) : undefined}),
    seed:foodSeed
},() => mongoose.models.food || mongoose.model("food",foodSchema))
export default foodModel;