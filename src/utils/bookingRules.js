import { httpError } from "./httpError.js";

// Text i ISO-format ("2026-12-20T09:00:00Z") eller ett Date blir ett Date.
// Allt annat, till exempel ett objekt, blir ett ogiltigt datum.
function toDate(value) {
  return typeof value === "string" || value instanceof Date ? new Date(value) : new Date(NaN);
}

// Gör om startTime och endTime till datum och kontrollerar dem.
// Kastar ett 400-fel om något är fel, annars får du { start, end }.
export function parseTimes(startTime, endTime) {
  const start = toDate(startTime);
  const end = toDate(endTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw httpError(400, "Ange startTime och endTime som datum, till exempel 2027-01-15T09:00:00Z");
  }
  if (end <= start) {
    throw httpError(400, "endTime måste vara efter startTime");
  }
  return { start, end };
}

// Filtret hittar bokningar i samma rum som krockar med tiden start–end.
// Två tider krockar om den gamla börjar innan den nya slutar
// OCH slutar efter att den nya börjar. En bokning som slutar 11:00
// krockar alltså inte med en som börjar 11:00.
// ignoreId används vid uppdatering, så att bokningen inte krockar med sig själv.
export function overlapFilter(roomId, start, end, ignoreId) {
  const filter = {
    roomId,
    startTime: { $lt: end },
    endTime: { $gt: start },
  };
  if (ignoreId) filter._id = { $ne: ignoreId };
  return filter;
}
