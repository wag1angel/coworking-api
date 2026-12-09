// I den här filen kollar jag att en bokning är din.
// Den körs före GET, PUT och DELETE på /bookings/:id (se routes/bookings.js).
import { Booking } from "../models/Booking.js";
import { isId } from "../utils/validation.js";

// 1. Jag hämtar bokningen. Finns den inte svarar jag 404.
// 2. Jag kollar att den är din, eller att du är Admin. Annars svarar jag 403.
// 3. Jag lägger bokningen i req.booking, så att controllern slipper hämta den igen.
export async function loadOwnBooking(req, res, next) {
  const booking = isId(req.params.id) ? await Booking.findById(req.params.id) : null;

  if (!booking) {
    return res.status(404).json({ error: "Bokningen finns inte" });
  }

  // userId i databasen är ett ObjectId, men id:t i token är text.
  // Med toString() gör jag om det till text, så att jag kan jämföra dem.
  const isOwner = booking.userId.toString() === req.user.id;
  const isAdmin = req.user.role === "Admin";

  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: "Det är inte din bokning" });
  }

  req.booking = booking;
  next();
}
