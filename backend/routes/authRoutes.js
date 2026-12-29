const express = require("express");
const { adminStatus, currentUser, login, register } = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const rateLimit = require("../middleware/rateLimit");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
const authAttemptLimit = rateLimit({ limit: 30, windowMs: 15 * 60 * 1000 });

router.post("/register", authAttemptLimit, register);
router.post("/login", authAttemptLimit, login);
router.get("/me", authenticate, currentUser);
router.get("/admin-status", authenticate, requireAdmin, adminStatus);

module.exports = router;
