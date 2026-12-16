const express = require("express");
const { getOrders, updateOrderStatus } = require("../controllers/adminController");
const authenticate = require("../middleware/authenticate");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();

router.use(authenticate, requireAdmin);
router.get("/orders", getOrders);
router.patch("/orders/:orderId", updateOrderStatus);

module.exports = router;
