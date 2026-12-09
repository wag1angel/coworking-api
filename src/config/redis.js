// Vad filen gör: cachen i Redis.
// En cache är en snabb kopia av data, så att vi slipper fråga databasen varje gång.
// Om Redis inte körs fungerar appen ändå, bara utan cache.
import { createClient } from "redis";
import { logger } from "./logger.js";

// Anslutningen till Redis. Förblir null om REDIS_URL saknas.
let client = null;

// Ansluter till Redis i bakgrunden (anropas från server.js)
export function connectRedis() {
  if (!process.env.REDIS_URL) {
    logger.warn("REDIS_URL saknas, appen kör utan cache");
    return;
  }

  // disableOfflineQueue: när Redis är nere misslyckas kommandon direkt
  // i stället för att vänta i kö
  client = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true });

  // warned: så att varningen bara skrivs en gång, inte om och om igen
  let warned = false;
  client.on("ready", () => {
    warned = false;
    logger.info("Ansluten till Redis");
  });
  // Krävs: utan en error-lyssnare kraschar appen om Redis försvinner
  client.on("error", (err) => {
    if (!warned) logger.warn(`Redis svarar inte, kör utan cache tills vidare (${err.message})`);
    warned = true;
  });

  client.connect().catch(() => {}); // felet loggas redan i error-lyssnaren
}

// Hämtar ett värde ur cachen. Ger null om det saknas eller om Redis är nere.
export async function cacheGet(key) {
  if (!client?.isReady) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null; // Redis sparar text, så texten görs om till objekt
  } catch {
    return null;
  }
}

// Sparar ett värde i ett visst antal sekunder (setEx = spara och ta bort efter en viss tid)
export async function cacheSet(key, value, seconds) {
  if (!client?.isReady) return;
  try {
    await client.setEx(key, seconds, JSON.stringify(value));
  } catch {
    // Gick det inte att spara hämtas datan från databasen nästa gång i stället
  }
}

// Tar bort ett värde, till exempel när rummen har ändrats
export async function cacheDel(key) {
  if (!client?.isReady) return;
  try {
    await client.del(key);
  } catch {
    // Gick det inte att ta bort försvinner kopian ändå när tiden går ut
  }
}
