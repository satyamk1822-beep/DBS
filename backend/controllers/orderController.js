const Order = require("../models/Order");
const Product = require("../models/Product");
const razorpay = require("../services/razorpay");

const DELIVERY_CHARGE = 200;

exports.createOrder = async (req, res, next) => {
  try {
    const { customer, products, paymentMethod } = req.body || {};
    const selectedPaymentMethod = paymentMethod || "Cash on Delivery";
    const requiredCustomerFields = ["name", "phone", "address", "city", "state", "pincode"];
    if (!customer || requiredCustomerFields.some((field) => (
      typeof customer[field] !== "string" || !customer[field].trim()
    ))) {
      return res.status(400).json({ success: false, message: "Please provide complete customer details" });
    }
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }
    if (products.length > 50 || products.some((product) => (
      !product || typeof product !== "object" || !Number.isInteger(product.id) || product.id < 1
      || !Number.isInteger(product.quantity) || product.quantity < 1 || product.quantity > 99
    ))) {
      return res.status(400).json({ success: false, message: "Invalid product details" });
    }
    if (!["Cash on Delivery", "UPI", "Bank Account"].includes(selectedPaymentMethod)) {
      return res.status(400).json({ success: false, message: "Unsupported payment method" });
    }

    if (customer.email && (
      typeof customer.email !== "string"
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
    )) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address" });
    }

    const productIds = [...new Set(products.map((product) => product.id))];
    const catalogProducts = await Product.find({ id: { $in: productIds } }).lean();
    const productsById = new Map(catalogProducts.map((product) => [product.id, product]));
    if (productsById.size !== productIds.length) {
      return res.status(400).json({ success: false, message: "One or more products are no longer available" });
    }
    const unavailable = products.find(({ id, quantity }) => {
      const product = productsById.get(id);
      return Number.isInteger(product.stock) && quantity > product.stock;
    });
    if (unavailable) {
      return res.status(409).json({ success: false, message: "One or more products have insufficient stock" });
    }

    const orderProducts = products.map(({ id, quantity }) => {
      const product = productsById.get(id);
      return {
        id: product.id,
        model: product.model,
        brand: product.brand,
        category: product.category,
        type: product.type,
        ah: product.ah,
        warranty: product.warranty,
        containerType: product.containerType,
        price: product.price,
        quantity
      };
    });
    const subtotal = orderProducts.reduce((sum, product) => sum + product.price * product.quantity, 0);
    const deliveryCharge = DELIVERY_CHARGE;
    const total = subtotal + deliveryCharge;

    const orderId = `DBS${Date.now()}${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    let gatewayOrder;
    if (["UPI", "Bank Account"].includes(selectedPaymentMethod)) {
      try {
        gatewayOrder = await razorpay.createOrder({
          amount: Math.round(total * 100),
          currency: "INR",
          receipt: orderId
        });
      } catch (error) {
        return next(error);
      }
    }

    const order = await Order.create({
      orderId,
      customer: {
        ...Object.fromEntries(requiredCustomerFields.map((field) => [field, customer[field].trim()])),
        email: typeof customer.email === "string" ? customer.email.trim().toLowerCase() : ""
      },
      products: orderProducts,
      total,
      paymentMethod: selectedPaymentMethod,
      paymentStatus: gatewayOrder ? "Pending" : "Unpaid",
      razorpayOrderId: gatewayOrder ? gatewayOrder.id : "",
      status: "Pending"
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order: {
        orderId: order.orderId,
        total: order.total,
        status: order.status,
        paymentStatus: order.paymentStatus,
        ...(gatewayOrder && {
          razorpay: {
            keyId: process.env.RAZORPAY_KEY_ID,
            orderId: gatewayOrder.id,
            amount: gatewayOrder.amount,
            currency: gatewayOrder.currency
          }
        })
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if ([razorpay_order_id, razorpay_payment_id, razorpay_signature]
      .some((value) => typeof value !== "string" || !value.trim())) {
      return res.status(400).json({ success: false, message: "Payment verification details are required" });
    }

    const order = await Order.findOne({
      orderId: req.params.orderId,
      razorpayOrderId: razorpay_order_id,
      paymentMethod: { $in: ["UPI", "Bank Account"] }
    });
    if (!order) {
      return res.status(404).json({ success: false, message: "Payment order not found" });
    }
    if (!razorpay.verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return res.status(400).json({ success: false, message: "Payment signature is invalid" });
    }
    const payment = await razorpay.fetchPayment(razorpay_payment_id);
    if (payment.id !== razorpay_payment_id
      || payment.order_id !== razorpay_order_id
      || payment.amount !== Math.round(order.total * 100)
      || payment.currency !== "INR") {
      return res.status(400).json({ success: false, message: "Payment details do not match this order" });
    }
    if (payment.status !== "captured") {
      return res.status(409).json({ success: false, message: "Payment has not been captured yet" });
    }
    if (order.paymentStatus !== "Paid") {
      order.paymentStatus = "Paid";
      order.razorpayPaymentId = razorpay_payment_id;
      order.status = "Processing";
      await order.save();
    }
    res.json({
      success: true,
      message: "Payment verified successfully",
      order: { orderId: order.orderId, total: order.total, status: order.status, paymentStatus: order.paymentStatus }
    });
  } catch (error) {
    next(error);
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ "customer.email": req.user.email }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};
