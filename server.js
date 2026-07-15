/**
 * server.js
 * -----------------------------------------------
 * Main entry point of the QuietPods application.
 * -----------------------------------------------
 */

require("dotenv").config();
const express = require("express");
const path = require("path");
const session = require("express-session"); // Added session import

const connectDB = require("./database/db");
const routes = require("./routes/routes");

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Connect to MongoDB
connectDB();

// 2. Middleware
app.use(express.json()); // parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // parse form submissions

// Configure Express Session (Needed for user logins to function)
app.use(
  session({
    secret: "quietpods-super-secret-key-2026",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // set to true if using HTTPS
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

// 3. Serve static frontend files (CSS, JS, images)
app.use(express.static(path.join(__dirname, "public")));

// 4. Serve HTML view files (home, rooms, booking pages)
app.use(express.static(path.join(__dirname, "views")));

// 5. Mount all application routes
app.use("/", routes);

// 6. 404 fallback
app.use((req, res) => {
  res.status(404).send("<h1>404 - Page Not Found</h1><a href='/'>Go Home</a>");
});

// 7. Start server
app.listen(PORT, () => {
  console.log(`QuietPods server is running -> http://localhost:${PORT}`);
});