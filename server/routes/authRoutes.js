import express from "express";
import { getProfile, login, signup } from "../controllers/authController.js";
import { protectAuth } from "../middleware/auth.js";

const authRouter = express.Router();

authRouter.post("/signup", signup);
authRouter.post("/login", login);
authRouter.get("/profile", protectAuth, getProfile);

export default authRouter;
