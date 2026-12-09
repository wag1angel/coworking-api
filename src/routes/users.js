// I den här filen har jag rutterna för användare. Adresserna börjar med /users (se app.js).
import express from "express";
import * as users from "../controllers/usersController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const usersRouter = express.Router();

// Allt här är bara för Admin: först måste man vara inloggad (401), sedan ha rätt roll (403)
usersRouter.use(requireAuth, requireRole("Admin"));

usersRouter.get("/", users.listUsers); // lista alla användare
usersRouter.delete("/:id", users.deleteUser); // ta bort en användare
