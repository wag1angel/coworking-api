// I den här filen har jag allt som händer med rum: lista, visa, skapa, ändra och ta bort.
// Rumslistan cachar jag i Redis (se config/redis.js).
import { Room } from "../models/Room.js";
import { Booking } from "../models/Booking.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/validation.js";
import { notifyBooking } from "../socket.js";
import { cacheGet, cacheSet, cacheDel } from "../config/redis.js";

// Namnet på rumslistan i cachen. Rummen är samma för alla, så alla delar samma kopia.
// Bokningar cachar jag aldrig, eftersom de är personliga.
const ROOMS_KEY = "rooms:all";

// GET /rooms: jag listar alla rum. Alla inloggade får se dem, annars kan ingen boka.
export async function listRooms(req, res) {
  // 1. Finns rummen i cachen? Då slipper jag fråga databasen.
  //    Headern X-Cache: HIT visar att svaret kom från cachen.
  const cached = await cacheGet(ROOMS_KEY);
  if (cached) {
    res.set("X-Cache", "HIT");
    return res.json(cached);
  }

  // 2. Annars hämtar jag rummen från databasen, sorterade på namn, och sparar en kopia i 60 sekunder.
  //    X-Cache: MISS visar att svaret kom från databasen.
  const rooms = await Room.find().sort({ name: 1 });
  await cacheSet(ROOMS_KEY, rooms, 60);
  res.set("X-Cache", "MISS");
  res.json(rooms);
}

// GET /rooms/:id: jag visar ett rum, eller svarar 404 om det inte finns
export async function getRoom(req, res) {
  const room = isId(req.params.id) ? await Room.findById(req.params.id) : null;
  if (!room) throw httpError(404, "Rummet finns inte");
  res.json(room);
}

// POST /rooms (bara Admin): jag skapar ett rum
export async function createRoom(req, res) {
  // Jag sparar bara de tre fälten från schemat, inget annat ur bodyn.
  // Fel värden stoppas av schemat i models/Room.js och ger 400.
  const { name, capacity, type } = req.body ?? {};
  const room = await Room.create({ name, capacity, type });
  await cacheDel(ROOMS_KEY); // rummen har ändrats, så jag slänger den gamla kopian i cachen
  res.status(201).json(room);
}

// PUT /rooms/:id (bara Admin): jag ändrar ett rum.
// Fält som inte skickas behåller sitt gamla värde.
// returnDocument: "after" gör att svaret visar rummet efter ändringen.
// runValidators: true gör att schemats regler kollas även när man ändrar.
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
  await cacheDel(ROOMS_KEY);
  res.json(room);
}

// DELETE /rooms/:id (bara Admin): jag tar bort ett rum och rummets bokningar
export async function deleteRoom(req, res) {
  const room = isId(req.params.id) ? await Room.findByIdAndDelete(req.params.id) : null;
  if (!room) throw httpError(404, "Rummet finns inte");
  await cacheDel(ROOMS_KEY);
  // Jag tar bort rummets bokningar också, annars pekar de på ett rum som inte finns.
  // Jag hämtar bokningarna först, så att de som hade bokat kan få en notis.
  const bookings = await Booking.find({ roomId: room._id });
  await Booking.deleteMany({ roomId: room._id });
  for (const booking of bookings) {
    notifyBooking("booking:deleted", booking, req.user);
  }
  res.status(204).end(); // 204 betyder borttaget, utan innehåll i svaret
}
