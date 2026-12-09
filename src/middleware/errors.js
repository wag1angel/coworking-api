import { logger } from "../config/logger.js";

// Körs när ingen rutt matchade adressen
export function notFound(req, res) {
  res.status(404).json({ error: `Finns inte: ${req.method} ${req.originalUrl}` });
}

// Felhanteraren känns igen på sina fyra parametrar och ligger sist i app.js.
// Express 5 skickar hit alla fel, även från async-rutter.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Klienten skickade trasig JSON
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Bodyn är inte giltig JSON" });
  }

  // Mongoose: ett fält bröt mot schemat (saknas, fel typ, fel enum-värde)
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Ogiltiga fält", details });
  }

  // Mongoose: ett värde gick inte att tolka, till exempel ett trasigt id
  if (err.name === "CastError") {
    const field = err.path === "_id" ? "id" : err.path;
    return res.status(400).json({ error: `Ogiltigt värde för ${field}` });
  }

  // MongoDB: ett unikt fält finns redan
  if (err.code === 11000) {
    return res.status(409).json({ error: "Finns redan" });
  }

  // Våra egna fel från httpError(400, "…")
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  // Allt annat är ett fel i servern. Logga det, men visa inga detaljer för klienten.
  logger.error(err.message, { stack: err.stack, url: req.originalUrl });
  res.status(500).json({ error: "Internt serverfel" });
}
