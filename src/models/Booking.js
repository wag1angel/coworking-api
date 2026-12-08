import mongoose from "mongoose";

// Schemat kommer från projektbeskrivningen
const bookingSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
});

// Index på det vi söker på: krockkontrollen (rum + tid) och "mina bokningar"
bookingSchema.index({ roomId: 1, startTime: 1 });
bookingSchema.index({ userId: 1 });

// Djupförsvar: även om någon sparar en bokning utan att gå via
// controllern kan sluttiden aldrig hamna före starttiden
bookingSchema.pre("validate", function () {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate("endTime", "endTime måste vara efter startTime");
  }
});

export const Booking = mongoose.model("Booking", bookingSchema);
