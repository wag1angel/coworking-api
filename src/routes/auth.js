// I den här filen har jag rutterna för registrering och inloggning.
// En rutt är en metod och en adress som pekar på en funktion i en controller.
import express from "express";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";

export const authRouter = express.Router();

// authLimiter: högst 50 försök per kvart (se middleware/rateLimit.js)
authRouter.post("/register", authLimiter, auth.register);
authRouter.post("/login", authLimiter, auth.login);
// requireAuth: man måste vara inloggad för att se vem man är
authRouter.get("/me", requireAuth, auth.me);
