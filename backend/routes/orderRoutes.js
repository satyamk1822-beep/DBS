const express = require("express");
const { createOrder, getOrders, verifyPayment } = require("../controllers/orderController");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.post("/", createOrder);
router.post("/:orderId/verify-payment", verifyPayment);
router.get("/", authenticate, getOrders);

module.exports = router;
