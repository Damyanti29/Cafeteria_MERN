import jwt from 'jsonwebtoken'

// Allows only tokens issued by POST /api/user/admin. Customer tokens have no admin role.
const adminAuth = (req,res,next) => {
    const {token} = req.headers;
    try {
        if (token && jwt.verify(token,process.env.JWT_SECRET).role === "admin") return next();
    } catch (error) {
        console.log("Admin token rejected:",error.message);
    }
    res.status(401).json({success:false,message:"Admin login required"})
}

export default adminAuth;
