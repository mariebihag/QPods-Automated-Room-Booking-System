/**
 * routes/routes.js
 * -----------------------------------------------
 * All application routes live here.
 * - Page routes  -> serve HTML views & perform authentication checks
 * - Auth APIs    -> signup, login, logout, session state
 * - Pod APIs     -> return database records of pods
 * - Booking APIs -> create reservation records, validate vouchers, generate access codes
 * -----------------------------------------------
 */

const express = require("express");
const path = require("path");
const router = express.Router();
const { User, Pod, Booking, Contact, AdminSetting } = require("../models/databaseModel");

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@quietpods.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin1234";

// Simple helper to generate unique access codes (e.g., QP-4F9A)
function generateAccessCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "QP-";
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Middleware to check if user is logged in (used ONLY for protecting secure API endpoints)
function requireApiAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  res.status(401).json({ error: "Unauthorized. Please log in first." });
}

function requireAdminAuth(req, res, next) {
  if (req.session && req.session.admin) {
    return next();
  }
  res.status(401).json({ error: "Unauthorized admin access." });
}

async function getOrCreateAdminSettings() {
  let settings = await AdminSetting.findOne();
  if (!settings) {
    settings = await AdminSetting.create({});
  }
  return settings;
}

/* ============ PAGE ROUTES ============ */

router.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../views/index.html"));
});

router.get("/rooms", (req, res) => {
  res.sendFile(path.join(__dirname, "../views/rooms.html"));
});

// The page now loads safely, and booking.js handles the login popup instead!
router.get("/booking", (req, res) => {
  res.sendFile(path.join(__dirname, "../views/booking.html"));
});

router.get(["/admin", "/admin/login"], (req, res) => {
  res.sendFile(path.join(__dirname, "../views/admin.html"));
});

/* ============ AUTHENTICATION API ============ */

// POST: Sign Up
router.post("/api/auth/signup", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Email is already registered" });
    }

    const newUser = new User({ fullName, email, password });
    await newUser.save();

    // Log the user in automatically after sign up
    req.session.user = {
      id: newUser._id,
      fullName: newUser.fullName,
      email: newUser.email,
    };

    res.status(201).json({ message: "Sign up successful", user: req.session.user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST: Log In
router.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    // Save session payload
    req.session.user = {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
    };

    res.json({ message: "Log in successful", user: req.session.user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET: Current Session User Info
router.get("/api/auth/me", (req, res) => {
  if (req.session && req.session.user) {
    res.json({ loggedIn: true, user: req.session.user });
  } else {
    res.json({ loggedIn: false });
  }
});

// POST: Log Out
router.post("/api/auth/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to log out" });
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Successfully logged out" });
  });
});

/* ============ CONTACT API ============ */
router.post("/api/contact", async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Name, email, and message are required." });
    }

    const newContact = new Contact({
      name,
      email,
      subject: subject || "General Inquiry",
      message,
    });

    await newContact.save();
    res.status(201).json({ message: "Message saved successfully." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ============ ADMIN API ============ */
router.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body;
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    req.session.admin = { email: ADMIN_EMAIL };
    return res.json({ message: "Admin login successful", admin: req.session.admin });
  }
  return res.status(401).json({ error: "Invalid admin credentials" });
});

router.get("/api/admin/me", (req, res) => {
  if (req.session && req.session.admin) {
    return res.json({ loggedIn: true, admin: req.session.admin });
  }
  res.json({ loggedIn: false });
});

router.post("/api/admin/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to log out admin" });
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Admin logged out" });
  });
});

router.get("/api/admin/dashboard", requireAdminAuth, async (req, res) => {
  try {
    const [users, pods, bookings, contacts, settings] = await Promise.all([
      User.find().sort({ createdAt: -1 }),
      Pod.find().sort({ createdAt: -1 }),
      Booking.find().sort({ createdAt: -1 }),
      Contact.find().sort({ createdAt: -1 }),
      getOrCreateAdminSettings(),
    ]);

    const formattedBookings = bookings.map((booking) => ({
      ...booking.toObject(),
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    }));

    const cancelledUsers = formattedBookings
      .filter((booking) => booking.status === "Cancelled")
      .map((booking) => ({
        id: booking._id,
        fullName: booking.fullName || "Unknown user",
        email: booking.email || "N/A",
        podName: booking.podName || "Unknown room",
        date: booking.date || "N/A",
        reason: booking.cancellationReason || "No reason provided",
        cancelledAt: booking.cancelledAt || booking.updatedAt || booking.createdAt,
      }))
      .sort((a, b) => new Date(b.cancelledAt || 0) - new Date(a.cancelledAt || 0));

    res.json({
      users: users.map((u) => ({ id: u._id, name: u.fullName, email: u.email, createdAt: u.createdAt })),
      pods: pods.map((p) => ({ id: p._id, name: p.name, category: p.category, status: p.status, capacity: p.capacity, pricePerHour: p.pricePerHour, accessCode: p.accessCode || "N/A" })),
      bookings: formattedBookings,
      cancelledUsers,
      contacts,
      settings: {
        cleaningRule: settings.cleaningRule,
        guestRule: settings.guestRule,
        gracePeriodHours: settings.gracePeriodHours,
      },
      notifications: {
        pendingCount: formattedBookings.filter((b) => b.status === "Pending").length,
        cancelledCount: cancelledUsers.length,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/api/admin/rules", requireAdminAuth, async (req, res) => {
  try {
    const settings = await getOrCreateAdminSettings();
    settings.cleaningRule = req.body.cleaningRule || settings.cleaningRule;
    settings.guestRule = req.body.guestRule || settings.guestRule;
    settings.gracePeriodHours = req.body.gracePeriodHours || settings.gracePeriodHours;
    await settings.save();
    res.json({ message: "Rules updated", settings });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/api/admin/rooms/:id/status", requireAdminAuth, async (req, res) => {
  try {
    const pod = await Pod.findById(req.params.id);
    if (!pod) return res.status(404).json({ error: "Room not found" });
    pod.status = req.body.status || pod.status;
    await pod.save();
    res.json({ message: "Room status updated", pod });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/admin/bookings/:id/cancel", requireAdminAuth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    const settings = await getOrCreateAdminSettings();
    const startDateTime = new Date(`${booking.date}T${booking.startTime}`);
    const hoursUntilStart = (startDateTime - new Date()) / 3600000;
    const refundEligible = booking.bookingType === "hourly" && hoursUntilStart >= settings.gracePeriodHours;

    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: "Cancelled",
          cancellationReason: req.body.reason || "Cancelled by admin",
          cancelledAt: new Date(),
          refundEligible,
          refundAmount: refundEligible ? Number(booking.finalTotal || booking.originalTotal || 0) : 0,
          refundStatus: refundEligible ? "Approved" : "Not eligible",
        },
      },
      { new: true, runValidators: false }
    );

    res.json({ message: "Booking cancelled", booking: updatedBooking });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ============ POD API ============ */

// GET all pods (supports ?category=Solo filter)
router.get("/api/pods", async (req, res) => {
  try {
    const filter = req.query.category ? { category: req.query.category } : {};
    const pods = await Pod.find(filter).sort({ pricePerHour: 1 });
    res.json(pods);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single pod by id
router.get("/api/pods/:id", async (req, res) => {
  try {
    const pod = await Pod.findById(req.params.id);
    if (!pod) return res.status(404).json({ error: "Pod not found" });
    res.json(pod);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ============ BOOKING API ============ */

// POST: Validate Promo Vouchers
router.post("/api/vouchers/apply", (req, res) => {
  const { code, originalTotal } = req.body;
  if (!code) return res.status(400).json({ error: "No code provided" });

  const upperCode = code.toUpperCase().trim();
  let discountRate = 0;

  // Simple static coupon rules
  if (upperCode === "WELCOME10") discountRate = 0.10; // 10% off
  else if (upperCode === "QUIET20") discountRate = 0.20; // 20% off
  else if (upperCode === "PROMO50") discountRate = 0.50; // 50% off
  else {
    return res.status(400).json({ error: "Invalid voucher code" });
  }

  const discountAmount = originalTotal * discountRate;
  const finalTotal = originalTotal - discountAmount;

  res.json({
    code: upperCode,
    discountAmount,
    finalTotal,
    message: `Voucher applied: ${discountRate * 100}% discount!`
  });
});

// CREATE a booking
router.post("/api/bookings", requireApiAuth, async (req, res) => {
  try {
    const bookingData = {
      ...req.body,
      userId: req.session.user.id,
      accessCode: generateAccessCode(), // Auto-generate reception access token
    };

    const booking = new Booking(bookingData);
    await booking.save();
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET user bookings (for cancellation and active passes list)
router.get("/api/bookings/my-bookings", requireApiAuth, async (req, res) => {
  try {
    const myBookings = await Booking.find({ userId: req.session.user.id }).sort({ createdAt: -1 });
    res.json(myBookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;