// I den här filen startar jag hela appen.
// Ordningen: jag kollar hemligheterna, ansluter till MongoDB, startar Redis och sist servern.
import http from "node:http";
import { app } from "./app.js";
import { connectDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { initSocket } from "./socket.js";
import { logger } from "./config/logger.js";

// Porten tar jag från .env. Finns den inte där kör jag på 3000.
const port = Number(process.env.PORT ?? 3000);

// 1. Saknas en hemlighet i .env stoppar jag direkt, så att appen inte kraschar senare
for (const name of ["MONGODB_URI", "JWT_SECRET"]) {
  if (!process.env[name]) {
    logger.error(`${name} saknas. Kopiera .env.example till .env och fyll i den.`);
    process.exit(1);
  }
}

// 2. Om ett fel inte fångas någon annanstans loggar jag det och stänger av appen.
//    Då kan appen vara i ett trasigt läge, så det är säkrare att starta om den.
process.on("unhandledRejection", (reason) => {
  logger.error("Ohanterat Promise-fel", { reason: String(reason) });
  process.exit(1);
});
process.on("uncaughtException", (err) => {
  logger.error("Ohanterat undantag", { message: err.message, stack: err.stack });
  process.exit(1);
});

try {
  // 3. Jag ansluter till databasen innan servern startar.
  //    Redis får ansluta i bakgrunden, eftersom appen fungerar utan cache också.
  await connectDB();
  connectRedis();

  // 4. Express och socket.io får dela samma server, alltså samma port
  const server = http.createServer(app);
  initSocket(server);

  // 5. Nu börjar servern ta emot förfrågningar
  server.listen(port, () => {
    logger.info(`Servern körs på http://localhost:${port}`);
  });
} catch (err) {
  logger.error(`Kunde inte starta: ${err.message}`);
  process.exit(1);
}
