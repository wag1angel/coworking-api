// Det här skriptet lägger in fyra exempelrum, men bara om det inte redan finns rum.
// Jag kör det med: npm run seed
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { Room } from "../src/models/Room.js";

await connectDB();

// Jag räknar rummen som redan finns
const count = await Room.countDocuments();
if (count > 0) {
  console.log(`Det finns redan ${count} rum, inget lades till.`);
} else {
  await Room.insertMany([
    { name: "Konferensrum 1", capacity: 8, type: "conference" },
    { name: "Konferensrum 2", capacity: 4, type: "conference" },
    { name: "Arbetsplats A1", capacity: 1, type: "workspace" },
    { name: "Arbetsplats A2", capacity: 1, type: "workspace" },
  ]);
  console.log("La till 4 rum.");
}

// Jag stänger anslutningen, annars avslutas inte skriptet
await mongoose.disconnect();
