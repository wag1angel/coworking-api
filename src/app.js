// I den här filen bygger jag Express-appen.
// Varje förfrågan går igenom app.use-raderna uppifrån och ner, så ordningen är viktig.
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
// Jag behöver IP-adressen för att räkna inloggningsförsök, men jag litar bara på headern
// i produktion. Lokalt finns ingen proxy, och då kunde vem som helst fejka sin IP-adress.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// 1. Helmet: lägger till säkerhetsheaders i varje svar och tar bort X-Powered-By.
//    upgradeInsecureRequests har jag stängt av, annars skickar Safari http://localhost vidare till https.
app.use(
  helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  }),
);
// 2. Jag loggar varje förfrågan: metod, adress, statuskod och tid
app.use(requestLogger);
// 3. Jag gör om JSON-bodyn till ett objekt i req.body. Är den större än 10 kB stoppas den.
app.use(express.json({ limit: "10kb" }));

// 4. Rutterna
// Startsidan visar bara att servern är igång
app.get("/", (req, res) => {
  res.json({ message: "Coworking-API:t är igång!" });
});

// Hälsokontroll: här kan en hostingtjänst fråga om appen lever
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use(authRouter); // POST /register, POST /login, GET /me
app.use("/rooms", roomsRouter); // allt som börjar med /rooms
app.use("/bookings", bookingsRouter); // allt som börjar med /bookings
app.use("/users", usersRouter); // allt som börjar med /users

// 5. Filerna i mappen public, till exempel min testsida http://localhost:3000/notiser.html
app.use(express.static(path.join(import.meta.dirname, "..", "public")));

// 6. Om ingen rutt matchade adressen svarar jag 404
app.use(notFound);
// 7. Felhanteraren ligger alltid sist. Alla fel hamnar där och får rätt statuskod.
app.use(errorHandler);
