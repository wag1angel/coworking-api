import express from "express";
import { requestLogger } from "./middleware/requestLogger.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import { authRouter } from "./routes/auth.js";
import { roomsRouter } from "./routes/rooms.js";
import { bookingsRouter } from "./routes/bookings.js";

export const app = express();

// 1. Logga varje förfrågan
app.use(requestLogger);
// 2. Läs JSON-bodyn och lägg den i req.body
app.use(express.json({ limit: "10kb" }));

// 3. Rutterna
app.get("/", (req, res) => {
  res.json({ message: "Coworking-API:t är igång!" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use(authRouter); // POST /register, POST /login, GET /me
app.use("/rooms", roomsRouter);
app.use("/bookings", bookingsRouter);

// 4. Ingen rutt matchade
app.use(notFound);
// 5. Felhanteraren ligger alltid sist
app.use(errorHandler);
