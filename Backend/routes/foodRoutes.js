import express from 'express'
import { addFood ,listFood,removeFood,updateFood,listDeletedFood,restoreFood,purgeFood} from '../controllers/foodController.js'
import adminAuth from '../middleware/adminAuth.js'
import { imageUpload } from '../config/imageStore.js'



const foodRouter =express.Router();
// Pictures are checked (JPG/PNG/WEBP/GIF, max 2 MB) and then stored by config/imageStore.js.
foodRouter.post("/add",adminAuth,imageUpload,addFood)
foodRouter.get("/list",listFood)
foodRouter.post("/remove",adminAuth,removeFood);
foodRouter.post("/update",adminAuth,imageUpload,updateFood);
foodRouter.get("/deleted",adminAuth,listDeletedFood);
foodRouter.post("/restore",adminAuth,restoreFood);
foodRouter.post("/purge",adminAuth,purgeFood);

export default foodRouter;
