import { Room } from "../models/Room.js";
import { Booking } from "../models/Booking.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/validation.js";
import { notifyBooking } from "../socket.js";

// GET /rooms: alla inloggade får se rummen, annars kan ingen boka
export async function listRooms(req, res) {
  const rooms = await Room.find().sort({ name: 1 });
  res.json(rooms);
}

// GET /rooms/:id
export async function getRoom(req, res) {
  const room = isId(req.params.id) ? await Room.findById(req.params.id) : null;
  if (!room) throw httpError(404, "Rummet finns inte");
  res.json(room);
}

// POST /rooms (Admin)
export async function createRoom(req, res) {
  // Bara de tre fälten från schemat sparas, inget annat ur bodyn
  const { name, capacity, type } = req.body ?? {};
  const room = await Room.create({ name, capacity, type });
  res.status(201).json(room);
}

// PUT /rooms/:id (Admin). Fält som inte skickas behåller sitt gamla värde.
export async function updateRoom(req, res) {
  const { name, capacity, type } = req.body ?? {};
  const room = isId(req.params.id)
    ? await Room.findByIdAndUpdate(
        req.params.id,
        { name, capacity, type },
        { returnDocument: "after", runValidators: true },
      )
    : null;
  if (!room) throw httpError(404, "Rummet finns inte");
  res.json(room);
}

// DELETE /rooms/:id (Admin)
export async function deleteRoom(req, res) {
  const room = isId(req.params.id) ? await Room.findByIdAndDelete(req.params.id) : null;
  if (!room) throw httpError(404, "Rummet finns inte");
  // Rummets bokningar tas bort också, annars pekar de på ett rum som inte finns.
  // De som hade bokat får en notis.
  const bookings = await Booking.find({ roomId: room._id });
  await Booking.deleteMany({ roomId: room._id });
  for (const booking of bookings) {
    notifyBooking("booking:deleted", booking, req.user);
  }
  res.status(204).end();
}
