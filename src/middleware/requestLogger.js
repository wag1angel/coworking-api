import { logger } from "../config/logger.js";

// Loggar varje förfrågan när svaret är skickat, till exempel:
// GET /rooms 200 12 ms
// Bodyn loggas aldrig, eftersom den kan innehålla lösenord.
export function requestLogger(req, res, next) {
  const start = performance.now();

  res.on("finish", () => {
    const ms = Math.round(performance.now() - start);
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms} ms`);
  });

  next();
}
