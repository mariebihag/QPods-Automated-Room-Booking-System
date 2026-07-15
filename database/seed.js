/**
 * database/seed.js
 * -----------------------------------------------
 * Run this once to populate MongoDB with sample
 * pod data so the site has content to display.
 *
 * Usage:  npm run seed
 * -----------------------------------------------
 */

require("dotenv").config();
const mongoose = require("mongoose");
const { Pod } = require("../models/databaseModel");

const pods = [
  {
    name: "Solo Focus Pod",
    category: "Solo",
    capacity: 1,
    pricePerHour: 100,
    description:
      "A private sanctuary engineered for deep work, focused calls, or uninterrupted concentration. Perfect for students reviewing or finishing projects.",
    image:
      "https://i.pinimg.com/736x/a8/ee/b9/a8eeb951fc6a7a48c14359690911318c.jpg",
    features: ["High-speed WiFi", "Sound-isolated", "USB-C Charging", "Ergonomic Chair"],
    status: "Available",
    badge: "Most Popular",
  },
  {
    name: "Duo Collaboration Pod",
    category: "Duo",
    capacity: 2,
    pricePerHour: 150,
    description:
      "Side-by-side workspace designed for pair programming, partner reviews, or joint study sessions.",
    image:
      "https://i.pinimg.com/736x/c1/1d/ea/c11dea38f6bef78245bc0a76e65cf980.jpg",
    features: ["Dual Monitors", "Whiteboard Wall", "Private Entrance", "Soundproofed"],
    status: "Available",
    badge: "",
  },
  {
    name: "Group Meeting Pod",
    category: "Group",
    capacity: 6,
    pricePerHour: 250,
    description:
      "Fully equipped meeting room for teams of up to 6. Includes display and video conferencing for group reporting.",
    image:
      "https://i.pinimg.com/736x/65/30/78/6530782ddb71ad7f35411426da2829c2.jpg",
    features: ["65\" Display", "Video Conferencing", "Whiteboard Wall", "Coffee Station"],
    status: "Available",
    badge: "Best Value",
  },
  {
    name: "Executive Pod",
    category: "Executive",
    capacity: 4,
    pricePerHour: 300,
    description:
      "A premium, quiet suite with a skyline view — ideal for thesis panels, consultations, or client-facing calls.",
    image:
      "https://i.pinimg.com/736x/a6/2e/36/a62e36f2a5c499acef130d6db5b1ab5e.jpg",
    features: ["City View", "Premium Furnishing", "Climate Control", "Private Entrance"],
    status: "Occupied",
    badge: "Premium",
  },
  {
    name: "Creative Lounge Pod",
    category: "Lounge",
    capacity: 3,
    pricePerHour: 180,
    description:
      "A relaxed, comfortable lounge setup for brainstorming sessions, informal meetups, or casual study groups.",
    image:
      "https://i.pinimg.com/1200x/53/5f/cf/535fcfd9c2287e838cb6a6c65a67b237.jpg",
    features: ["Lounge Seating", "Ambient Lighting", "Bluetooth Speaker", "Free WiFi"],
    status: "Available",
    badge: "",
  },
  {
    name: "Podcast & Recording Pod",
    category: "Recording",
    capacity: 2,
    pricePerHour: 220,
    description:
      "Acoustically treated pod with recording equipment for podcasts, voice-overs, or presentation practice.",
    image:
      "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=800&q=80",
    features: ["Studio Microphone", "Acoustic Foam Walls", "Audio Interface", "Soundproofed"],
    status: "Available",
    badge: "New",
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    await Pod.deleteMany({});
    await Pod.insertMany(pods);

    console.log(`Seeded ${pods.length} pods successfully!`);
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exit(1);
  }
}

seed();
