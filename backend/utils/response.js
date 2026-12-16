exports.success = (res, statusCode, message, data = {}) => {
  res.status(statusCode).json({ success: true, message, ...data });
};
