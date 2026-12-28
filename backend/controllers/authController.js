const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const publicUser = (user) => ({
  id: user.id || user._id.toString(),
  name: user.name,
  email: user.email,
  phone: user.phone
});

const createToken = (user) => jwt.sign(
  { sub: user.id || user._id.toString() },
  process.env.JWT_SECRET,
  { expiresIn: "7d" }
);

exports.register = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.replace(/\D/g, "") : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || phone.length < 10 || phone.length > 15 || password.length < 6 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name, email, phone number, and password (at least 6 characters)"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, phone, passwordHash });
    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token: createToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with that email or phone already exists" });
    }
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const body = req.body || {};
    const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: "Email/phone and password are required" });
    }

    const normalizedEmail = identifier.toLowerCase();
    const normalizedPhone = identifier.replace(/\D/g, "");
    const user = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: normalizedPhone }]
    }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: "Invalid email/phone or password" });
    }

    res.json({ success: true, token: createToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.currentUser = (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
};

exports.adminStatus = (req, res) => {
  res.json({ success: true, isAdmin: true });
};
