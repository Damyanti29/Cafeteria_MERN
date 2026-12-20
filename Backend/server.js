import express from "express"
import cors from "cors"
import { connectDB } from "./config/db.js"
import foodRouter from "./routes/foodRoutes.js"
import userRouter from "./routes/userRoutes.js"
import 'dotenv/config'
import cartRouter from "./routes/cartRoutes.js"
import orderRouter from "./routes/orderRoutes.js"
import deliveryRouter from "./routes/deliveryRoutes.js"
import { serveImage } from "./config/imageStore.js"
const app=express()
const port=process.env.PORT||4000;

app.use(express.json())
app.use(cors())

connectDB();
app.use("/api/food",foodRouter)
// Pictures stored in Neon first, then files in the uploads folder (the original menu pictures).
app.use("/images",serveImage,express.static('uploads'))
app.use("/api/user",userRouter)
app.use("/api/cart",cartRouter)
app.use("/api/order",orderRouter)
app.use("/api/delivery",deliveryRouter)

app.get("/",(req,res)=>{
    res.send("API working")
})
app.listen(port,()=>{
    console.log(`server running on http://localhost:${port}`)
})
