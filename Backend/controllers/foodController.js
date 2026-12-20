import foodModel from "../models/foodModel.js";
import { saveImage, deleteImage } from "../config/imageStore.js";


const addFood =async (req,res)=>{
    if (!req.file) {
        return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    let image_filename = null;
 try {
    image_filename = await saveImage(req.file);
    const food =new foodModel({
        name:req.body.name,
        description:req.body.description,
        price:req.body.price,
        category:req.body.category,
        image:image_filename
    })
    await food.save();
    res.json({success:true,message:"Food Added"})
 } catch (error) {
    console.log(error)
    // The food was not saved, so its picture is not needed.
    await deleteImage(image_filename);
    res.json({success:false,message:"Error"})
 }
}

// Deleted food stays in the database (so it can be restored) but is hidden from the menu.
const isDeleted = (food)=>Boolean(food.deletedAt)

const  listFood = async(req,res)=>{
    try {
        const foods=await foodModel.find({});
        res.json({success:true,data:foods.filter((food)=>!isDeleted(food))})
    } catch (error) {
        console.error(error);
        res.json({success:false,message:"Error"})
    }
}

// Moves the food to "Recently Deleted". The picture is kept so it can be restored.
const removeFood=async (req,res)=>{
try {
    const food = req.body.id ? await foodModel.findById(req.body.id) : null;
    if (!food || isDeleted(food)) {
        return res.status(404).json({success:false,message:"Food not found"})
    }
    await foodModel.findByIdAndUpdate(food._id,{deletedAt:new Date().toISOString()});
   res.json({success:true,message:"Food moved to Recently Deleted"})
} catch (error) {
    console.log(error);
    res.json({success:false,message:"Error"});
}
}

// Admin only: changes an existing food. A new picture is optional; when one is sent, the old picture is removed.
// Past orders are not affected: they keep the name and price they were placed with.
const updateFood = async (req,res)=>{
    let newImage = null;
    try {
        const {id} = req.body;
        const food = id ? await foodModel.findById(id) : null;
        if (!food) {
            return res.status(404).json({success:false,message:"Food not found"})
        }

        const changes = {};
        for (const field of ["name","description","category"]) {
            if (req.body[field] === undefined) continue;
            const value = String(req.body[field]).trim();
            if (!value) {
                return res.status(400).json({success:false,message:`Please enter a ${field}`})
            }
            changes[field] = value;
        }
        if (req.body.price !== undefined) {
            const price = Number(req.body.price);
            if (!Number.isFinite(price) || price <= 0) {
                return res.status(400).json({success:false,message:"Please enter a price above 0"})
            }
            changes.price = price;
        }
        // The new picture is stored only after everything else is valid.
        if (req.file) changes.image = newImage = await saveImage(req.file);

        await foodModel.findByIdAndUpdate(food._id,changes);
        if (newImage && food.image) await deleteImage(food.image);
        res.json({success:true,message:"Food Updated"})
    } catch (error) {
        console.log(error);
        await deleteImage(newImage);
        res.json({success:false,message:"Error"})
    }
}

// Admin only: deleted food, most recently deleted first.
const listDeletedFood = async (req,res)=>{
    try {
        const foods = (await foodModel.find({})).filter(isDeleted)
            .sort((a,b)=>new Date(b.deletedAt)-new Date(a.deletedAt));
        res.json({success:true,data:foods})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"})
    }
}

// Admin only: puts deleted food back on the menu.
const restoreFood = async (req,res)=>{
    try {
        const food = req.body.id ? await foodModel.findById(req.body.id) : null;
        if (!food || !isDeleted(food)) {
            return res.status(404).json({success:false,message:"Deleted food not found"})
        }
        await foodModel.findByIdAndUpdate(food._id,{deletedAt:null});
        res.json({success:true,message:"Food restored"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"})
    }
}

// Admin only: removes food from Recently Deleted for good, with its picture. Cannot be undone.
const purgeFood = async (req,res)=>{
    try {
        const food = req.body.id ? await foodModel.findById(req.body.id) : null;
        // Only food already in Recently Deleted can be removed for good.
        if (!food || !isDeleted(food)) {
            return res.status(404).json({success:false,message:"Deleted food not found"})
        }
        await foodModel.findByIdAndDelete(food._id);
        await deleteImage(food.image);
        res.json({success:true,message:"Food deleted for good"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"})
    }
}

export {addFood,listFood,removeFood,updateFood,listDeletedFood,restoreFood,purgeFood}