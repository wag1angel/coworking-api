import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { logger } from "./config/logger.js";

let io = null;

// Startar socket.io på samma server som Express
export function initSocket(httpServer) {
  io = new Server(httpServer);

  // Samma kontroll som requireAuth, fast för socket-anslutningar.
  // Klienten skickar sin token när den ansluter: io({ auth: { token } })
  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error("Logga in först"));
    }
  });

  io.on("connection", (socket) => {
    const { id, username, role } = socket.user;
    // Varje användare får ett eget rum, och alla admins delar rummet "admins"
    socket.join(`user:${id}`);
    if (role === "Admin") socket.join("admins");

    logger.info(`Socket ansluten: ${username}`);
    socket.on("disconnect", () => logger.info(`Socket frånkopplad: ${username}`));
  });

  return io;
}

const messages = {
  "booking:created": "En bokning har skapats",
  "booking:updated": "En bokning har ändrats",
  "booking:deleted": "En bokning har tagits bort",
};

// Skickar en notis till den som äger bokningen och till alla admins.
// byUser är den som gjorde ändringen (req.user).
export function notifyBooking(event, booking, byUser) {
  if (!io) return;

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
