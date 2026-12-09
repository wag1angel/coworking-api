// Vad filen gör: begränsar antalet försök på /login och /register.
// Högst 50 försök per kvart och IP-adress, sedan svarar servern 429.
// Det gör det svårt att gissa lösenord (brute force) eller skapa massor av konton.
// Räknaren ligger i minnet, så den nollställs när servern startar om.
import { rateLimit } from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // en kvart, i millisekunder
  limit: 50, // högst 50 försök under den tiden
  standardHeaders: "draft-8", // headern RateLimit visar hur många försök som är kvar
  legacyHeaders: false, // inga gamla X-RateLimit-headers
  message: { error: "För många försök. Vänta en stund och försök igen." },
});
