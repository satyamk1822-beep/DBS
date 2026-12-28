const express = require("express");
const { adminStatus, currentUser, login, register } = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, currentUser);
router.get("/admin-status", authenticate, requireAdmin, adminStatus);

module.exports = router;
