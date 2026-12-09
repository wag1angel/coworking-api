// Vad filen gör: notiser i realtid med socket.io.
// Klienten har en öppen anslutning till servern, så servern kan skicka en notis
// direkt när en bokning skapas, ändras eller tas bort.
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { logger } from "./config/logger.js";

// socket.io-servern. Den sätts i initSocket och används sedan av notifyBooking.
let io = null;

// Startar socket.io på samma server som Express (anropas från server.js)
export function initSocket(httpServer) {
  io = new Server(httpServer);

  // Inloggning för anslutningen: samma kontroll som requireAuth.
  // Klienten skickar med sin token när den ansluter: io({ auth: { token } }).
  // Fel eller ingen token: anslutningen nekas med "Logga in först".
  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error("Logga in först"));
    }
  });

  // Körs när någon har anslutit
  io.on("connection", (socket) => {
    const { id, username, role } = socket.user;
    // Ett rum är en grupp av anslutningar. Varje användare får ett eget rum,
    // och alla admins hamnar dessutom i rummet "admins".
    socket.join(`user:${id}`);
    if (role === "Admin") socket.join("admins");

    logger.info(`Socket ansluten: ${username}`);
    socket.on("disconnect", () => logger.info(`Socket frånkopplad: ${username}`));
  });

  return io;
}

// Texten som visas för varje typ av händelse
const messages = {
  "booking:created": "En bokning har skapats",
  "booking:updated": "En bokning har ändrats",
  "booking:deleted": "En bokning har tagits bort",
};

// Skickar en notis till den som äger bokningen och till alla admins.
// Andra användare får den inte, för de ska inte se andras bokningar.
// byUser är den som gjorde ändringen (req.user).
export function notifyBooking(event, booking, byUser) {
  if (!io) return; // socket.io är inte startat, till exempel när ett skript körs

  io.to(`user:${booking.userId}`).to("admins").emit(event, {
    message: messages[event],
    by: byUser.username,
    at: new Date().toISOString(),
    booking: {
      id: booking.id,
      roomId: String(booking.roomId),
      userId: String(booking.userId),
      startTime: booking.startTime,
      endTime: booking.endTime,
    },
  });
}
