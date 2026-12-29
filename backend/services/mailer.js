const nodemailer = require("nodemailer");

function getMailConfig() {
  const host = process.env.SMTP_HOST || (process.env.EMAIL_USER && process.env.EMAIL_PASS ? "smtp.gmail.com" : "");
  const user = process.env.SMTP_USER || process.env.EMAIL_USER || "";
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS || "";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === "true"
    : port === 465;
  const from = process.env.SMTP_FROM || (user ? `DBS Power Solutions <${user}>` : "");

  return { host, port, secure, user, pass, from };
}

function isConfigured() {
  const config = getMailConfig();
  return Boolean(config.host && config.user && config.pass && config.from);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const config = getMailConfig();
  if (!config.host || !config.user || !config.pass || !config.from) {
    const error = new Error("Password reset email service is not configured yet.");
    error.statusCode = 503;
    throw error;
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass
    }
  });

  const safeName = escapeHtml(name || "Customer");
  const safeUrl = escapeHtml(resetUrl);

  await transporter.sendMail({
    from: config.from,
    to,
    subject: "Reset your DBS account password",
    text: [
      `Hello ${name || "Customer"},`,
      "",
      "We received a request to reset your DBS account password.",
      "Click the link below to set a new password (valid for 15 minutes):",
      resetUrl,
      "",
      "If you did not request this, you can safely ignore this email."
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #111827;">
        <h2 style="color: #1d4ed8;">DBS Password Reset</h2>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset your DBS account password. Click the button below to choose a new password. This link will expire in <strong>15 minutes</strong>.</p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
        </p>
        <p style="font-size: 13px; color: #4b5563;">If the button doesn't work, copy and paste this link into your browser:<br>${safeUrl}</p>
        <p style="font-size: 13px; color: #6b7280; margin-top: 24px;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `
  });
}

module.exports = {
  isConfigured,
  sendPasswordResetEmail
};
