const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    const error = new Error("Authentication service is not configured. Set JWT_SECRET (at least 32 characters).");
    error.statusCode = 503;
    throw error;
  }
  return secret;
};

const getPhoneCandidates = (identifier) => {
  if (identifier.includes("@")) return [];
  const digits = identifier.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return [];

  const candidates = new Set([digits]);
  if (digits.length === 10) {
    candidates.add(`91${digits}`);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    candidates.add(digits.slice(2));
  }
  return [...candidates];
};

const publicUser = (user) => ({
  id: user.id || user._id.toString(),
  name: user.name,
  email: user.email,
  phone: user.phone
});

const createToken = (user) => jwt.sign(
  { sub: user.id || user._id.toString() },
  getJwtSecret(),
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

    const tokenSecretCheck = getJwtSecret();
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, phone, passwordHash });
    const token = jwt.sign({ sub: user.id || user._id.toString() }, tokenSecretCheck, { expiresIn: "7d" });
    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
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
    const phoneCandidates = getPhoneCandidates(identifier);
    const query = phoneCandidates.length
      ? { $or: [{ email: normalizedEmail }, { phone: { $in: phoneCandidates } }] }
      : { email: normalizedEmail };

    const user = await User.findOne(query).select("+passwordHash");
    if (!user || typeof user.passwordHash !== "string" || !(await bcrypt.compare(password, user.passwordHash))) {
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
