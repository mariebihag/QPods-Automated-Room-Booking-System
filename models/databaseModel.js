/**
 * models/databaseModel.js
 * -----------------------------------------------\
 * Defines the MongoDB collections (schemas) used by
 * the QuietPods system:
 * - User      : registered client accounts
 * - Pod       : each bookable quiet workspace
 * - Booking   : a reservation made for a pod (supports single/multi-day & access codes)
 * - Contact   : messages submitted on the contact form
 * -----------------------------------------------\
 */

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// ---------- User Schema ----------
const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

// Hash the password before saving a new user
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare password method for login authentication
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// ---------- Pod Schema ----------
const podSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["Solo", "Duo", "Group", "Executive", "Lounge", "Recording"],
      required: true,
    },
    capacity: { type: Number, required: true },
    pricePerHour: { type: Number, required: true }, // PHP rate per hour
    description: { type: String, required: true },
    image: { type: String, required: true }, // Main image or fallback string
    images: [{ type: String }], // Array to support room image carousel
    features: [{ type: String }],
    status: { type: String, enum: ["Available", "Occupied", "Needs Cleaning"], default: "Available" },
    badge: { type: String, default: "" }, // e.g., "Most Popular", "Best Value"
  },
  { timestamps: true }
);

// ---------- Admin Settings Schema ----------
const adminSettingSchema = new mongoose.Schema(
  {
    cleaningRule: { type: String, default: "Staff must clean the room at least one hour before guest arrival." },
    guestRule: { type: String, default: "Guests must receive a welcome snack and a quick check-in briefing." },
    gracePeriodHours: { type: Number, default: 2 },
  },
  { timestamps: true }
);

// ---------- Contact Schema ----------
const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

// ---------- Booking Schema ----------
const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    podId: { type: mongoose.Schema.Types.ObjectId, ref: "Pod", required: true },
    podName: { type: String, required: true },
    
    // Scheduling parameters
    date: { type: String, required: true },       // Start Date (YYYY-MM-DD)
    endDate: { type: String, default: null },     // End Date (null for single-day)
    bookingType: { type: String, enum: ["hourly", "daily", "range"], default: "hourly" },
    
    startTime: { type: String, required: true },   // HH:MM (e.g. 09:00)
    duration: { type: Number, required: true },    // duration in hours
    
    // Access and Compliance
    accessCode: { type: String, required: true },  // Generated code (e.g. QP-XXXX)
    termsAccepted: { type: Boolean, default: false },
    
    // Financial and Payment
    paymentMethod: { type: String, enum: ["Over the Counter", "GCash"], required: true },
    voucherApplied: { type: String, default: "" },
    originalTotal: { type: Number, required: true },
    finalTotal: { type: Number, required: true },

    cancellationReason: { type: String, default: "" },
    cancelledAt: { type: Date, default: null },
    refundEligible: { type: Boolean, default: false },
    refundAmount: { type: Number, default: 0 },
    refundStatus: { type: String, default: "Not eligible" },
    
    specialRequests: { type: String, default: "" },
    status: { type: String, enum: ["Pending", "Confirmed", "Cancelled"], default: "Confirmed" },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
const Pod = mongoose.model("Pod", podSchema);
const Contact = mongoose.model("Contact", contactSchema);
const Booking = mongoose.model("Booking", bookingSchema);
const AdminSetting = mongoose.model("AdminSetting", adminSettingSchema);

module.exports = { User, Pod, Contact, Booking, AdminSetting };