// I den här filen loggar jag varje förfrågan, till exempel "GET /rooms 200 12 ms".
// Bodyn loggar jag aldrig, eftersom den kan innehålla lösenord.
import { logger } from "../config/logger.js";

export function requestLogger(req, res, next) {
  // Jag sparar starttiden, så att jag kan räkna ut hur lång tid svaret tog
  const start = performance.now();

  // "finish" händer när svaret är skickat. Då vet jag vilken statuskod det fick.
  res.on("finish", () => {
    const ms = Math.round(performance.now() - start);
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms} ms`);
  });

  next(); // fortsätt till nästa steg i app.js
}
