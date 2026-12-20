import express from "express"
import authMiddleware from "../middleware/auth.js"
import adminAuth from "../middleware/adminAuth.js"
import { placeOrder,listOrders,myOrders,updateStatus,recordCash,giveFeedback,listFeedback } from "../controllers/orderController.js"


const orderRouter = express.Router();


orderRouter.post("/placeOrder",authMiddleware,placeOrder);
orderRouter.get("/list",adminAuth,listOrders);
orderRouter.get("/my",authMiddleware,myOrders);
orderRouter.post("/status",adminAuth,updateStatus);
orderRouter.post("/cash",adminAuth,recordCash);
orderRouter.post("/feedback",authMiddleware,giveFeedback);
orderRouter.get("/feedback",adminAuth,listFeedback);
// orderRouter.post("/verify",verifyOrder)

export default orderRouter;