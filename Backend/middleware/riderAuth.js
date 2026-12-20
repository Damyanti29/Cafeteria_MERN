import jwt from 'jsonwebtoken'
import riderModel from '../models/riderModel.js'

// Allows only tokens from POST /api/delivery/login, for a partner who still exists and is active.
const riderAuth = async (req,res,next) => {
    const {token} = req.headers;
    try {
        const payload = token ? jwt.verify(token,process.env.JWT_SECRET) : null;
        if (payload?.role==="delivery" && payload.id) {
            const rider = await riderModel.findById(payload.id);
            // Logins from before a password reset carry an older version and are refused.
            if (rider && rider.active!==false && (payload.v ?? 0)===(rider.sessionVersion ?? 0)) {
                req.riderId = String(rider._id);
                req.rider = rider;
                return next();
            }
        }
    } catch (error) {
        console.log("Delivery token rejected:",error.message);
    }
    res.status(401).json({success:false,message:"Delivery partner login required"})
}

export default riderAuth;
