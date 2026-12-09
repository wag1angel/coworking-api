// I den här filen har jag rutterna för bokningar. Adresserna börjar med /bookings (se app.js).
import express from "express";
import * as bookings from "../controllers/bookingsController.js";
import { requireAuth } from "../middleware/auth.js";
import { loadOwnBooking } from "../middleware/loadOwnBooking.js";

export const bookingsRouter = express.Router();

// Alla rutter här kräver inloggning (401 = vem är du?)
bookingsRouter.use(requireAuth);

// Här listar man bokningar och skapar nya
bookingsRouter.get("/", bookings.listBookings);
bookingsRouter.post("/", bookings.createBooking);

// För en bestämd bokning (:id) måste du äga den eller vara Admin.
// loadOwnBooking kollar det först (403 = får du?), sedan körs controllern.
bookingsRouter.get("/:id", loadOwnBooking, bookings.getBooking);
bookingsRouter.put("/:id", loadOwnBooking, bookings.updateBooking);
bookingsRouter.delete("/:id", loadOwnBooking, bookings.deleteBooking);
