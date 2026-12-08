import express from "express";
import * as bookings from "../controllers/bookingsController.js";
import { requireAuth } from "../middleware/auth.js";
import { loadOwnBooking } from "../middleware/loadOwnBooking.js";

export const bookingsRouter = express.Router();

// Alla rutter här kräver inloggning
bookingsRouter.use(requireAuth);

bookingsRouter.get("/", bookings.listBookings);
bookingsRouter.post("/", bookings.createBooking);

// Här måste du äga bokningen eller vara Admin
bookingsRouter.get("/:id", loadOwnBooking, bookings.getBooking);
bookingsRouter.put("/:id", loadOwnBooking, bookings.updateBooking);
bookingsRouter.delete("/:id", loadOwnBooking, bookings.deleteBooking);
