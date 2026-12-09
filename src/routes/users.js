import express from "express";
import * as users from "../controllers/usersController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const usersRouter = express.Router();

// Allt här är bara för Admin
usersRouter.use(requireAuth, requireRole("Admin"));

usersRouter.get("/", users.listUsers);
usersRouter.delete("/:id", users.deleteUser);
