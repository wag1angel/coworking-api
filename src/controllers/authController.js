import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { isText } from "../utils/validation.js";
import { httpError } from "../utils/httpError.js";

// Token innehåller id, namn och roll. Alla kan läsa payloaden,
// så inga hemligheter här. Signaturen gör att ingen kan ändra den.
function createToken(user) {
  const payload = { id: user.id, username: user.username, role: user.role };
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  });
}

// POST /register
export async function register(req, res) {
  // Vi plockar bara ut de fält vi vill ha. Skickar någon "role": "Admin"
  // ignoreras det, och rollen blir "User".
  const { username, password } = req.body ?? {};

  if (!isText(username) || !isText(password)) {
    throw httpError(400, "Skicka username och password som text");
  }
  const name = username.trim();
  if (name.length < 3 || name.length > 30) {
    throw httpError(400, "Användarnamnet ska vara 3–30 tecken");
  }
  // bcrypt läser bara de första 72 tecknen
  if (password.length < 8 || password.length > 72) {
    throw httpError(400, "Lösenordet ska vara 8–72 tecken");
  }
  if (await User.exists({ username: name })) {
    throw httpError(409, "Användarnamnet är upptaget");
  }

  // Lösenordet hashas i User-modellen innan det sparas
  const user = await User.create({ username: name, password });
  res.status(201).json(user);
}

// POST /login
export async function login(req, res) {
  const { username, password } = req.body ?? {};

  if (!isText(username) || !isText(password)) {
    throw httpError(400, "Skicka username och password som text");
  }

  const user = await User.findOne({ username: username.trim() });
  const ok = user && (await user.checkPassword(password));

  // Samma svar om namnet eller lösenordet är fel,
  // så ingen kan ta reda på vilka användarnamn som finns
  if (!ok) {
    throw httpError(401, "Fel användarnamn eller lösenord");
  }

  res.json({ token: createToken(user), user });
}

// GET /me: visar vem token tillhör
export function me(req, res) {
  res.json({ user: req.user });
}
