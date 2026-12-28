const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const {
  getOrders,
  updateOrderStatus,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getInstallations,
  updateInstallationStatus
} = require("../controllers/adminController");
const authenticate = require("../middleware/authenticate");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
const uploadDirectory = path.join(__dirname, "..", "..", "frontend", "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const isPhoto = file.fieldname === "photo";
    const isDatasheet = file.fieldname === "datasheet";
    const allowedImageTypes = [
      "image/jpeg", "image/png", "image/webp", "image/gif",
      "image/heic", "image/heif", "image/avif"
    ];
    const allowedImageExtensions = [
      ".jpg", ".jpeg", ".jfif", ".png", ".webp", ".gif",
      ".heic", ".heif", ".avif"
    ];
    const isGenericBinary = file.mimetype === "application/octet-stream";
    const isAllowedPhoto = isPhoto
      && allowedImageExtensions.includes(extension)
      && (allowedImageTypes.includes(file.mimetype) || isGenericBinary);
    const isAllowedDatasheet = isDatasheet
      && extension === ".pdf"
      && (file.mimetype === "application/pdf" || isGenericBinary);

    if (!isAllowedPhoto && !isAllowedDatasheet) {
      return callback(new Error("Photo or datasheet file type is not supported"));
    }
    callback(null, true);
  }
});

router.use(authenticate, requireAdmin);
router.get("/orders", getOrders);
router.patch("/orders/:orderId", updateOrderStatus);
router.get("/products", getProducts);
router.post("/products", upload.fields([{ name: "photo", maxCount: 1 }, { name: "datasheet", maxCount: 1 }]), createProduct);
router.patch("/products/:id", upload.fields([{ name: "photo", maxCount: 1 }, { name: "datasheet", maxCount: 1 }]), updateProduct);
router.delete("/products/:id", deleteProduct);
router.get("/installations", getInstallations);
router.patch("/installations/:id", updateInstallationStatus);

module.exports = router;
