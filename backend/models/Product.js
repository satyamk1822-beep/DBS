const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, min: 1 },
  name: { type: String, trim: true, default: "" },
  sku: { type: String, trim: true, unique: true, sparse: true },
  brand: { type: String, required: true, trim: true },
  model: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ["Battery", "Inverter", "Solar"] },
  type: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 1 },
  originalPrice: { type: Number, min: 1, default: 0 },
  discountPercentage: { type: Number, min: 0, max: 100, default: 0 },
  tag: { type: String, required: true, trim: true },
  visual: { type: String, required: true, enum: ["battery", "inverter", "panel"] },
  displayType: { type: String, trim: true, default: "" },
  ah: { type: String, trim: true, default: "" },
  voltage: { type: String, trim: true, default: "" },
  batteryTechnology: { type: String, trim: true, default: "" },
  batteryType: { type: String, trim: true, default: "" },
  warranty: { type: String, required: true, trim: true },
  containerType: { type: String, required: true, trim: true },
  stock: { type: Number, min: 0, default: null },
  description: { type: String, trim: true, default: "" },
  specifications: { type: String, trim: true, default: "" },
  categorySpecifications: { type: mongoose.Schema.Types.Mixed, default: {} },
  manufacturerName: { type: String, trim: true, default: "" },
  brandName: { type: String, trim: true, default: "" },
  countryOfOrigin: { type: String, trim: true, default: "" },
  manufacturerAddress: { type: String, trim: true, default: "" },
  manufacturerEmail: { type: String, trim: true, default: "" },
  manufacturerPhone: { type: String, trim: true, default: "" },
  website: { type: String, trim: true, default: "" },
  manufacturerGSTIN: { type: String, trim: true, default: "" },
  customerCareDetails: { type: String, trim: true, default: "" },
  warrantyProvider: { type: String, trim: true, default: "" },
  imageUrl: { type: String, trim: true, default: "" },
  datasheetUrl: { type: String, trim: true, default: "" }
}, { timestamps: true });

productSchema.index({ brand: 1, category: 1 });

module.exports = mongoose.model("Product", productSchema);
