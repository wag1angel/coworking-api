// Vad filen gör: loggar varje förfrågan, till exempel "GET /rooms 200 12 ms".
// Bodyn loggas aldrig, eftersom den kan innehålla lösenord.
import { logger } from "../config/logger.js";

export function requestLogger(req, res, next) {
  // Starttiden, så att vi kan räkna ut hur lång tid svaret tog
  const start = performance.now();

  // "finish" händer när svaret är skickat. Då vet vi vilken statuskod det fick.
  res.on("finish", () => {
    const ms = Math.round(performance.now() - start);
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms} ms`);
  });

  next(); // fortsätt till nästa steg i app.js
}
