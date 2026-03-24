import express from "express";
import {
  getBookingPaymentDetails,
  getPaymentHistory,
  processBookingPayment,
} from "../controllers/paymentController.js";
import { protectAuth } from "../middleware/auth.js";

const paymentRouter = express.Router();

paymentRouter.get("/booking/:bookingId", protectAuth, getBookingPaymentDetails);
paymentRouter.post("/booking/:bookingId", protectAuth, processBookingPayment);
paymentRouter.get("/history", protectAuth, getPaymentHistory);

export default paymentRouter;
