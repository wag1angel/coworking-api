// Lägger in några exempelrum, men bara om det inte redan finns rum.
// Kör: npm run seed
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { Room } from "../src/models/Room.js";

await connectDB();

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

await mongoose.disconnect();
