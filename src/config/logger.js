import winston from "winston";

const { combine, timestamp, json, colorize, simple } = winston.format;
const isProduction = process.env.NODE_ENV === "production";

// Loggar med nivå (error, warn, info) och tid, så att man kan söka i dem.
// error.log får bara fel, combined.log får allt. Mappen logs/ står i .gitignore.
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? "info",
  format: combine(timestamp(), json()),
  transports: [
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
    // Terminalen: lättläst under utveckling, JSON i produktion.
    // På Render syns terminalen under fliken Logs.
    new winston.transports.Console({
      format: isProduction ? combine(timestamp(), json()) : combine(colorize(), simple()),
    }),
  ],
});
