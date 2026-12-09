// I den här filen bestämmer jag vad servern svarar när något går fel.
// Alla fel i appen hamnar här och får rätt statuskod och ett tydligt felmeddelande.
import { logger } from "../config/logger.js";

// 404: ingen rutt matchade adressen
export function notFound(req, res) {
  res.status(404).json({ error: `Finns inte: ${req.method} ${req.originalUrl}` });
}

// Felhanteraren. Express känner igen den på att den har fyra parametrar, med err först.
// Jag har den sist i app.js, och Express 5 skickar hit alla fel, även från async-funktioner.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err); // svaret har redan börjat skickas

  // 400: klienten skickade trasig JSON
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Bodyn är inte giltig JSON" });
  }

  // 400: ett fält bröt mot schemat (saknas, fel typ eller fel värde)
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Ogiltiga fält", details });
  }

  // 400: ett värde gick inte att tolka, till exempel ett trasigt id
  if (err.name === "CastError") {
    const field = err.path === "_id" ? "id" : err.path;
    return res.status(400).json({ error: `Ogiltigt värde för ${field}` });
  }

  // 409: något som måste vara unikt finns redan (11000 är MongoDB:s felkod för det)
  if (err.code === 11000) {
    return res.status(409).json({ error: "Finns redan" });
  }

  // 400–499: mina egna fel från httpError, till exempel httpError(404, "Rummet finns inte")
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  // 500: allt annat är ett fel i servern. Detaljerna loggar jag, men klienten
  // får aldrig se dem, eftersom de kan avslöja hur koden ser ut.
  logger.error(err.message, { stack: err.stack, url: req.originalUrl });
  res.status(500).json({ error: "Internt serverfel" });
}
