// Vad filen gör: beskriver en användare i databasen (ett Mongoose-schema)
// och ser till att lösenordet alltid hashas och aldrig skickas ut.
import mongoose from "mongoose";
import bcrypt from "bcrypt";

// Rollerna som finns. Den som registrerar sig får alltid "User".
export const ROLES = ["User", "Admin"];

// Schemat: vilka fält en användare har och vilka regler som gäller för dem
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true }, // unique: två kan inte heta samma sak
  password: { type: String, required: true }, // sparas bara som hash, aldrig i klartext
  role: { type: String, enum: ROLES, default: "User" }, // enum: bara User eller Admin
});

// Körs automatiskt precis innan en användare sparas: hashar lösenordet med bcrypt.
// 10 är hur mycket jobb hashningen kräver. Högre tal gör lösenord svårare att gissa.
// isModified: har lösenordet inte ändrats ska hashen inte hashas en gång till.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Används vid inloggning: jämför lösenordet som skrevs in med den sparade hashen
userSchema.methods.checkPassword = function (password) {
  return bcrypt.compare(password, this.password);
};

// Körs varje gång en användare skickas som JSON: tar bort hashen,
// så att den aldrig kan läcka i ett svar
userSchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
