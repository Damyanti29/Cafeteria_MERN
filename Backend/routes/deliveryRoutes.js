import express from "express"
import adminAuth from "../middleware/adminAuth.js"
import riderAuth from "../middleware/riderAuth.js"
import { addPartner,listPartners,setPartnerActive,updatePartner,resetPartnerPassword,deletePartner,loginPartner,myDeliveries,collectCash,markDelivered } from "../controllers/deliveryController.js"

const deliveryRouter = express.Router();

// Admin: manage delivery partner accounts.
deliveryRouter.get("/partners",adminAuth,listPartners);
deliveryRouter.post("/partners",adminAuth,addPartner);
deliveryRouter.post("/partners/status",adminAuth,setPartnerActive);
deliveryRouter.post("/partners/update",adminAuth,updatePartner);
deliveryRouter.post("/partners/password",adminAuth,resetPartnerPassword);
deliveryRouter.post("/partners/delete",adminAuth,deletePartner);

// Delivery partner.
deliveryRouter.post("/login",loginPartner);
deliveryRouter.get("/orders",riderAuth,myDeliveries);
deliveryRouter.post("/cash",riderAuth,collectCash);
deliveryRouter.post("/delivered",riderAuth,markDelivered);

export default deliveryRouter;
