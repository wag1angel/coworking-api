import { app } from "./app.js";
import { connectDB } from "./config/db.js";

const port = Number(process.env.PORT ?? 3000);

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI saknas. Kopiera .env.example till .env och fyll i den.");
  process.exit(1);
}

try {
  // Anslut till databasen först, starta servern sedan
  await connectDB();
  app.listen(port, () => {
    console.log(`Servern körs på http://localhost:${port}`);
  });
} catch (err) {
  console.error("Kunde inte starta:", err.message);
  process.exit(1);
}
