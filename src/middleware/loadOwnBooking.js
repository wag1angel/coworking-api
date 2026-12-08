import { Booking } from "../models/Booking.js";
import { isId } from "../utils/validation.js";

// Hämtar bokningen och kollar att den är din, eller att du är Admin.
// Rutten efter får bokningen i req.booking och slipper hämta den igen.
export async function loadOwnBooking(req, res, next) {
  const booking = isId(req.params.id) ? await Booking.findById(req.params.id) : null;

  if (!booking) {
    return res.status(404).json({ error: "Bokningen finns inte" });
  }

  // userId är ett ObjectId, men id:t i token är en sträng
  const isOwner = booking.userId.toString() === req.user.id;
  const isAdmin = req.user.role === "Admin";

  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: "Det är inte din bokning" });
  }

  req.booking = booking;
  next();
}
