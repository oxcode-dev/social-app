import mongoose from "mongoose"
import { MONGO_URI } from "./index.ts";
import { logger } from "./logger.ts";

const connectDB = async () => {
    if (!MONGO_URI) {
        throw new Error("MONGO_URI is not configured");
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    try {
        await mongoose.connect(MONGO_URI);
        logger.info({ database: mongoose.connection.name }, "MongoDB database connected");
        return mongoose.connection;
    } catch (error) {
        logger.error({ err: error }, "MongoDB database connection failed");
        throw error;
    }
}

export default connectDB;