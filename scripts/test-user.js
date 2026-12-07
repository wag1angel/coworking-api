// Testar User-modellen direkt mot databasen: skapa, hitta, uppdatera, ta bort.
// Kör: node --env-file=.env scripts/test-user.js
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { User } from "../src/models/User.js";

await connectDB();

await User.deleteMany({ username: "testare" });
const user = await User.create({ username: "testare", password: "hemligt123" });
console.log("Skapad:", user.username);

const all = await User.find();
console.log("Antal användare:", all.length);

const updated = await User.findByIdAndUpdate(
  user._id,
  { role: "Admin" },
  { returnDocument: "after", runValidators: true },
);
console.log("Uppdaterad roll:", updated.role);

await User.findByIdAndDelete(user._id);
console.log("Borttagen");

await mongoose.disconnect();
