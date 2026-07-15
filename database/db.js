/**
 * database/db.js
 * -----------------------------------------------
 * Handles the MongoDB connection using Mongoose.
 * Keeping this in its own file (separate from
 * server.js) is part of the MultiFile structure:
 * it isolates database concerns from server setup.
 * -----------------------------------------------
 */

const mongoose = require("mongoose");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully:", process.env.MONGO_URI);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1); // stop the app if the DB can't connect
  }
}

module.exports = connectDB;
