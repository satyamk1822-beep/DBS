const mongoose = require("mongoose");

// Use an explicit subdocument schema so the `type` field is treated as a property
// rather than Mongoose interpreting `{ type: String }` as an array of strings.
const orderProductSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  model: { type: String, required: true },
  brand: { type: String, default: "" },
  category: { type: String, default: "" },
  type: { type: String, default: "" },
  ah: { type: String, default: "" },
  warranty: { type: String, default: "" },
  containerType: { type: String, default: "" },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customer: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: "" },
    address: { type: String, required: true },
    village: { type: String, default: "" },
    district: { type: String, default: "" },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, default: "India" },
    pincode: { type: String, required: true }
  },
  products: [orderProductSchema],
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
