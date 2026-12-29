const express = require("express");
const {
  adminStatus,
  currentUser,
  forgotPassword,
  login,
  register,
  resetPassword
} = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const rateLimit = require("../middleware/rateLimit");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
const authAttemptLimit = rateLimit({ limit: 30, windowMs: 15 * 60 * 1000 });
const resetAttemptLimit = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000 });

router.post("/register", authAttemptLimit, register);
router.post("/login", authAttemptLimit, login);
router.post("/forgot-password", resetAttemptLimit, forgotPassword);
router.post("/reset-password", resetAttemptLimit, resetPassword);
router.get("/me", authenticate, currentUser);
router.get("/admin-status", authenticate, requireAdmin, adminStatus);

module.exports = router;
