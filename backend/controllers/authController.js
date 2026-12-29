const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const mailer = require("../services/mailer");

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashResetToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const getAppBaseUrl = (req) => {
  if (process.env.APP_URL) return process.env.APP_URL.trim().replace(/\/$/, "");
  const origin = req.get("origin");
  if (origin) return origin.trim().replace(/\/$/, "");
  const forwardedHost = req.get("x-forwarded-host");
  const host = (forwardedHost ? forwardedHost.split(",")[0] : req.get("host") || "").trim();
  const forwardedProto = req.get("x-forwarded-proto");
  const protocol = (forwardedProto ? forwardedProto.split(",")[0] : req.protocol || "https").trim();
  return `${protocol}://${host}`;
};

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

exports.forgotPassword = async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address" });
    }

    const emailConfigured = mailer.isConfigured();
    if (!emailConfigured && process.env.NODE_ENV === "production") {
      return res.status(503).json({
        success: false,
        message: "Password reset email service is not configured yet. Please contact support."
      });
    }

    const genericMessage = "If an account with that email exists, a password reset link has been sent.";
    const user = await User.findOne({ email }).select("+resetPasswordTokenHash +resetPasswordExpiresAt");
    if (!user) {
      return res.json({ success: true, message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordTokenHash = hashResetToken(rawToken);
    user.resetPasswordExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save();

    const resetUrl = `${getAppBaseUrl(req)}/reset-password.html?token=${rawToken}`;
    if (emailConfigured) {
      try {
        await mailer.sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
      } catch (mailError) {
        user.resetPasswordTokenHash = "";
        user.resetPasswordExpiresAt = null;
        await user.save();
        throw mailError;
      }
    } else {
      console.warn(`[DEV] SMTP not configured. Password reset link for ${user.email}: ${resetUrl}`);
    }

    res.json({ success: true, message: genericMessage });
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const body = req.body || {};
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ success: false, message: "Reset link is invalid or has expired. Please request a new one." });
    }
    if (password.length < 6 || password.length > 72) {
      return res.status(400).json({ success: false, message: "Password must be between 6 and 72 characters" });
    }

    const tokenHash = hashResetToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() }
    }).select("+resetPasswordTokenHash +resetPasswordExpiresAt +passwordHash");

    if (!user) {
      return res.status(400).json({ success: false, message: "Reset link is invalid or has expired. Please request a new one." });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = "";
    user.resetPasswordExpiresAt = null;
    user.passwordChangedAt = new Date();
    await user.save();

    res.json({ success: true, message: "Password updated successfully. You can now log in." });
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
