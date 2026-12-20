import express from 'express'
import adminAuth from '../middleware/adminAuth.js'
import authMiddleware from '../middleware/auth.js'
import { loginUser,registerUser,loginAdmin,listUsers,getProfile } from '../controllers/userController.js'



const userRouter = express.Router()

userRouter.post("/register",registerUser)
userRouter.post("/login",loginUser)
userRouter.post("/admin",loginAdmin)
userRouter.get("/list",adminAuth,listUsers)
userRouter.get("/profile",authMiddleware,getProfile)

export default userRouter;