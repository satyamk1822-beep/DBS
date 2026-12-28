const Order = require("../models/Order");
const Product = require("../models/Product");
const Installation = require("../models/Installation");
const fs = require("fs");
const path = require("path");

const allowedStatuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
const allowedCategories = ["Battery", "Inverter", "Solar"];
const allowedVisuals = ["battery", "inverter", "panel"];
const allowedInstallationStatuses = ["Pending", "Scheduled", "Completed", "Cancelled"];

function parseCategorySpecifications(value) {
  if (!value) return {};
  if (typeof value === "object" && !Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    return parsed;
  } catch {
    const error = new Error("Category specifications are invalid");
    error.status = 400;
    throw error;
  }
}

function productInput(body, id) {
  body = body || {};
  const originalPrice = Number(body.originalPrice);
  const discountPercentage = Number(body.discountPercentage);
  const rawStock = body.stock;
  const stock = rawStock === "" || rawStock == null ? null : Number(rawStock);
  const categorySpecifications = parseCategorySpecifications(body.categorySpecifications);
  const price = Math.round(originalPrice * (1 - discountPercentage / 100));
  const category = String(body.category || "").trim();
  const capacityAh = categorySpecifications.capacityAh;
  const voltageV = categorySpecifications.voltageV || categorySpecifications.outputVoltageV;
  const batteryType = categorySpecifications.batteryType
    || categorySpecifications.inverterType
    || categorySpecifications.panelType;
  const warranty = category === "Battery" && categorySpecifications.totalWarrantyMonths
    ? `${categorySpecifications.totalWarrantyMonths} Months`
    : category === "Solar" && categorySpecifications.productWarrantyYears
      ? `${categorySpecifications.productWarrantyYears} Years`
      : String(body.warranty || "").trim();
  const input = {
    id: Number(id),
    name: String(body.name || "").trim(),
    sku: String(body.sku || "").trim() || undefined,
    brand: String(body.brand || "").trim(),
    model: String(body.model || "").trim(),
    category,
    type: String(body.type || "").trim(),
    price,
    originalPrice,
    discountPercentage,
    tag: String(body.tag || "").trim(),
    visual: String(body.visual || "").trim(),
    displayType: String(body.displayType || "").trim(),
    ah: capacityAh == null ? String(body.ah || "").trim() : `${capacityAh}Ah`,
    voltage: voltageV == null ? String(body.voltage || "").trim() : `${voltageV}V`,
    batteryTechnology: String(categorySpecifications.technology
      || categorySpecifications.panelType
      || body.batteryTechnology
      || "").trim(),
    batteryType: String(batteryType || body.batteryType || "").trim(),
    warranty,
    containerType: String(batteryType || body.containerType || body.type || "").trim(),
    stock,
    description: String(body.description || "").trim(),
    specifications: String(body.specifications || "").trim(),
    categorySpecifications,
    manufacturerName: String(body.manufacturerName || "").trim(),
    brandName: String(body.brandName || "").trim(),
    countryOfOrigin: String(body.countryOfOrigin || "").trim(),
    manufacturerAddress: String(body.manufacturerAddress || "").trim(),
    manufacturerEmail: String(body.manufacturerEmail || "").trim(),
    manufacturerPhone: String(body.manufacturerPhone || "").trim(),
    website: String(body.website || "").trim(),
    manufacturerGSTIN: String(body.manufacturerGSTIN || "").trim(),
    customerCareDetails: String(body.customerCareDetails || "").trim(),
    warrantyProvider: String(body.warrantyProvider || "").trim()
  };

  if (!Number.isInteger(input.id) || input.id < 1
    || !input.brand || !input.model || !input.type || !input.tag
    || !allowedCategories.includes(input.category)
    || !allowedVisuals.includes(input.visual)
    || !Number.isFinite(input.price) || input.price < 1
    || !Number.isFinite(input.originalPrice) || input.originalPrice < 1
    || !Number.isFinite(input.discountPercentage)
    || input.discountPercentage < 0 || input.discountPercentage >= 100
    || (input.stock !== null && (!Number.isInteger(input.stock) || input.stock < 0))
    || !input.warranty || !input.containerType) {
    const error = new Error("Please enter valid product details");
    error.status = 400;
    throw error;
  }
  return input;
}

function removeUploadedFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith("/uploads/")) return;
  const uploadPath = path.join(__dirname, "..", "..", "frontend", "uploads", path.basename(fileUrl));
  fs.unlink(uploadPath, (error) => {
    if (error && error.code !== "ENOENT") console.error("Unable to remove uploaded image:", error.message);
  });
}

exports.getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

exports.getInstallations = async (req, res, next) => {
  try {
    const requests = await Installation.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, requests });
  } catch (error) {
    next(error);
  }
};

exports.updateInstallationStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!allowedInstallationStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid installation status" });
    }
    const request = await Installation.findOne({ _id: req.params.id });
    if (!request) {
      return res.status(404).json({ success: false, message: "Installation request not found" });
    }
    request.status = status;
    await request.save();
    res.json({ success: true, request: { id: request.id, status: request.status } });
  } catch (error) {
    next(error);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
    }

    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    order.status = status;
    await order.save();
    res.json({ success: true, order: { orderId: order.orderId, status: order.status } });
  } catch (error) {
    next(error);
  }
};

exports.getProducts = async (req, res, next) => {
  try {
    const products = await Product.find().select("-_id -__v").sort({ id: 1 }).lean();
    res.json({ success: true, products });
  } catch (error) {
    next(error);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const input = productInput(req.body, Date.now());
    const duplicate = await Product.findOne({ id: input.id }).lean();
    if (duplicate) {
      return res.status(409).json({ success: false, message: "A product with this ID already exists" });
    }
    const photo = req.files?.photo?.[0] || req.file;
    const datasheet = req.files?.datasheet?.[0];
    if (photo) input.imageUrl = `/uploads/${photo.filename}`;
    if (datasheet) input.datasheetUrl = `/uploads/${datasheet.filename}`;
    const product = await Product.create(input);
    res.status(201).json({ success: true, product });
  } catch (error) {
    const photo = req.files?.photo?.[0] || req.file;
    const datasheet = req.files?.datasheet?.[0];
    if (photo) removeUploadedFile(`/uploads/${photo.filename}`);
    if (datasheet) removeUploadedFile(`/uploads/${datasheet.filename}`);
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({ id: Number(req.params.id) });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    const input = productInput(req.body, req.params.id);
    Object.assign(product, input);
    const photo = req.files?.photo?.[0] || req.file;
    const datasheet = req.files?.datasheet?.[0];
    if (photo) {
      const oldImageUrl = product.imageUrl;
      product.imageUrl = `/uploads/${photo.filename}`;
      await product.save();
      removeUploadedFile(oldImageUrl);
    } else {
      await product.save();
    }
    if (datasheet) {
      const oldDatasheetUrl = product.datasheetUrl;
      product.datasheetUrl = `/uploads/${datasheet.filename}`;
      await product.save();
      removeUploadedFile(oldDatasheetUrl);
    }
    res.json({ success: true, product });
  } catch (error) {
    const photo = req.files?.photo?.[0] || req.file;
    const datasheet = req.files?.datasheet?.[0];
    if (photo) removeUploadedFile(`/uploads/${photo.filename}`);
    if (datasheet) removeUploadedFile(`/uploads/${datasheet.filename}`);
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({ id: Number(req.params.id) });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    const imageUrl = product.imageUrl;
    const datasheetUrl = product.datasheetUrl;
    await product.deleteOne();
    removeUploadedFile(imageUrl);
    removeUploadedFile(datasheetUrl);
    res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    next(error);
  }
};
