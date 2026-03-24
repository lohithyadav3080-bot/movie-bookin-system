import express from "express";
import {
  addShow,
  getNowPlayingMovies,
  getShow,
  getShows,
} from "../controllers/showController.js";
import { protectAdmin, protectAuth } from "../middleware/auth.js";

const showRouter = express.Router();

showRouter.get("/now-playing", protectAuth, protectAdmin, getNowPlayingMovies);
showRouter.post("/add", protectAuth, protectAdmin, addShow);
showRouter.get("/all", getShows);
showRouter.get("/:movieId", getShow);

export default showRouter;
