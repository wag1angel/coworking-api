import mongoose from "mongoose";

// Sant om värdet är en sträng med innehåll.
// Stoppar till exempel { "$ne": null }, som annars kan lura en MongoDB-fråga.
export function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

// Sant om värdet ser ut som ett MongoDB-id (24 hextecken).
// Ett id som inte ens ser ut som ett id kan inte finnas, så då svarar vi 404.
export function isId(value) {
  return typeof value === "string" && mongoose.isObjectIdOrHexString(value);
}
