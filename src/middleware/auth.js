import jwt from "jsonwebtoken";

// Vem är du? Kräver headern "Authorization: Bearer <token>".
// En giltig token ger req.user = { id, username, role }.
export function requireAuth(req, res, next) {
  const header = req.get("Authorization") ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Logga in först" });
  }

  try {
    // Kastar ett fel om signaturen är fel eller tiden har gått ut
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Ogiltig eller utgången token" });
  }
}

// Får du? Används efter requireAuth, till exempel requireRole("Admin").
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ error: "Ingen behörighet" });
    }
    next();
  };
}
