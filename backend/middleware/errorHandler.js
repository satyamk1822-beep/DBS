module.exports = (error, req, res, next) => {
  console.error(error);
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "A record with these details already exists" });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Request data is invalid" });
  }
  if (
    error.name === "MongoNetworkError" ||
    error.name === "MongoServerSelectionError" ||
    error.name === "MongooseServerSelectionError"
  ) {
    return res.status(503).json({
      success: false,
      message: "Database is temporarily unavailable. Please try again."
    });
  }
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Unable to complete the request"
  });
};
