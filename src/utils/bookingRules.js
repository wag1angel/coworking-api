// I den här filen har jag reglerna för bokningstider.
// Det är vanliga funktioner utan databas, därför kan jag testa dem i test/bookingRules.test.js.
import { httpError } from "./httpError.js";

// Här gör jag om ett värde till ett datum.
// Text som "2027-01-15T09:00:00Z" blir ett datum. Allt annat, till exempel
// ett objekt, blir ett ogiltigt datum (NaN betyder "inte ett tal").
function toDate(value) {
  return typeof value === "string" || value instanceof Date ? new Date(value) : new Date(NaN);
}

// Här kollar jag startTime och endTime.
// Är något fel blir det 400. Är allt rätt får jag tillbaka { start, end } som datum.
export function parseTimes(startTime, endTime) {
  const start = toDate(startTime);
  const end = toDate(endTime);

  // 1. Går datumen att läsa?
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw httpError(400, "Ange startTime och endTime som datum, till exempel 2027-01-15T09:00:00Z");
  }
  // 2. Slutar bokningen efter att den börjar?
  if (end <= start) {
    throw httpError(400, "endTime måste vara efter startTime");
  }
  return { start, end };
}

// KROCKREGELN: här bygger jag en databasfråga som hittar bokningar i samma rum som krockar.
// Två bokningar krockar om den gamla börjar innan den nya slutar
// OCH slutar efter att den nya börjar.
//   $lt betyder mindre än och $gt större än, inte "lika med".
//   Därför krockar en bokning som slutar 11:00 inte med en som börjar 11:00.
// ignoreId använder jag när en bokning ändras, så att den inte krockar med sig själv
// ($ne betyder inte lika med, alltså "alla bokningar utom den här").
export function overlapFilter(roomId, start, end, ignoreId) {
  const filter = {
    roomId, // samma rum
    startTime: { $lt: end }, // den gamla börjar innan den nya slutar
    endTime: { $gt: start }, // den gamla slutar efter att den nya börjar
  };
  if (ignoreId) filter._id = { $ne: ignoreId };
  return filter;
}
