import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is not configured");
  }
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(env.mongodbUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  return mongoose.connection;
}
