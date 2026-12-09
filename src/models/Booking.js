// I den här filen beskriver jag en bokning i databasen.
// En bokning kopplar ihop ett rum och en användare med en starttid och en sluttid.
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  // ref betyder att id:t pekar på ett rum, så att jag kan hämta rummets namn med populate
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  // Vem som bokade. Det tar jag alltid från token, aldrig från bodyn.
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
});

// Ett index är som en innehållsförteckning: det gör sökningar snabbare.
// Jag söker ofta på rum och tid (krockkontrollen) och på användare ("mina bokningar").
bookingSchema.index({ roomId: 1, startTime: 1 });
bookingSchema.index({ userId: 1 });

// Extra skydd: sluttiden kan aldrig hamna före starttiden,
// inte ens om någon sparar en bokning utan att gå via controllern
bookingSchema.pre("validate", function () {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate("endTime", "endTime måste vara efter startTime");
  }
});

export const Booking = mongoose.model("Booking", bookingSchema);
