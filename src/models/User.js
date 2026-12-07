import mongoose from "mongoose";
import bcrypt from "bcrypt";

// Rollerna som finns. Den som registrerar sig får alltid "User".
export const ROLES = ["User", "Admin"];

// Schemat kommer från projektbeskrivningen, med trim på namnet
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ROLES, default: "User" },
});

// Hasha lösenordet precis innan det sparas.
// isModified: sparas användaren igen av en annan anledning ska vi inte hasha hashen.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Jämför ett lösenord med den sparade hashen
userSchema.methods.checkPassword = function (password) {
  return bcrypt.compare(password, this.password);
};

// Hashen tas bort varje gång en användare skickas som JSON,
// så den kan aldrig läcka i ett svar
userSchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
