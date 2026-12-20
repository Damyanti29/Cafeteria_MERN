import mongoose from "mongoose";
import { storage } from "./store.js";
import { connectNeon } from "./neonStore.js";

export const connectDB =async()=>{
    if (storage === "local") {
        console.log("LOCAL MODE: data is saved in Backend/data (set DATABASE_URL in .env to use Neon)");
        return;
    }
    try {
        if (storage === "neon") await connectNeon();
        else await mongoose.connect(process.env.MONGO_URI);
        console.log(`DB CONNECTED (${storage})`);
    } catch (error) {
        console.error(`Could not connect to the ${storage} database:`, error.message);
        process.exit(1);
    }
}
