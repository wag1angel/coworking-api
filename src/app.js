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

// Bakom en proxy (som på Render eller Railway) kommer klientens IP-adress
// i headern X-Forwarded-For, och den behövs för att räkna inloggningsförsök.
// Därför litar vi bara på den headern i produktion. Lokalt finns ingen proxy,
// och då skulle vem som helst kunna fejka sin IP-adress och slippa förbi gränsen.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// 1. Säkerhetsheaders i varje svar (Helmet ger inte HTTPS, det gör hostingen).
// upgrade-insecure-requests stängs av: Safari skickar annars http://localhost
// vidare till https och testsidan slutar fungera. I produktion kommer HTTPS från hostingen.
app.use(
  helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  }),
);
// 2. Logga varje förfrågan
app.use(requestLogger);
// 3. Läs JSON-bodyn och lägg den i req.body. Max 10 kB.
app.use(express.json({ limit: "10kb" }));

// 4. Rutterna
app.get("/", (req, res) => {
  res.json({ message: "Coworking-API:t är igång!" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use(authRouter); // POST /register, POST /login, GET /me
app.use("/rooms", roomsRouter);
app.use("/bookings", bookingsRouter);
app.use("/users", usersRouter);

// Testsidan för notiser: http://localhost:3000/notiser.html
app.use(express.static(path.join(import.meta.dirname, "..", "public")));

// 5. Ingen rutt matchade
app.use(notFound);
// 6. Felhanteraren ligger alltid sist
app.use(errorHandler);
