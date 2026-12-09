// Vad filen gör: bygger Express-appen.
// Varje förfrågan går igenom app.use-raderna uppifrån och ner, så ordningen spelar roll.
import path from "node:path";
import express from "express";
import helmet from "helmet";
import { requestLogger } from "./middleware/requestLogger.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import { authRouter } from "./routes/auth.js";
import { roomsRouter } from "./routes/rooms.js";
import { bookingsRouter } from "./routes/bookings.js";
import { usersRouter } from "./routes/users.js";

export const app = express();

// Bakom en proxy (som på Render) kommer klientens IP-adress i headern X-Forwarded-For.
// Den behövs för att räkna inloggningsförsök, men vi litar bara på den i produktion.
// Lokalt finns ingen proxy, och då skulle vem som helst kunna fejka sin IP-adress.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// 1. Helmet: lägger till säkerhetsheaders i varje svar och tar bort X-Powered-By.
//    upgradeInsecureRequests är avstängd, annars skickar Safari http://localhost vidare till https.
app.use(
  helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  }),
);
// 2. Loggar varje förfrågan: metod, adress, statuskod och tid
app.use(requestLogger);
// 3. Gör om JSON-bodyn till ett objekt i req.body. En body större än 10 kB stoppas.
app.use(express.json({ limit: "10kb" }));

// 4. Rutterna
// Startsidan: visar att servern är igång
app.get("/", (req, res) => {
  res.json({ message: "Coworking-API:t är igång!" });
});

// Hälsokontroll: en hostingtjänst kan fråga här om appen lever
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use(authRouter); // POST /register, POST /login, GET /me
app.use("/rooms", roomsRouter); // allt som börjar med /rooms
app.use("/bookings", bookingsRouter); // allt som börjar med /bookings
app.use("/users", usersRouter); // allt som börjar med /users

// 5. Filerna i mappen public, till exempel testsidan http://localhost:3000/notiser.html
app.use(express.static(path.join(import.meta.dirname, "..", "public")));

// 6. Ingen rutt matchade adressen: 404
app.use(notFound);
// 7. Felhanteraren ligger alltid sist. Alla fel hamnar här och blir rätt statuskod.
app.use(errorHandler);
