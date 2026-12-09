// Vad filen gör: kontrollerar att en bokning är din.
// Körs före GET, PUT och DELETE på /bookings/:id (se routes/bookings.js).
import { Booking } from "../models/Booking.js";
import { isId } from "../utils/validation.js";

// 1. Hämta bokningen. Finns den inte: 404.
// 2. Kolla att den är din, eller att du är Admin. Annars: 403.
// 3. Lägg bokningen i req.booking, så att controllern slipper hämta den igen.
export async function loadOwnBooking(req, res, next) {
  const booking = isId(req.params.id) ? await Booking.findById(req.params.id) : null;

  if (!booking) {
    return res.status(404).json({ error: "Bokningen finns inte" });
  }

  // userId i databasen är ett ObjectId, men id:t i token är text.
  // toString() gör om det till text så att de går att jämföra.
  const isOwner = booking.userId.toString() === req.user.id;
  const isAdmin = req.user.role === "Admin";

  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: "Det är inte din bokning" });
  }

  req.booking = booking;
  next();
}
