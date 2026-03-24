import express from "express";
import { protectAdmin, protectAuth } from "../middleware/auth.js";
import {
  getAllBookings,
  getAllShows,
  getAllUsers,
  getDashboardData,
  isAdmin,
} from "../controllers/adminController.js";

const adminRouter = express.Router();

adminRouter.get("/is-admin", protectAuth, isAdmin);
adminRouter.get("/dashboard", protectAuth, protectAdmin, getDashboardData);
adminRouter.get("/all-shows", protectAuth, protectAdmin, getAllShows);
adminRouter.get("/all-bookings", protectAuth, protectAdmin, getAllBookings);
adminRouter.get("/all-users", protectAuth, protectAdmin, getAllUsers);

export default adminRouter;
