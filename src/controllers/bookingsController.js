// I den här filen har jag allt som händer med bokningar: lista, visa, skapa, ändra och ta bort.
// Här gör jag kontrollerna: giltiga tider (400), att rummet finns (404) och att det är ledigt (409).
import { Booking } from "../models/Booking.js";
import { Room } from "../models/Room.js";
import { User } from "../models/User.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/validation.js";
import { parseTimes, overlapFilter } from "../utils/bookingRules.js";
import { notifyBooking } from "../socket.js";

// Är rummet redan bokat någon gång mellan start och end kastar jag 409.
// Själva krockregeln har jag i overlapFilter (utils/bookingRules.js).
async function assertRoomIsFree(roomId, start, end, ignoreId) {
  if (await Booking.exists(overlapFilter(roomId, start, end, ignoreId))) {
    throw httpError(409, "Rummet är redan bokat den tiden");
  }
}

// Finns inte rummet kastar jag 404
async function assertRoomExists(roomId) {
  if (!(await Room.exists({ _id: roomId }))) {
    throw httpError(404, "Rummet finns inte");
  }
}

// populate byter ut id:n mot riktiga uppgifter, så att svaret visar
// rummets namn och användarens namn i stället för bara id:n
const withDetails = [
  { path: "roomId", select: "name type capacity" },
  { path: "userId", select: "username" },
];

// GET /bookings: en User ser bara sina egna bokningar, en Admin ser alla.
// En Admin kan också välja en användare: GET /bookings?userId=...
export async function listBookings(req, res) {
  const isAdmin = req.user.role === "Admin";
  // Filtret bestämmer vilka bokningar jag hämtar. Ett tomt filter {} betyder alla.
  const filter = isAdmin ? {} : { userId: req.user.id };
  if (isAdmin && isId(req.query.userId)) filter.userId = req.query.userId;

  // Jag sorterar på starttid, tidigast först
  const bookings = await Booking.find(filter).sort({ startTime: 1 }).populate(withDetails);
  res.json(bookings);
}

// GET /bookings/:id: loadOwnBooking har redan hämtat bokningen och kollat ägaren
export async function getBooking(req, res) {
  await req.booking.populate(withDetails);
  res.json(req.booking);
}

// POST /bookings: här skapar jag en bokning.
// Jag gör kontrollerna i ordning, och det första felet stoppar allt.
export async function createBooking(req, res) {
  const { roomId, startTime, endTime } = req.body ?? {};

  // 1. Ser rummets id rätt ut? (400)
  if (!isId(roomId)) throw httpError(400, "Ange ett giltigt roomId");
  // 2. Går tiderna att läsa, och slutar bokningen efter att den börjar? (400)
  const { start, end } = parseTimes(startTime, endTime);
  // 3. Inte bakåt i tiden (400)
  if (start < new Date()) throw httpError(400, "Du kan inte boka bakåt i tiden");
  // 4. Finns kontot kvar? En token gäller en timme, så en borttagen
  //    användare kan fortfarande ha en giltig token. (401)
  if (!(await User.exists({ _id: req.user.id }))) {
    throw httpError(401, "Kontot finns inte längre");
  }
  // 5. Finns rummet? (404)
  await assertRoomExists(roomId);
  // 6. Är rummet ledigt? (409)
  await assertRoomIsFree(roomId, start, end);

  // 7. Jag sparar bokningen. userId tar jag från token, aldrig från bodyn.
  //    Annars skulle vem som helst kunna boka i någon annans namn.
  const booking = await Booking.create({
    roomId,
    userId: req.user.id,
    startTime: start,
    endTime: end,
  });
  // 8. Jag skickar en notis till ägaren och alla admins (se socket.js)
  notifyBooking("booking:created", booking, req.user);
  res.status(201).json(booking);
}

// PUT /bookings/:id (ägaren eller Admin): här ändrar jag en bokning.
// Fält som inte skickas behåller sitt gamla värde.
// ?? betyder "använd det till höger om det till vänster saknas".
export async function updateBooking(req, res) {
  const booking = req.booking; // redan hämtad och kollad av loadOwnBooking
  const { roomId, startTime, endTime } = req.body ?? {};

  // Samma kontroller som när bokningen skapades
  if (roomId !== undefined && !isId(roomId)) throw httpError(400, "Ange ett giltigt roomId");
  const newRoomId = roomId ?? booking.roomId.toString();
  const { start, end } = parseTimes(startTime ?? booking.startTime, endTime ?? booking.endTime);
  if (startTime !== undefined && start < new Date()) {
    throw httpError(400, "Du kan inte boka bakåt i tiden");
  }
  if (roomId !== undefined) await assertRoomExists(newRoomId);
  // Jag skickar med booking._id, så att bokningen inte räknas som en krock med sig själv
  await assertRoomIsFree(newRoomId, start, end, booking._id);

  // Jag sparar ändringen och skickar en notis
  booking.set({ roomId: newRoomId, startTime: start, endTime: end });
  await booking.save();
  notifyBooking("booking:updated", booking, req.user);
  res.json(booking);
}

// DELETE /bookings/:id (ägaren eller Admin): jag tar bort bokningen och skickar en notis
export async function deleteBooking(req, res) {
  await req.booking.deleteOne();
  notifyBooking("booking:deleted", req.booking, req.user);
  res.status(204).end(); // 204 betyder borttaget, utan innehåll i svaret
}
