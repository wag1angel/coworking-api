// Sant om värdet är en sträng med innehåll.
// Stoppar till exempel { "$ne": null }, som annars kan lura en MongoDB-fråga.
export function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}
