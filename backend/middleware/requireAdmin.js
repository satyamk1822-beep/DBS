module.exports = (req, res, next) => {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!adminEmails.length) {
    return res.status(503).json({ success: false, message: "Admin access is not configured" });
  }
  if (!req.user || typeof req.user.email !== "string" || !adminEmails.includes(req.user.email.trim().toLowerCase())) {
    return res.status(403).json({ success: false, message: "Administrator access is required" });
  }
  next();
};
