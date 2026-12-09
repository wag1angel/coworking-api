// I den här filen har jag cachen i Redis.
// En cache är en snabb kopia av data, så att jag slipper fråga databasen varje gång.
// Om Redis inte körs fungerar appen ändå, bara utan cache.
import { createClient } from "redis";
import { logger } from "./logger.js";

// Min anslutning till Redis. Den är null om REDIS_URL saknas.
let client = null;

// Jag ansluter till Redis i bakgrunden (anropas från server.js)
export function connectRedis() {
  if (!process.env.REDIS_URL) {
    logger.warn("REDIS_URL saknas, appen kör utan cache");
    return;
  }

  // disableOfflineQueue: när Redis är nere ska kommandon misslyckas direkt
  // i stället för att vänta i kö
  client = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true });

  // warned gör att varningen bara skrivs en gång, inte om och om igen
  let warned = false;
  client.on("ready", () => {
    warned = false;
    logger.info("Ansluten till Redis");
  });
  // Den här error-lyssnaren måste finnas, annars kraschar appen om Redis försvinner
  client.on("error", (err) => {
    if (!warned) logger.warn(`Redis svarar inte, kör utan cache tills vidare (${err.message})`);
    warned = true;
  });

  client.connect().catch(() => {}); // felet loggar jag redan i error-lyssnaren
}

// Jag hämtar ett värde ur cachen. Saknas det, eller är Redis nere, får jag null.
export async function cacheGet(key) {
  if (!client?.isReady) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null; // Redis sparar text, så jag gör om texten till ett objekt
  } catch {
    return null;
  }
}

// Jag sparar ett värde i ett visst antal sekunder (setEx = spara och ta bort efter en viss tid)
export async function cacheSet(key, value, seconds) {
  if (!client?.isReady) return;
  try {
    await client.setEx(key, seconds, JSON.stringify(value));
  } catch {
    // Gick det inte att spara hämtar jag datan från databasen nästa gång i stället
  }
}

// Jag tar bort ett värde, till exempel när rummen har ändrats
export async function cacheDel(key) {
  if (!client?.isReady) return;
  try {
    await client.del(key);
  } catch {
    // Gick det inte att ta bort försvinner kopian ändå när tiden har gått ut
  }
}
