// Här skapar jag ett fel med en statuskod, till exempel httpError(404, "Rummet finns inte").
// Jag kastar felet med throw, och felhanteraren i middleware/errors.js svarar med statuskoden.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
