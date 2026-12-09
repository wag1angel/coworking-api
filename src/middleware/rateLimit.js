import { rateLimit } from "express-rate-limit";

// Högst 50 inloggningar eller registreringar per kvart och IP-adress.
// Gör det svårt att gissa lösenord (brute force) eller skapa massor av konton.
// Räknaren ligger i minnet, så den nollställs när servern startar om.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "För många försök. Vänta en stund och försök igen." },
});
