// Vad filen gör: loggern (winston), som skriver ner vad som händer i appen.
// Varje rad får en nivå (info, warn eller error) och en tid.
import winston from "winston";

const { combine, timestamp, json, colorize, simple } = winston.format;
const isProduction = process.env.NODE_ENV === "production";

export const logger = winston.createLogger({
  // Lägsta nivån som loggas. "info" betyder info, warn och error.
  level: process.env.LOG_LEVEL ?? "info",
  // I filerna: varje rad som JSON med tid, så att det går att söka i loggarna
  format: combine(timestamp(), json()),
  // Var loggarna hamnar:
  transports: [
    // logs/error.log får bara fel
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    // logs/combined.log får allt. Mappen logs/ står i .gitignore.
    new winston.transports.File({ filename: "logs/combined.log" }),
    // Terminalen: färger och lättläst under utveckling, JSON i produktion
    new winston.transports.Console({
      format: isProduction ? combine(timestamp(), json()) : combine(colorize(), simple()),
    }),
  ],
});
