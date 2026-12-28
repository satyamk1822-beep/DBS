const mongoose = require("mongoose");

const installationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  product: { type: String, required: true, trim: true, maxlength: 100 },
  serviceType: {
    type: String,
    required: true,
    enum: ["Installation", "Replacement", "Inspection", "Solar Site Visit"]
  },
  address: { type: String, required: true, trim: true, maxlength: 500 },
  pincode: { type: String, required: true, trim: true, maxlength: 10 },
  preferredDate: { type: Date, required: true },
  message: { type: String, trim: true, maxlength: 2000, default: "" },
  status: {
    type: String,
    enum: ["Pending", "Scheduled", "Completed", "Cancelled"],
    default: "Pending"
  }
}, { timestamps: true });

installationSchema.index({ status: 1, preferredDate: 1 });

module.exports = mongoose.model("Installation", installationSchema);
