// Vad filen gör: beskriver ett rum i databasen.
// Reglerna kontrolleras när ett rum sparas. Bryter man mot dem blir svaret 400.
import mongoose from "mongoose";

// Typerna ett rum kan ha
export const ROOM_TYPES = ["workspace", "conference"];

const roomSchema = new mongoose.Schema({
  // Namnet måste finnas och vara text
  name: {
    type: String,
    required: [true, "name krävs"],
    trim: true, // tar bort mellanslag i början och slutet
    cast: "name måste vara text",
  },
  // Hur många som får plats, minst 1
  capacity: {
    type: Number,
    required: [true, "capacity krävs"],
    min: [1, "capacity måste vara minst 1"],
    cast: "capacity måste vara ett tal",
  },
  // workspace (arbetsplats) eller conference (konferensrum)
  type: {
    type: String,
    required: [true, "type krävs"],
    enum: { values: ROOM_TYPES, message: "type måste vara workspace eller conference" },
  },
});

export const Room = mongoose.model("Room", roomSchema);
