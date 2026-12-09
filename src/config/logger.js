// I den här filen gör jag loggern (winston), som skriver ner vad som händer i appen.
// Varje rad får en nivå (info, warn eller error) och en tid.
import winston from "winston";

const { combine, timestamp, json, colorize, simple } = winston.format;
const isProduction = process.env.NODE_ENV === "production";

export const logger = winston.createLogger({
  // Lägsta nivån jag loggar. "info" betyder info, warn och error.
  level: process.env.LOG_LEVEL ?? "info",
  // I filerna sparar jag varje rad som JSON med tid, så att jag kan söka i loggarna
  format: combine(timestamp(), json()),
  // Här hamnar loggarna:
  transports: [
    // logs/error.log får bara fel
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    // logs/combined.log får allt. Mappen logs/ har jag i .gitignore.
    new winston.transports.File({ filename: "logs/combined.log" }),
    // I terminalen: färger och lättläst när jag utvecklar, JSON i produktion
    new winston.transports.Console({
      format: isProduction ? combine(timestamp(), json()) : combine(colorize(), simple()),
    }),
  ],
});
