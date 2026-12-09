// I den här filen har jag registrering, inloggning och "vem är jag".
// En controller är det som faktiskt händer när en rutt anropas.
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { isText } from "../utils/validation.js";
import { httpError } from "../utils/httpError.js";

// Här skapar jag en JWT-token för en användare.
// I token lägger jag id, namn och roll. Alla kan läsa det, så jag lägger inga hemligheter där.
// Signaturen, som görs med JWT_SECRET, gör att ingen kan ändra innehållet utan att det märks.
// expiresIn: token slutar gälla efter en timme.
function createToken(user) {
  const payload = { id: user.id, username: user.username, role: user.role };
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  });
}

// POST /register: här skapar jag en ny användare
export async function register(req, res) {
  // Jag plockar bara ut username och password. Skickar någon med "role": "Admin"
  // ignorerar jag det, och rollen blir "User" (standardvärdet i User-modellen).
  const { username, password } = req.body ?? {};

  // 1. Båda måste vara text (det stoppar NoSQL-injektion)
  if (!isText(username) || !isText(password)) {
    throw httpError(400, "Skicka username och password som text");
  }
  // 2. Namnet måste ha en rimlig längd
  const name = username.trim();
  if (name.length < 3 || name.length > 30) {
    throw httpError(400, "Användarnamnet ska vara 3–30 tecken");
  }
  // 3. Lösenordet också. bcrypt läser bara de första 72 tecknen.
  if (password.length < 8 || password.length > 72) {
    throw httpError(400, "Lösenordet ska vara 8–72 tecken");
  }
  // 4. Namnet får inte vara upptaget
  if (await User.exists({ username: name })) {
    throw httpError(409, "Användarnamnet är upptaget");
  }

  // 5. Jag sparar användaren. Lösenordet hashas i User-modellen innan det sparas,
  //    och hashen tas bort ur svaret.
  const user = await User.create({ username: name, password });
  res.status(201).json(user);
}

// POST /login: här kollar jag namn och lösenord och skickar tillbaka en token
export async function login(req, res) {
  const { username, password } = req.body ?? {};

  // 1. Båda måste vara text
  if (!isText(username) || !isText(password)) {
    throw httpError(400, "Skicka username och password som text");
  }

  // 2. Jag hittar användaren och jämför lösenordet med hashen
  const user = await User.findOne({ username: username.trim() });
  const ok = user && (await user.checkPassword(password));

  // 3. Jag ger samma svar om namnet eller lösenordet är fel,
  //    så att ingen kan ta reda på vilka användarnamn som finns
  if (!ok) {
    throw httpError(401, "Fel användarnamn eller lösenord");
  }

  // 4. Allt stämmer, så jag skickar tillbaka en token och användaren, utan hash
  res.json({ token: createToken(user), user });
}

// GET /me: här visar jag vad som står i token (requireAuth har redan lagt det i req.user)
export function me(req, res) {
  res.json({ user: req.user });
}
