import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import Movie from "../models/Movie.js";
import { inngest } from "../inngest/index.js";
import mongoose from "mongoose";

const cardNumberRegex = /^\d{16}$/;
const cvvRegex = /^\d{3}$/;
const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
const upiRegex = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;
const supportedPaymentMethods = ["card", "upi", "netbanking"];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const buildTransactionId = () =>
  `TXN-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

// GET /api/payment/booking/:bookingId
// Returns booking payment summary for the logged-in user.
export const getBookingPaymentDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Invalid booking id" });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.userId,
    }).lean();

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    let movieTitle = "Movie";

    if (booking.show && mongoose.Types.ObjectId.isValid(booking.show)) {
      const show = await Show.findById(booking.show).lean();

      if (show?.movie) {
        const movie = await Movie.findById(show.movie).select("title").lean();
        if (movie?.title) {
          movieTitle = movie.title;
        }
      }
    }

    return res.status(200).json({
      success: true,
      booking: {
        _id: booking._id,
        amount: booking.amount,
        isPaid: booking.isPaid,
        movieTitle,
        seats: Array.isArray(booking.bookedSeats) ? booking.bookedSeats : [],
      },
    });
  } catch (error) {
    console.error("getBookingPaymentDetails error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/payment/booking/:bookingId
// Demo-only payment simulation for an existing booking.
export const processBookingPayment = async (req, res) => {
  try {
    const userId = req.userId;
    const { bookingId } = req.params;
    const { paymentMethod = "card", cardNumber, expiry, cvv, upiId, bankName } =
      req.body;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Invalid booking id" });
    }

    const booking = await Booking.findOne({ _id: bookingId, user: userId });

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (booking.isPaid) {
      return res.status(400).json({ success: false, message: "Booking already paid" });
    }

    if (!supportedPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported payment method",
      });
    }

    if (paymentMethod === "card") {
      if (!cardNumber || !expiry || !cvv) {
        return res
          .status(400)
          .json({ success: false, message: "All card fields are required" });
      }

      if (!cardNumberRegex.test(String(cardNumber).trim())) {
        return res
          .status(400)
          .json({ success: false, message: "Card number must be 16 digits" });
      }

      if (!expiryRegex.test(String(expiry).trim())) {
        return res
          .status(400)
          .json({ success: false, message: "Expiry must be in MM/YY format" });
      }

      if (!cvvRegex.test(String(cvv).trim())) {
        return res
          .status(400)
          .json({ success: false, message: "CVV must be 3 digits" });
      }
    }

    if (paymentMethod === "upi") {
      if (!upiId || !upiRegex.test(String(upiId).trim())) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid UPI ID",
        });
      }
    }

    if (paymentMethod === "netbanking") {
      if (!bankName) {
        return res.status(400).json({
          success: false,
          message: "Please select a bank",
        });
      }
    }

    // Simulate network/gateway latency for demo realism
    await wait(2000);

    const transactionId = buildTransactionId();

    await Order.create({
      userId,
      amount: Number(booking.amount),
      transactionId,
      status: "success",
    });

    booking.isPaid = true;
    booking.paymentLink = "";
    await booking.save();

    try {
      await inngest.send({
        name: "app/show.booked",
        data: { bookingId: booking._id.toString() },
      });
    } catch (inngestError) {
      console.error("Inngest payment dispatch failed:", inngestError.message);
    }

    return res.status(200).json({
      success: true,
      message: `Payment successful via ${paymentMethod.toUpperCase()} (Demo Only)`,
      transactionId,
    });
  } catch (error) {
    console.error("processBookingPayment error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/payment/history
// Returns only the logged-in user's successful demo orders.
export const getPaymentHistory = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
