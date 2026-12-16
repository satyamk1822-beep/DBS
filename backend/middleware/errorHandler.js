module.exports = (error, req, res, next) => {
  console.error(error);
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "A record with these details already exists" });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Request data is invalid" });
  }
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Unable to complete the request"
  });
};
