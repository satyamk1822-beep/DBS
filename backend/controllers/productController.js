const Product = require("../models/Product");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const allowedBrands = [
  "Livfast",
  "Exide",
  "Livguard",
  "Estman",
  "UTL",
  "Luminous",
  "Okaya",
  "Amaron",
  "Sunshine"
];
const normalizeSearchQuery = (value) => {
  const query = String(value || "").trim();
  const ahQuery = query.match(/^(\d+(?:\.\d+)?)\s*ah$/i);
  return ahQuery ? ahQuery[1] : query;
};

exports.getProducts = async (req, res, next) => {
  try {
    const { brand, category, q } = req.query;
    if (brand && !allowedBrands.includes(brand)) {
      return res.status(400).json({ success: false, message: "Invalid brand filter" });
    }
    if (category && !["Battery", "Inverter", "Solar"].includes(category)) {
      return res.status(400).json({ success: false, message: "Invalid category filter" });
    }

    const filter = {};
    if (brand) filter.brand = brand;
    if (category) filter.category = category;
    if (q) {
      const search = new RegExp(escapeRegex(normalizeSearchQuery(q)), "i");
      filter.$or = [
        "brand", "model", "category", "type", "tag", "ah", "warranty", "containerType"
      ].map((field) => ({ [field]: search }));
    }

    const products = await Product.find(filter).select("-_id -__v").sort({ id: 1 }).lean();
    res.json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

exports.getProductById = async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: "Invalid product ID" });
  }

  try {
    const product = await Product.findOne({ id }).select("-_id -__v").lean();
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};
