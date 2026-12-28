const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customer: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: "" },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true }
  },
  products: [{
    id: Number,
    model: String,
    brand: String,
    category: String,
    type: String,
    ah: Number,
    warranty: String,
    containerType: String,
    price: Number,
    quantity: Number
  }],
  total: { type: Number, required: true },
  paymentMethod: { type: String, required: true, default: "Cash on Delivery" },
  status: {
    type: String,
    enum: ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"],
    default: "Pending"
  },
  paymentStatus: {
    type: String,
    enum: ["Unpaid", "Pending", "Paid", "Failed"],
    default: "Unpaid"
  },
  razorpayOrderId: { type: String, default: "" },
  razorpayPaymentId: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
