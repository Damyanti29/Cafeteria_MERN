import jwt from 'jsonwebtoken'
import userModel from '../models/userModel.js'

const NOT_AUTHORIZED = {success:false,message:"Not Authorized Login Again"}

// Lets a request through only with a valid token for an account that still exists,
// so a token from a deleted account, or one made in another database, cannot be used.
const authMiddleware = async (req,res,next) => {
    const {token} = req.headers;
    if (!token) {
        return res.status(401).json(NOT_AUTHORIZED)
    }
    let userId
    try {
       userId = jwt.verify(token,process.env.JWT_SECRET).id;
    } catch (error) {
        console.log("Customer token rejected:",error.message);
        return res.status(401).json(NOT_AUTHORIZED)
    }
    try {
       if (!userId || !(await userModel.findById(userId))) {
           return res.status(401).json(NOT_AUTHORIZED)
       }
    } catch (error) {
        console.log(error);
        return res.json({success:false,message:"Error"})
    }
    req.userId = userId;
    req.body.userId = userId;
    next();
}

export default authMiddleware;
