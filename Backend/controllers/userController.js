import userModel from "../models/userModel.js";
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import validator from 'validator'
import { createHash, timingSafeEqual } from 'crypto'
import orderModel from "../models/orderModel.js";


const loginUser = async (req,res)=>{
const{email,password}=req.body;
try {
    const user =await userModel.findOne({email});
    if(!user){
        return res.json({success:false,message:"User does not Exists !!"})
    }
    const isMatch = await bcrypt.compare(password,user.password)

    if(!isMatch){
        return res.json({success:false,message:"Invalid Credential"})
    }

    const token = createToken(user._id);
    res.json({success:true,token})


} catch (error) {
    console.log(error);
    res.json({success:false,message:"Error" })
    
}
}

const createToken =(id) =>{
    return jwt.sign({id},process.env.JWT_SECRET)
}

const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
      
        if (!name || !email || !password) {
            return res.json({ success: false, message: "All fields are required" });
        }

     
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Enter a valid Email ID" });
        }

        if (password.length < 8) {
            return res.json({ success: false, message: "Password must be at least 8 characters long" });
        }

       
        const exists = await userModel.findOne({ email });
        if (exists) {
            return res.json({ success: false, message: "Account Already Exists!" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new userModel({
            name,
            email,
            password: hashedPassword,
        });
        const user = await newUser.save();

     
        const token = createToken(user._id);

        return res.json({ success: true, token });
    } catch (error) {
        console.error("Error occurred:", error);
        return res.json({ success: false, message: "ERROR" });
    }
};

// The admin account comes from ADMIN_EMAIL and ADMIN_PASSWORD, not from the users table.
const sameText = (a, b) => {
    const hash = (text) => createHash("sha256").update(String(text)).digest();
    return timingSafeEqual(hash(a), hash(b));
};

const loginAdmin = (req, res) => {
    const { email, password } = req.body;
    const { ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET } = process.env;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !JWT_SECRET) {
        return res.status(503).json({ success: false, message: "Admin login is not set up on the server" });
    }
    const emailMatches = sameText(email, ADMIN_EMAIL);
    const passwordMatches = sameText(password, ADMIN_PASSWORD);
    if (!emailMatches || !passwordMatches) {
        return res.status(401).json({ success: false, message: "Invalid Credential" });
    }
    const token = jwt.sign({ role: "admin" }, JWT_SECRET, { expiresIn: "1d" });
    res.json({ success: true, token });
};

// Account details that are safe to show (never the password).
const publicProfile = (user) => ({
    _id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    address: user.address ?? null,
    createdAt: user.createdAt ?? null,
});

// Signed-in customer: their own account details.
const getProfile = async (req, res) => {
    try {
        const user = await userModel.findById(req.userId);
        res.json({ success: true, data: publicProfile(user) });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

// Admin only: registered users with their saved details and order totals.
const listUsers = async (req, res) => {
    try {
        const [users, orders] = await Promise.all([userModel.find({}), orderModel.find({})]);
        const stats = new Map();
        for (const order of orders) {
            const entry = stats.get(String(order.userId)) ?? { orderCount: 0, totalSpent: 0, lastOrderAt: null };
            entry.orderCount += 1;
            entry.totalSpent += Number(order.amount) || 0;
            if (!entry.lastOrderAt || new Date(order.date) > new Date(entry.lastOrderAt)) entry.lastOrderAt = order.date;
            stats.set(String(order.userId), entry);
        }
        const data = users.map((user) => ({
            ...publicProfile(user),
            ...(stats.get(String(user._id)) ?? { orderCount: 0, totalSpent: 0, lastOrderAt: null }),
        }));
        res.json({ success: true, data });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

export{loginUser,registerUser,loginAdmin,listUsers,getProfile};