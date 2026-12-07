import mongoose from "mongoose";

// Schemat kommer direkt från projektbeskrivningen
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["User", "Admin"], default: "User" },
});

export const User = mongoose.model("User", userSchema);
