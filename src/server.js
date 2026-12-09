import http from "node:http";
import { app } from "./app.js";
import { connectDB } from "./config/db.js";
import { initSocket } from "./socket.js";

const port = Number(process.env.PORT ?? 3000);

// Stoppa direkt om en hemlighet saknas, i stället för att krascha senare
for (const name of ["MONGODB_URI", "JWT_SECRET"]) {
  if (!process.env[name]) {
    console.error(`${name} saknas. Kopiera .env.example till .env och fyll i den.`);
    process.exit(1);
  }
}

try {
  // Anslut till databasen först, starta servern sedan
  await connectDB();

  // Express och socket.io delar samma HTTP-server och port
  const server = http.createServer(app);
  initSocket(server);

  server.listen(port, () => {
    console.log(`Servern körs på http://localhost:${port}`);
  });
} catch (err) {
  console.error("Kunde inte starta:", err.message);
  process.exit(1);
}
