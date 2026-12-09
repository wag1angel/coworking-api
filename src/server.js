// Vad filen gör: startar hela appen.
// Ordningen: kolla hemligheterna → anslut till MongoDB → starta Redis → starta servern.
import http from "node:http";
import { app } from "./app.js";
import { connectDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { initSocket } from "./socket.js";
import { logger } from "./config/logger.js";

// Porten kommer från .env. Finns den inte där används 3000.
const port = Number(process.env.PORT ?? 3000);

// 1. Stoppa direkt om en hemlighet saknas i .env, i stället för att krascha senare
for (const name of ["MONGODB_URI", "JWT_SECRET"]) {
  if (!process.env[name]) {
    logger.error(`${name} saknas. Kopiera .env.example till .env och fyll i den.`);
    process.exit(1);
  }
}

// 2. Fel som ingen fångade någon annanstans: logga dem och stäng av appen.
//    Appen kan då vara i ett trasigt läge, och det är säkrare att starta om den.
process.on("unhandledRejection", (reason) => {
  logger.error("Ohanterat Promise-fel", { reason: String(reason) });
  process.exit(1);
});
process.on("uncaughtException", (err) => {
  logger.error("Ohanterat undantag", { message: err.message, stack: err.stack });
  process.exit(1);
});

try {
  // 3. Databasen måste vara ansluten innan servern startar.
  //    Redis får ansluta i bakgrunden, för appen fungerar utan cache också.
  await connectDB();
  connectRedis();

  // 4. Express och socket.io delar samma HTTP-server, alltså samma port
  const server = http.createServer(app);
  initSocket(server);

  // 5. Börja ta emot förfrågningar
  server.listen(port, () => {
    logger.info(`Servern körs på http://localhost:${port}`);
  });
} catch (err) {
  logger.error(`Kunde inte starta: ${err.message}`);
  process.exit(1);
}
