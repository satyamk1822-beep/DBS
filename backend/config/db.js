const mongoose = require("mongoose");

async function connectDatabase() {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI === "your_mongodb_connection_string") {
    throw new Error("Set a valid MONGODB_URI in backend/.env before starting the backend");
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("MongoDB connected");
}

module.exports = connectDatabase;
