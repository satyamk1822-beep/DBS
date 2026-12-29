const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");
  if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
    return res.status(401).json({ success: false, message: "Please sign in to continue" });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(503).json({
      success: false,
      message: "Authentication service is not configured. Set JWT_SECRET (at least 32 characters)."
    });
  }

  try {
    const payload = jwt.verify(token, secret);
    const user = await User.findById(payload.sub).select("name email phone");
    if (!user) {
      return res.status(401).json({ success: false, message: "Your session is no longer valid" });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError" || error.name === "CastError") {
      return res.status(401).json({ success: false, message: "Your session is invalid or has expired" });
    }
    next(error);
  }
};
