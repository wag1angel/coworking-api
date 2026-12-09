// Vad filen gör: skapar ett fel med en statuskod, till exempel httpError(404, "Rummet finns inte").
// Felet kastas med throw, och felhanteraren i middleware/errors.js svarar med statuskoden.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
