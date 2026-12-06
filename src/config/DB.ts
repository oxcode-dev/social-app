import mongoose from "mongoose"
import { MONGO_URI } from "./index.ts";

const connectDB = async () => {
    if (!MONGO_URI) {
        throw new Error("MONGO_URI is not configured");
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Database connected');
        return mongoose.connection;
    } catch (error) {
        console.error('MongoDB Database connection error:', error);
        throw error;
    }
}

export default connectDB;