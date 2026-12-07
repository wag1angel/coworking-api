// Skapar ett fel med en statuskod, till exempel httpError(404, "Rummet finns inte").
// Felhanteraren i middleware/errors.js läser err.status och svarar med den.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
