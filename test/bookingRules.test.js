// Kör: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTimes, overlapFilter } from "../src/utils/bookingRules.js";

test("giltiga tider blir datum", () => {
  const { start, end } = parseTimes("2030-01-15T09:00:00Z", "2030-01-15T11:00:00Z");
  assert.equal(end - start, 2 * 60 * 60 * 1000); // två timmar
});

test("ogiltiga tider ger 400", () => {
  const fall = [
    [undefined, undefined], // saknas
    ["inget datum", "2030-01-15T11:00:00Z"], // går inte att läsa
    ["2030-01-15T11:00:00Z", "2030-01-15T09:00:00Z"], // slutar före start
    ["2030-01-15T11:00:00Z", "2030-01-15T11:00:00Z"], // noll minuter
    [{ $gt: "" }, "2030-01-15T11:00:00Z"], // ett objekt i stället för text
  ];
  for (const [start, end] of fall) {
    assert.throws(() => parseTimes(start, end), (err) => err.status === 400);
  }
});

test("filtret letar efter krockar i samma rum", () => {
  const start = new Date("2030-01-15T09:00:00Z");
  const end = new Date("2030-01-15T11:00:00Z");
  assert.deepEqual(overlapFilter("rum1", start, end), {
    roomId: "rum1",
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  // Vid uppdatering räknas inte bokningen själv
  assert.deepEqual(overlapFilter("rum1", start, end, "b1")._id, { $ne: "b1" });
});

test("regeln bakom filtret", () => {
  // Samma regel som filtret, i vanlig JavaScript (klockslag som tal)
  const krockar = (gammal, ny) => gammal.start < ny.end && gammal.end > ny.start;
  const gammal = { start: 9, end: 11 };
  assert.equal(krockar(gammal, { start: 10, end: 12 }), true); // överlappar slutet
  assert.equal(krockar(gammal, { start: 8, end: 10 }), true); // överlappar början
  assert.equal(krockar(gammal, { start: 9.5, end: 10 }), true); // ligger inuti
  assert.equal(krockar(gammal, { start: 8, end: 12 }), true); // täcker hela
  assert.equal(krockar(gammal, { start: 11, end: 12 }), false); // börjar när den gamla slutar
  assert.equal(krockar(gammal, { start: 7, end: 9 }), false); // slutar när den gamla börjar
});
