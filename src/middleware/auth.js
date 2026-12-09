// Vad filen gör: skydden för rutterna.
// Middleware är en funktion som körs innan rutten. Den kan stoppa förfrågan
// eller släppa vidare den med next().
//   requireAuth: 401 = vem är du? (ingen eller fel token)
//   requireRole: 403 = får du? (inloggad, men fel roll)
import jwt from "jsonwebtoken";

// Kräver headern "Authorization: Bearer <token>".
// En giltig token ger req.user = { id, username, role }, som rutterna sedan använder.
export function requireAuth(req, res, next) {
  // Headern ser ut så här: "Bearer eyJhbGci...". Den delas upp i "Bearer" och själva token.
  const header = req.get("Authorization") ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Logga in först" });
  }

  try {
    // verify kollar signaturen och att token inte har gått ut. Annars kastar den ett fel.
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next(); // allt stämmer, släpp vidare till nästa steg
  } catch {
    res.status(401).json({ error: "Ogiltig eller utgången token" });
  }
}

// Används efter requireAuth, till exempel requireRole("Admin").
// Den ger tillbaka en middleware som bara släpper igenom rätt roll.
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ error: "Ingen behörighet" });
    }
    next();
  };
}
