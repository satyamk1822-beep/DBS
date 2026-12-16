const mongoose = require("mongoose");

const inquirySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  interest: { type: String, required: true, enum: ["Battery", "Inverter", "Solar"] },
  message: { type: String, trim: true, maxlength: 2000, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Inquiry", inquirySchema);
