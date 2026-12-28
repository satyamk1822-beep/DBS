const path = require("path");
const cors = require("cors");
const express = require("express");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const { razorpayWebhook } = require("./controllers/paymentController");
const inquiryRoutes = require("./routes/inquiryRoutes");
const installationRoutes = require("./routes/installationRoutes");
const orderRoutes = require("./routes/orderRoutes");
const productRoutes = require("./routes/productRoutes");
const errorHandler = require("./middleware/errorHandler");
const rateLimit = require("./middleware/rateLimit");
const connectDatabase = require("./config/db");

const app = express();
const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [
      "http://localhost:5501",
      "http://127.0.0.1:5501",
      "http://localhost:5000",
      "http://127.0.0.1:5000"
    ];

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error("Origin is not allowed");
    error.statusCode = 403;
    callback(error);
  }
}));
app.get("/api/health", async (req, res) => {
  let databaseConnected = false;
  try {
    await connectDatabase();
    databaseConnected = connectDatabase.isDatabaseConnected();
  } catch (error) {
    console.error("Health check database error:", error.message);
  }
  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    database: databaseConnected ? "connected" : "disconnected"
  });
});

app.use("/api", async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error("Database connection error:", error.message);
    res.status(503).json({
      success: false,
      message: "Database is temporarily unavailable. Please try again."
    });
  }
});

app.post("/api/payments/razorpay/webhook", express.raw({ type: "application/json" }), razorpayWebhook);
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", rateLimit({ limit: 30, windowMs: 15 * 60 * 1000 }), authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/inquiries", rateLimit({ limit: 10, windowMs: 15 * 60 * 1000 }), inquiryRoutes);
app.use("/api/installations", rateLimit({ limit: 10, windowMs: 15 * 60 * 1000 }), installationRoutes);
app.use("/api/orders", rateLimit({ limit: 60, windowMs: 15 * 60 * 1000 }), orderRoutes);
app.use("/api/products", productRoutes);

app.use(express.static(path.join(__dirname, "..", "frontend")));
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});
app.use(errorHandler);

module.exports = app;
