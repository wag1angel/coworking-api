// Med det här skriptet testar jag User-modellen direkt mot databasen:
// skapa, hitta, uppdatera och ta bort en testanvändare.
// Jag kör det med: node --env-file=.env scripts/test-user.js
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { User } from "../src/models/User.js";

await connectDB();

// Jag tar bort en gammal testare om den finns, så att testet börjar från noll
await User.deleteMany({ username: "testare" });
// Jag skapar testaren. Lösenordet hashas automatiskt i User-modellen.
const user = await User.create({ username: "testare", password: "hemligt123" });
console.log("Skapad:", user.username);

// Jag hämtar alla användare
const all = await User.find();
console.log("Antal användare:", all.length);

// Jag ändrar rollen. runValidators kollar att rollen finns i schemat.
const updated = await User.findByIdAndUpdate(
  user._id,
  { role: "Admin" },
  { returnDocument: "after", runValidators: true },
);
console.log("Uppdaterad roll:", updated.role);

// Jag tar bort testaren
await User.findByIdAndDelete(user._id);
console.log("Borttagen");

await mongoose.disconnect();
