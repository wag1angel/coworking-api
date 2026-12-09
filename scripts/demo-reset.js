// Det här skriptet återställer databasen innan jag redovisar eller visar en demo.
// Det tar bort alla bokningar, rum och användare, lägger in fyra exempelrum
// och skapar en Admin (chefen / hemligt123).
// OBS: allt annat i databasen försvinner, så jag kör det bara mot min egen testdatabas.
// Jag kör det med: node --env-file=.env scripts/demo-reset.js
import mongoose from "mongoose";
import { createClient } from "redis";
import { connectDB } from "../src/config/db.js";
import { User } from "../src/models/User.js";
import { Room } from "../src/models/Room.js";
import { Booking } from "../src/models/Booking.js";

await connectDB();

// 1. Jag tömmer databasen. Ett tomt filter {} betyder "alla".
await Booking.deleteMany({});
await Room.deleteMany({});
await User.deleteMany({});

// 2. Jag lägger in fyra exempelrum
await Room.insertMany([
  { name: "Konferensrum 1", capacity: 8, type: "conference" },
  { name: "Konferensrum 2", capacity: 4, type: "conference" },
  { name: "Arbetsplats A1", capacity: 1, type: "workspace" },
  { name: "Arbetsplats A2", capacity: 1, type: "workspace" },
]);

// 3. Jag skapar en Admin. En Admin skapas bara här på servern, aldrig via API:t.
//    create() går genom pre("save"), så lösenordet hashas med bcrypt.
await User.create({ username: "chefen", password: "hemligt123", role: "Admin" });

// 4. Om jag använder Redis slänger jag den cachade rumslistan, så att ingen ser de gamla rummen.
//    reconnectStrategy: false gör att skriptet inte väntar om Redis inte körs.
if (process.env.REDIS_URL) {
  const client = createClient({ url: process.env.REDIS_URL, socket: { reconnectStrategy: false } });
  client.on("error", () => {});
  try {
    await client.connect();
    await client.del("rooms:all");
    await client.quit();
  } catch {
    // Redis körs inte, då finns ingen cache att rensa
  }
}

console.log("Klart: 4 rum, inga bokningar och en Admin (chefen / hemligt123).");
await mongoose.disconnect();
