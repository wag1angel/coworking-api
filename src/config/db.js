import mongoose from "mongoose";
import { logger } from "./logger.js";

// Ansluter till MongoDB Atlas med länken i .env
export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  logger.info("Ansluten till MongoDB");
}
