import { Booking } from "../models/Booking.js";
import { Room } from "../models/Room.js";
import { User } from "../models/User.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/validation.js";
import { parseTimes, overlapFilter } from "../utils/bookingRules.js";
import { notifyBooking } from "../socket.js";

// Kastar 409 om rummet redan är bokat någon gång mellan start och end
async function assertRoomIsFree(roomId, start, end, ignoreId) {
  if (await Booking.exists(overlapFilter(roomId, start, end, ignoreId))) {
    throw httpError(409, "Rummet är redan bokat den tiden");
  }
}

// Kastar 404 om rummet inte finns
async function assertRoomExists(roomId) {
  if (!(await Room.exists({ _id: roomId }))) {
    throw httpError(404, "Rummet finns inte");
  }
}

// Med rummets namn och användarens namn i stället för bara id:n
const withDetails = [
  { path: "roomId", select: "name type capacity" },
  { path: "userId", select: "username" },
];

// GET /bookings: en User ser sina egna, en Admin ser alla.
// En Admin kan också se en användares bokningar: GET /bookings?userId=...
export async function listBookings(req, res) {
  const isAdmin = req.user.role === "Admin";
  const filter = isAdmin ? {} : { userId: req.user.id };
  if (isAdmin && isId(req.query.userId)) filter.userId = req.query.userId;

  const bookings = await Booking.find(filter).sort({ startTime: 1 }).populate(withDetails);
  res.json(bookings);
}

// GET /bookings/:id (ägaren eller Admin, se loadOwnBooking)
export async function getBooking(req, res) {
  await req.booking.populate(withDetails);
  res.json(req.booking);
}

// POST /bookings
export async function createBooking(req, res) {
  const { roomId, startTime, endTime } = req.body ?? {};

  if (!isId(roomId)) throw httpError(400, "Ange ett giltigt roomId");
  const { start, end } = parseTimes(startTime, endTime);
  if (start < new Date()) throw httpError(400, "Du kan inte boka bakåt i tiden");
  // En token gäller en timme. Har en Admin tagit bort kontot under tiden
  // ska det inte gå att boka något mer.
  if (!(await User.exists({ _id: req.user.id }))) {
    throw httpError(401, "Kontot finns inte längre");
  }
  await assertRoomExists(roomId);
  await assertRoomIsFree(roomId, start, end);

  // userId tas från token, aldrig från bodyn.
  // Annars kan vem som helst boka i någon annans namn.
  const booking = await Booking.create({
    roomId,
    userId: req.user.id,
    startTime: start,
    endTime: end,
  });
  notifyBooking("booking:created", booking, req.user);
  res.status(201).json(booking);
}

// PUT /bookings/:id (ägaren eller Admin).
// Fält som inte skickas behåller sitt gamla värde.
export async function updateBooking(req, res) {
  const booking = req.booking;
  const { roomId, startTime, endTime } = req.body ?? {};

  if (roomId !== undefined && !isId(roomId)) throw httpError(400, "Ange ett giltigt roomId");
  const newRoomId = roomId ?? booking.roomId.toString();
  const { start, end } = parseTimes(startTime ?? booking.startTime, endTime ?? booking.endTime);
  if (startTime !== undefined && start < new Date()) {
    throw httpError(400, "Du kan inte boka bakåt i tiden");
  }
  if (roomId !== undefined) await assertRoomExists(newRoomId);
  // Bokningen själv räknas inte med, annars krockar den med sig själv
  await assertRoomIsFree(newRoomId, start, end, booking._id);

  booking.set({ roomId: newRoomId, startTime: start, endTime: end });
  await booking.save();
  notifyBooking("booking:updated", booking, req.user);
  res.json(booking);
}

// DELETE /bookings/:id (ägaren eller Admin)
export async function deleteBooking(req, res) {
  await req.booking.deleteOne();
  notifyBooking("booking:deleted", req.booking, req.user);
  res.status(204).end();
}
