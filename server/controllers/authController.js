import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ADMIN_EMAIL = "admin@quickshow.com";
const ADMIN_PASSWORD = "admin123";

const createToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "1h" });

// Signup controller
export const signup = async (req, res) => {
  try {
    const firstname = req.body.firstname?.trim();
    const lastname = req.body.lastname?.trim() || "";
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password?.trim();

    if (!firstname || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All required fields must be provided" });
    }

    if (firstname.length < 3) {
      return res
        .status(400)
        .json({ success: false, message: "First name must be at least 3 characters" });
    }

    if (!emailRegex.test(email)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid email format" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ success: false, message: "Password must be at least 6 characters" });
    }

    if (email === ADMIN_EMAIL && password !== ADMIN_PASSWORD) {
      return res.status(400).json({
        success: false,
        message: "Use configured admin credentials for this account",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      firstname,
      lastname,
      email,
      password: hashedPassword,
      isAdmin: email === ADMIN_EMAIL && password === ADMIN_PASSWORD,
    });

    const token = createToken(user._id.toString());

    return res.status(200).json({
      success: true,
      message: "Signup successful",
      token,
      user: {
        _id: user._id,
        firstname: user.firstname,
        lastname: user.lastname,
        email: user.email,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Login controller
export const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password?.trim();

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All required fields must be provided" });
    }

    if (!emailRegex.test(email)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid email format" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ success: false, message: "Password must be at least 6 characters" });
    }

    let user = await User.findOne({ email });

    if (email === ADMIN_EMAIL) {
      if (password !== ADMIN_PASSWORD) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });
      }

      if (!user) {
        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
        user = await User.create({
          firstname: "Admin",
          lastname: "",
          email: ADMIN_EMAIL,
          password: hashedPassword,
          isAdmin: true,
        });
      } else {
        const hasAdminPassword = await bcrypt.compare(ADMIN_PASSWORD, user.password);
        if (!hasAdminPassword || !user.isAdmin) {
          user.password = await bcrypt.hash(ADMIN_PASSWORD, 10);
          user.isAdmin = true;
          await user.save();
        }
      }

      const token = createToken(user._id.toString());

      return res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        user: {
          _id: user._id,
          firstname: user.firstname,
          lastname: user.lastname,
          email: user.email,
          isAdmin: true,
        },
      });
    }

    if (!user) {
      return res.status(400).json({ success: false, message: "User not found" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    if (email !== ADMIN_EMAIL && user.isAdmin) {
      user.isAdmin = false;
      await user.save();
    }

    const token = createToken(user._id.toString());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        firstname: user.firstname,
        lastname: user.lastname,
        email: user.email,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Protected profile controller
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");

    if (!user) {
      return res.status(400).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
