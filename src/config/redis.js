import { createClient } from "redis";
import { logger } from "./logger.js";

let client = null;

// Ansluter till Redis i bakgrunden. Saknas Redis kör appen vidare utan cache,
// så ett cachefel kan aldrig stoppa API:t.
export function connectRedis() {
  if (!process.env.REDIS_URL) {
    logger.warn("REDIS_URL saknas, appen kör utan cache");
    return;
  }

  // disableOfflineQueue: när Redis är nere misslyckas kommandon direkt
  // i stället för att vänta i kö
  client = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true });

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

// Hämtar ett värde, eller null om det saknas eller Redis är nere
export async function cacheGet(key) {
  if (!client?.isReady) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null; // Redis sparar text
  } catch {
    return null;
  }
}

// Sparar ett värde i ett visst antal sekunder (setEx = set + expire)
export async function cacheSet(key, value, seconds) {
  if (!client?.isReady) return;
  try {
    await client.setEx(key, seconds, JSON.stringify(value));
  } catch {
    // Cachen är bara en genväg. Går den inte att spara hämtas datan från databasen nästa gång.
  }
}

// Tar bort ett värde, till exempel när rummen har ändrats
export async function cacheDel(key) {
  if (!client?.isReady) return;
  try {
    await client.del(key);
  } catch {
    // Går det inte att ta bort försvinner kopian ändå när tiden går ut
  }
}
