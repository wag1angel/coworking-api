import mongoose from "mongoose";

export const ROOM_TYPES = ["workspace", "conference"];

// Schemat kommer från projektbeskrivningen, med felmeddelanden på svenska
const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "name krävs"],
    trim: true,
    cast: "name måste vara text",
  },
  capacity: {
    type: Number,
    required: [true, "capacity krävs"],
    min: [1, "capacity måste vara minst 1"],
    cast: "capacity måste vara ett tal",
  },
  type: {
    type: String,
    required: [true, "type krävs"],
    enum: { values: ROOM_TYPES, message: "type måste vara workspace eller conference" },
  },
});

export const Room = mongoose.model("Room", roomSchema);
