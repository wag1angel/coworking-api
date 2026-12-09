// I den här filen har jag små kontroller av indata, som körs innan något når databasen.
import mongoose from "mongoose";

// Sant om värdet är text med innehåll.
// Den stoppar till exempel { "$ne": null }, som annars kan styra en MongoDB-fråga (NoSQL-injektion).
export function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

// Sant om värdet ser ut som ett MongoDB-id (24 tecken med 0–9 och a–f).
// Ett id som inte ens ser ut som ett id kan inte finnas, så då svarar jag 404 direkt.
export function isId(value) {
  return typeof value === "string" && mongoose.isObjectIdOrHexString(value);
}
