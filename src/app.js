import express from "express";
import { requestLogger } from "./middleware/requestLogger.js";
import { notFound, errorHandler } from "./middleware/errors.js";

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

// 4. Ingen rutt matchade
app.use(notFound);
// 5. Felhanteraren ligger alltid sist
app.use(errorHandler);
