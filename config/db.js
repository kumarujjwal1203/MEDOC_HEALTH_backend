const mongoose = require("mongoose");
require("dotenv").config();
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  try {
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("[DB] Connected to MongoDB at", mongoUri);
  } catch (error) {
    console.error("[DB] MongoDB connection error:", error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
