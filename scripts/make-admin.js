// Det här skriptet gör en registrerad användare till Admin.
// Rollen sätter jag här på servern. Den som registrerar sig kan aldrig välja den själv.
// Jag kör det med: npm run make-admin -- chefen
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { User } from "../src/models/User.js";

// process.argv[2] är ordet efter kommandot, alltså användarnamnet
const username = process.argv[2];
if (!username) {
  console.error("Skriv användarnamnet, till exempel: npm run make-admin -- chefen");
  process.exit(1);
}

await connectDB();
// Jag hittar användaren och ändrar rollen till Admin
const user = await User.findOneAndUpdate(
  { username },
  { role: "Admin" },
  { returnDocument: "after" },
);

if (user) {
  // Rollen ligger i token, så en gammal token har kvar den gamla rollen
  console.log(`${user.username} är nu Admin. Logga in igen för att få en token med den nya rollen.`);
} else {
  console.log(`Hittade ingen användare som heter ${username}`);
}
await mongoose.disconnect();
