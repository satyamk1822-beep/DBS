const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";

const app = require("../app");
const Product = require("../models/Product");
const User = require("../models/User");
const Order = require("../models/Order");
const Inquiry = require("../models/Inquiry");
const razorpay = require("../services/razorpay");
const products = require("../data/products");

let server;
let createdUser;
let createdOrder;

function queryWith(value) {
  return {
    select() { return this; },
    sort() { return this; },
    limit() { return this; },
    lean() { return Promise.resolve(value); }
  };
}

Product.find = (filter) => queryWith(products.filter((product) => {
  if (filter.brand && product.brand !== filter.brand) return false;
  if (filter.category && product.category !== filter.category) return false;
  if (filter.$or && !filter.$or.some((clause) => (
    Object.values(clause).some((regex) => regex.test(Object.values(product).join(" ")))
  ))) return false;
  if (filter.id && filter.id.$in && !filter.id.$in.includes(product.id)) return false;
  return true;
}));
Product.findOne = (filter) => queryWith(products.find((product) => product.id === filter.id) || null);
User.create = async (data) => {
  createdUser = { ...data, id: "test-user", _id: { toString: () => "test-user" } };
  return createdUser;
};
User.findOne = () => ({ select: async () => createdUser });
User.findById = () => ({ select: async () => createdUser });
Order.create = async (data) => {
  createdOrder = data;
  return data;
};
Inquiry.create = async (data) => ({ ...data, id: "test-inquiry" });

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

async function apiRequest(path, options) {
  return fetch(`http://127.0.0.1:${server.address().port}/api${path}`, options);
}

test("backend serves the storefront", async () => {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /DBS \| Power Your Everyday/);
});

test("product API supports listing, filters, and details", async () => {
  const response = await apiRequest("/products?brand=Exide&category=Solar");
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.count, 1);
  assert.equal(body.products[0].id, 12);

  const detailResponse = await apiRequest("/products/1");
  const detailBody = await detailResponse.json();
  assert.equal(detailBody.product.name, products[0].name);
});

test("registration returns a token without exposing the password hash", async () => {
  const response = await apiRequest("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test User",
      email: "test@example.com",
      phone: "9876543210",
      password: "password1"
    })
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.ok(body.token);
  assert.equal(body.user.passwordHash, undefined);

  const currentUserResponse = await apiRequest("/auth/me", {
    headers: { Authorization: `Bearer ${body.token}` }
  });
  assert.equal(currentUserResponse.status, 200);

  const loginResponse = await apiRequest("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "test@example.com", password: "password1" })
  });
  assert.equal(loginResponse.status, 200);
});

test("order total uses current catalog price instead of browser price", async () => {
  const response = await apiRequest("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: "Test User",
        phone: "9876543210",
        address: "1 Main Street",
        city: "Pune",
        state: "MH",
        pincode: "411001"
      },
      products: [{ id: 1, quantity: 2, price: 1 }]
    })
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.order.total, products[0].price * 2);
  assert.equal(createdOrder.products[0].price, products[0].price);
});

test("Razorpay orders use server prices and payment signatures are verified", async () => {
  process.env.RAZORPAY_KEY_ID = "test_key_id";
  process.env.RAZORPAY_KEY_SECRET = "test_key_secret";
  let gatewayPaymentStatus = "authorized";
  razorpay.fetchPayment = async (paymentId) => ({
    id: paymentId,
    order_id: "razorpay_order_1",
    amount: products[0].price * 200,
    currency: "INR",
    status: gatewayPaymentStatus
  });
  razorpay.createOrder = async (options) => {
    assert.equal(options.amount, products[0].price * 200);
    assert.equal(options.currency, "INR");
    return { id: "razorpay_order_1", amount: options.amount, currency: options.currency };
  };

  const response = await apiRequest("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: "Test User",
        phone: "9876543210",
        address: "1 Main Street",
        city: "Pune",
        state: "MH",
        pincode: "411001"
      },
      products: [{ id: 1, quantity: 2 }],
      paymentMethod: "Razorpay"
    })
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(createdOrder.paymentStatus, "Pending");
  assert.equal(body.order.razorpay.orderId, "razorpay_order_1");

  const orderBeforeVerification = createdOrder;
  Order.findOne = async () => ({
    ...orderBeforeVerification,
    save: async function save() {
      Object.assign(orderBeforeVerification, this);
    }
  });
  const paymentId = "razorpay_payment_1";
  const signature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`razorpay_order_1|${paymentId}`)
    .digest("hex");
  const authorizedResponse = await apiRequest(`/orders/${body.order.orderId}/verify-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "razorpay_order_1",
      razorpay_payment_id: paymentId,
      razorpay_signature: signature
    })
  });
  assert.equal(authorizedResponse.status, 409);

  const verifyResponse = await apiRequest(`/orders/${body.order.orderId}/verify-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "razorpay_order_1",
      razorpay_payment_id: paymentId,
      razorpay_signature: "0".repeat(64)
    })
  });
  assert.equal(verifyResponse.status, 400);

  gatewayPaymentStatus = "captured";
  const validResponse = await apiRequest(`/orders/${body.order.orderId}/verify-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "razorpay_order_1",
      razorpay_payment_id: paymentId,
      razorpay_signature: signature
    })
  });
  const verified = await validResponse.json();
  assert.equal(validResponse.status, 200);
  assert.equal(verified.order.paymentStatus, "Paid");
  assert.equal(verified.order.status, "Processing");

  process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret";
  createdOrder.paymentStatus = "Pending";
  createdOrder.status = "Pending";
  const webhook = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: paymentId,
          order_id: "razorpay_order_1",
          amount: products[0].price * 200,
          currency: "INR"
        }
      }
    }
  });
  const webhookSignature = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(webhook)
    .digest("hex");
  const webhookResponse = await apiRequest("/payments/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": webhookSignature
    },
    body: webhook
  });
  assert.equal(webhookResponse.status, 200);
  assert.equal(createdOrder.paymentStatus, "Paid");
});

test("admin order APIs require an allowlisted signed-in account", async () => {
  const originalAdminEmails = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "different@example.com";
  const token = jwt.sign({ sub: "test-user" }, process.env.JWT_SECRET);
  const denied = await apiRequest("/admin/orders", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(denied.status, 403);

  process.env.ADMIN_EMAILS = "test@example.com";
  Order.find = () => queryWith([createdOrder]);
  const allowed = await apiRequest("/admin/orders", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(allowed.status, 200);

  const updated = await apiRequest(`/admin/orders/${createdOrder.orderId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ status: "Shipped" })
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).order.status, "Shipped");

  const invalidStatus = await apiRequest(`/admin/orders/${createdOrder.orderId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ status: "Paid" })
  });
  assert.equal(invalidStatus.status, 400);

  if (originalAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
  else process.env.ADMIN_EMAILS = originalAdminEmails;
});

test("enquiries are validated and accepted", async () => {
  const response = await apiRequest("/inquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test User",
      phone: "9876543210",
      interest: "Solar",
      message: "Please contact me"
    })
  });
  assert.equal(response.status, 201);
});
