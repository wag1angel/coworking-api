// Vad filen gör: beskriver en bokning i databasen.
// En bokning kopplar ihop ett rum och en användare med en starttid och en sluttid.
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  // ref: id:t pekar på ett rum, så att populate kan hämta rummets namn
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  // Vem som bokade. Tas alltid från token, aldrig från bodyn.
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
});

// Ett index är som en innehållsförteckning: det gör sökningar snabbare.
// Vi söker ofta på rum och tid (krockkontrollen) och på användare ("mina bokningar").
bookingSchema.index({ roomId: 1, startTime: 1 });
bookingSchema.index({ userId: 1 });

// Extra skydd: sluttiden kan aldrig hamna före starttiden,
// även om någon sparar en bokning utan att gå via controllern
bookingSchema.pre("validate", function () {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate("endTime", "endTime måste vara efter startTime");
  }
});

export const Booking = mongoose.model("Booking", bookingSchema);
