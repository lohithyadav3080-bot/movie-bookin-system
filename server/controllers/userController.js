import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import User from "../models/User.js";

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");

    if (!user) {
      return res.status(400).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// API Controller Function to Get User Bookings
export const getUserBookings = async (req, res) => {
  try {
    const user = req.userId;

    const bookings = await Booking.find({ user })
      .populate({
        path: "show",
        populate: { path: "movie" },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, bookings });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// API Controller Function to Update Favorite Movies in User document
export const updateFavorite = async (req, res) => {
  try {
    const { movieId } = req.body;
    const userId = req.userId;

    if (!movieId) {
      return res.status(400).json({ success: false, message: "movieId is required" });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(400).json({ success: false, message: "User not found" });
    }

    if (!user.favorites.includes(movieId)) {
      user.favorites.push(movieId);
    } else {
      user.favorites = user.favorites.filter((item) => item !== movieId);
    }

    await user.save();

    return res.status(200).json({ success: true, message: "Favorite movies updated" });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// API Controller Function to Get Favorite Movies from User document
export const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("favorites");

    if (!user) {
      return res.status(400).json({ success: false, message: "User not found" });
    }

    const favorites = user.favorites || [];

    // Getting movies from database
    const movies = await Movie.find({ _id: { $in: favorites } });

    return res.status(200).json({ success: true, movies });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
