import mongoose from "mongoose";

// Ansluter till MongoDB Atlas med länken i .env
export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Ansluten till MongoDB");
}
