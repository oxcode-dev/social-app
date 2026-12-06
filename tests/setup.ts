import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { beforeAll, afterAll, afterEach } from "vitest";

let mongo: MongoMemoryServer;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    process.env.MONGO_URI = mongo.getUri();

    await mongoose.connect(process.env.MONGO_URI);
});

afterEach(async () => {
    const collections = mongoose.connection.collections;

    await Promise.all(
        Object.values(collections).map((collection) => collection.deleteMany({}))
    );
});

afterAll(async () => {
    await mongoose.disconnect();

    if (mongo) {
        await mongo.stop();
    }
});

