import express from "express";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = express.Router();

authRouter.post("/register", auth.register);
authRouter.post("/login", auth.login);
authRouter.get("/me", requireAuth, auth.me);
