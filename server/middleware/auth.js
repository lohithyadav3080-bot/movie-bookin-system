import jwt from "jsonwebtoken";
import User from "../models/User.js";

const ADMIN_EMAIL = "admin@quickshow.com";

export const protectAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.userId = decoded.userId;
      next();
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return res
          .status(401)
          .json({ success: false, message: "Session expired" });
      }

      return res.status(401).json({ success: false, message: "Invalid token" });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const protectAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("isAdmin email");

    if (!user || !user.isAdmin || user.email !== ADMIN_EMAIL) {
      return res.status(401).json({ success: false, message: "not authorized" });
    }

    next();
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
