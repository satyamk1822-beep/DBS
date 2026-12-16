const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  brand: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ["Battery", "Inverter", "Solar"] },
  type: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 1 },
  tag: { type: String, required: true, trim: true },
  visual: { type: String, required: true, enum: ["battery", "inverter", "panel"] }
}, { timestamps: true });

productSchema.index({ brand: 1, category: 1 });

module.exports = mongoose.model("Product", productSchema);
