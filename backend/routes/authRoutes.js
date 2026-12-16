const express = require("express");
const { currentUser, login, register } = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, currentUser);

module.exports = router;
