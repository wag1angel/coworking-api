import express from "express";
import * as rooms from "../controllers/roomsController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const roomsRouter = express.Router();

// Alla rutter här kräver inloggning: vem är du?
roomsRouter.use(requireAuth);

// Alla inloggade får läsa
roomsRouter.get("/", rooms.listRooms);
roomsRouter.get("/:id", rooms.getRoom);

// Bara Admin får ändra: får du?
roomsRouter.post("/", requireRole("Admin"), rooms.createRoom);
roomsRouter.put("/:id", requireRole("Admin"), rooms.updateRoom);
roomsRouter.delete("/:id", requireRole("Admin"), rooms.deleteRoom);
