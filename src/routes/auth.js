import express from "express";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";

export const authRouter = express.Router();

// Begränsat antal försök, se middleware/rateLimit.js
authRouter.post("/register", authLimiter, auth.register);
authRouter.post("/login", authLimiter, auth.login);
authRouter.get("/me", requireAuth, auth.me);
