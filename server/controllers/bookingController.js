import { inngest } from "../inngest/index.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";

// Function to check availability of selected seats for a movie
const checkSeatsAvailability = async (showId, selectedSeats) => {
  try {
    const showData = await Show.findById(showId);
    if (!showData) return false;

    const occupiedSeats = showData.occupiedSeats || {};

    const isAnySeatTaken = selectedSeats.some((seat) => Boolean(occupiedSeats[seat]));

    return !isAnySeatTaken;
  } catch (error) {
    console.log(error.message);
    return false;
  }
};

export const createBooking = async (req, res) => {
  try {
    const userId = req.userId;
    const { showId, selectedSeats } = req.body;

    if (!showId || !Array.isArray(selectedSeats) || selectedSeats.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "showId and selectedSeats are required" });
    }

    const showData = await Show.findById(showId).populate("movie");

    if (!showData) {
      return res.status(400).json({
        success: false,
        message: "Selected show not found",
      });
    }

    if (new Date(showData.showDateTime) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Selected show has already started",
      });
    }

    // Check if the seat is available for the selected show
    const isAvailable = await checkSeatsAvailability(showId, selectedSeats);

    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Selected Seats are not available.",
      });
    }

    // Create a new booking
    const booking = await Booking.create({
      user: userId,
      show: showId,
      amount: showData.showPrice * selectedSeats.length,
      bookedSeats: selectedSeats,
    });

    selectedSeats.map((seat) => {
      showData.occupiedSeats[seat] = userId;
    });

    showData.markModified("occupiedSeats");

    await showData.save();

    booking.paymentLink = `/payment/${booking._id}`;
    await booking.save();

    // Run Inngest Scheduler Function to check payment status after 10 minutes
    try {
      await inngest.send({
        name: "app/checkpayment",
        data: {
          bookingId: booking._id.toString(),
        },
      });
    } catch (inngestError) {
      console.log("Inngest dispatch failed:", inngestError.message);
    }

    return res.status(200).json({
      success: true,
      bookingId: booking._id,
      paymentPath: `/payment/${booking._id}`,
      message: "Booking created. Complete demo payment to confirm.",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getOccupiedSeats = async (req, res) => {
  try {
    const { showId } = req.params;
    const showData = await Show.findById(showId);

    if (!showData) {
      return res.status(404).json({ success: false, message: "Show not found" });
    }

    const occupiedSeats = Object.entries(showData.occupiedSeats || {})
      .filter(([, userId]) => Boolean(userId))
      .map(([seatId]) => seatId);

    return res.status(200).json({ success: true, occupiedSeats });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
