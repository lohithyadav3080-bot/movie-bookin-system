import express from "express";
import {
  createBooking,
  getOccupiedSeats,
} from "../controllers/bookingController.js";
import { protectAuth } from "../middleware/auth.js";

const bookingRouter = express.Router();

bookingRouter.post("/create", protectAuth, createBooking);
bookingRouter.get("/seats/:showId", getOccupiedSeats);

export default bookingRouter;
