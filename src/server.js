import http from "node:http";
import { app } from "./app.js";
import { connectDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { initSocket } from "./socket.js";
import { logger } from "./config/logger.js";

const port = Number(process.env.PORT ?? 3000);

// Stoppa direkt om en hemlighet saknas, i stället för att krascha senare
for (const name of ["MONGODB_URI", "JWT_SECRET"]) {
  if (!process.env[name]) {
    logger.error(`${name} saknas. Kopiera .env.example till .env och fyll i den.`);
    process.exit(1);
  }
}

// Fel som ingen fångade: logga och avsluta. Appen är då i ett okänt läge,
// och det är säkrare att Render (eller PM2) startar om den rent.
process.on("unhandledRejection", (reason) => {
  logger.error("Ohanterat Promise-fel", { reason: String(reason) });
  process.exit(1);
});
process.on("uncaughtException", (err) => {
  logger.error("Ohanterat undantag", { message: err.message, stack: err.stack });
  process.exit(1);
});

try {
  // Databasen måste finnas innan servern startar. Redis får ansluta i bakgrunden.
  await connectDB();
  connectRedis();

  // Express och socket.io delar samma HTTP-server och port
  const server = http.createServer(app);
  initSocket(server);

  server.listen(port, () => {
    logger.info(`Servern körs på http://localhost:${port}`);
  });
} catch (err) {
  logger.error(`Kunde inte starta: ${err.message}`);
  process.exit(1);
}
