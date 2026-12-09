// Vad filen gör: ansluter till databasen MongoDB Atlas.
// Länken, med användarnamn och lösenord, ligger i .env som MONGODB_URI.
import mongoose from "mongoose";
import { logger } from "./logger.js";

export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  logger.info("Ansluten till MongoDB");
}
