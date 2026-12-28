const Order = require("../models/Order");
const razorpay = require("../services/razorpay");

exports.razorpayWebhook = async (req, res, next) => {
  const signature = req.get("x-razorpay-signature");
  if (!razorpay.verifyWebhookSignature(req.body, signature)) {
    return res.status(400).json({ success: false, message: "Webhook signature is invalid" });
  }

  let event;
  try {
    event = JSON.parse(req.body.toString("utf8"));
  } catch (error) {
    return res.status(400).json({ success: false, message: "Webhook payload is invalid JSON" });
  }

  const payment = event.payload && event.payload.payment && event.payload.payment.entity;
  if (!payment || !["payment.captured", "payment.failed"].includes(event.event)) {
    return res.json({ success: true, message: "Webhook event ignored" });
  }

  try {
    const order = await Order.findOne({
      razorpayOrderId: payment.order_id,
      paymentMethod: { $in: ["UPI", "Bank Account"] }
    });
    if (order) {
      const expectedAmount = Math.round(order.total * 100);
      if (payment.amount !== expectedAmount || payment.currency !== "INR") {
        return res.status(400).json({ success: false, message: "Webhook payment does not match the order" });
      }
      if (order.paymentStatus !== "Paid") {
        if (event.event === "payment.captured") {
          order.paymentStatus = "Paid";
          order.razorpayPaymentId = payment.id;
          order.status = "Processing";
        } else {
          order.paymentStatus = "Failed";
        }
        await order.save();
      }
    }
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
