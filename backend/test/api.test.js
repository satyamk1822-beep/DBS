const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";

const dbModulePath = require.resolve("../config/db");
let connectCalls = 0;
let databaseConnected = true;
let connectBehavior = async () => {};
const mockConnectDatabase = async () => {
  connectCalls += 1;
  return connectBehavior();
};
mockConnectDatabase.isDatabaseConnected = () => databaseConnected;
require.cache[dbModulePath] = {
  id: dbModulePath,
  filename: dbModulePath,
  loaded: true,
  exports: mockConnectDatabase
};

const app = require("../app");
const Product = require("../models/Product");
const User = require("../models/User");
const Order = require("../models/Order");
const Inquiry = require("../models/Inquiry");
const Installation = require("../models/Installation");
const razorpay = require("../services/razorpay");
const products = require("../data/products");

let server;
let createdUser;
let createdOrder;
let createdInstallation;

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
Installation.create = async (data) => {
  createdInstallation = { ...data, id: "test-installation", _id: { toString: () => "test-installation" } };
  return createdInstallation;
};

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

  const specificationSearch = await apiRequest("/products?q=150ah");
  const specificationBody = await specificationSearch.json();
  assert.equal(specificationSearch.status, 200);
  assert.ok(specificationBody.products.some((product) => product.ah === 150));

  const detailResponse = await apiRequest("/products/1");
  const detailBody = await detailResponse.json();
  assert.equal(detailBody.product.model, products[0].model);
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
        village: "Baroya",
        district: "Ballia",
        city: "Ballia",
        state: "Uttar Pradesh",
        country: "India",
        pincode: "277201"
      },
      products: [{ id: 1, quantity: 2, price: 1 }]
    })
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.order.total, products[0].price * 2 + 200);
  assert.equal(createdOrder.products[0].price, products[0].price);
});

test("order rejects quantities above tracked stock", async () => {
  products[0].stock = 1;
  const response = await apiRequest("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: "Test User",
        phone: "9876543210",
        address: "1 Main Street",
        village: "Baroya",
        district: "Ballia",
        city: "Ballia",
        state: "Uttar Pradesh",
        country: "India",
        pincode: "277201"
      },
      products: [{ id: 1, quantity: 2 }]
    })
  });
  delete products[0].stock;
  assert.equal(response.status, 409);
});

test("UPI orders use server prices and payment signatures are verified", async () => {
  process.env.RAZORPAY_KEY_ID = "test_key_id";
  process.env.RAZORPAY_KEY_SECRET = "test_key_secret";
  let gatewayPaymentStatus = "authorized";
  razorpay.fetchPayment = async (paymentId) => ({
    id: paymentId,
    order_id: "razorpay_order_1",
    amount: (products[0].price * 2 + 200) * 100,
    currency: "INR",
    status: gatewayPaymentStatus
  });
  razorpay.createOrder = async (options) => {
    assert.equal(options.amount, (products[0].price * 2 + 200) * 100);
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
        village: "Baroya",
        district: "Ballia",
        city: "Ballia",
        state: "Uttar Pradesh",
        country: "India",
        pincode: "277201"
      },
      products: [{ id: 1, quantity: 2 }],
      paymentMethod: "UPI"
    })
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(createdOrder.paymentMethod, "UPI");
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
          amount: (products[0].price * 2 + 200) * 100,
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

test("Bank Account orders use the secure gateway and are saved with the selected method", async () => {
  process.env.RAZORPAY_KEY_ID = "test_key_id";
  process.env.RAZORPAY_KEY_SECRET = "test_key_secret";
  razorpay.createOrder = async (options) => ({
    id: "razorpay_bank_order",
    amount: options.amount,
    currency: options.currency
  });

  const response = await apiRequest("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: "Bank User",
        phone: "9876543210",
        address: "1 Main Street",
        village: "Baroya",
        district: "Ballia",
        city: "Ballia",
        state: "Uttar Pradesh",
        country: "India",
        pincode: "277201"
      },
      products: [{ id: 1, quantity: 1 }],
      paymentMethod: "Bank Account"
    })
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(createdOrder.paymentMethod, "Bank Account");
  assert.equal(createdOrder.paymentStatus, "Pending");
  assert.equal(body.order.razorpay.orderId, "razorpay_bank_order");
});

test("admin order APIs require an allowlisted signed-in account", async () => {
  const originalAdminEmails = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "different@example.com";
  const token = jwt.sign({ sub: "test-user" }, process.env.JWT_SECRET);
  const denied = await apiRequest("/admin/orders", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(denied.status, 403);
  const deniedStatus = await apiRequest("/auth/admin-status", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(deniedStatus.status, 403);

  process.env.ADMIN_EMAILS = "test@example.com";
  Order.find = () => queryWith([createdOrder]);
  const allowed = await apiRequest("/admin/orders", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(allowed.status, 200);
  const allowedStatus = await apiRequest("/auth/admin-status", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(allowedStatus.status, 200);
  assert.equal((await allowedStatus.json()).isAdmin, true);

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

test("admin product API accepts a photo upload", async () => {
  const originalAdminEmails = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "test@example.com";
  const token = jwt.sign({ sub: "test-user" }, process.env.JWT_SECRET);
  let createdProduct;
  Product.findOne = () => queryWith(null);
  Product.create = async (data) => {
    createdProduct = data;
    return data;
  };

  const form = new FormData();
  form.append("name", "Test Battery");
  form.append("brand", "Test Brand");
  form.append("model", "Test Battery");
  form.append("sku", "DBS-BAT-150");
  form.append("category", "Battery");
  form.append("type", "Tall Tubular");
  form.append("originalPrice", "20000");
  form.append("discountPercentage", "25");
  form.append("tag", "New");
  form.append("visual", "battery");
  form.append("ah", "150Ah");
  form.append("voltage", "12V");
  form.append("batteryTechnology", "Tall Tubular");
  form.append("batteryType", "Inverter Battery");
  form.append("warranty", "36 Months");
  form.append("stock", "12");
  form.append("description", "Reliable battery for everyday power backup.");
  form.append("specifications", "Capacity: 150Ah\nWarranty: 36 Months");
  form.append("manufacturerName", "Test Energy Technologies");
  form.append("brandName", "Test Brand");
  form.append("countryOfOrigin", "India");
  form.append("manufacturerAddress", "1 Test Industrial Area");
  form.append("manufacturerEmail", "manufacturer@example.com");
  form.append("manufacturerPhone", "+91 99999 99999");
  form.append("website", "https://example.com");
  form.append("manufacturerGSTIN", "27ABCDE1234F1Z5");
  form.append("customerCareDetails", "1800 000 000");
  form.append("warrantyProvider", "Test Warranty Services");
  form.append("categorySpecifications", JSON.stringify({
    batteryType: "Tall Tubular",
    capacityAh: 150,
    voltageV: 12,
    technology: "Lead Acid",
    dimensions: { length: 500, width: 190, height: 410 },
    weightKg: 48,
    chargingTimeHours: 10,
    freeWarrantyMonths: 24,
    proRataWarrantyMonths: 12,
    totalWarrantyMonths: 36,
    terminalType: "Top Terminal",
    maintenanceType: "Low Maintenance"
  }));
  form.append("photo", new Blob([Buffer.from("test-image")], { type: "image/heic" }), "battery.heic");
  form.append("datasheet", new Blob([Buffer.from("%PDF-1.4 test")], { type: "application/octet-stream" }), "datasheet.pdf");

  const response = await apiRequest("/admin/products", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.product.imageUrl, createdProduct.imageUrl);
  assert.equal(createdProduct.model, "Test Battery");
  assert.equal(createdProduct.name, "Test Battery");
  assert.equal(createdProduct.sku, "DBS-BAT-150");
  assert.equal(createdProduct.ah, "150Ah");
  assert.equal(createdProduct.voltage, "12V");
  assert.equal(createdProduct.batteryTechnology, "Lead Acid");
  assert.equal(createdProduct.batteryType, "Tall Tubular");
  assert.equal(createdProduct.originalPrice, 20000);
  assert.equal(createdProduct.discountPercentage, 25);
  assert.equal(createdProduct.price, 15000);
  assert.equal(createdProduct.stock, 12);
  assert.equal(createdProduct.categorySpecifications.capacityAh, 150);
  assert.equal(createdProduct.categorySpecifications.dimensions.height, 410);
  assert.equal(createdProduct.containerType, "Tall Tubular");
  assert.equal(createdProduct.description, "Reliable battery for everyday power backup.");
  assert.equal(createdProduct.specifications.replace(/\r\n/g, "\n"), "Capacity: 150Ah\nWarranty: 36 Months");
  assert.equal(createdProduct.manufacturerName, "Test Energy Technologies");
  assert.equal(createdProduct.brandName, "Test Brand");
  assert.equal(createdProduct.countryOfOrigin, "India");
  assert.equal(createdProduct.manufacturerGSTIN, "27ABCDE1234F1Z5");
  assert.match(body.product.imageUrl, /^\/uploads\/.+\.heic$/);
  assert.match(body.product.datasheetUrl, /^\/uploads\/.+\.pdf$/);

  const uploadedFile = path.join(__dirname, "..", "..", "frontend", body.product.imageUrl.replace(/^\//, ""));
  assert.equal(fs.existsSync(uploadedFile), true);
  fs.unlinkSync(uploadedFile);
  const uploadedDatasheet = path.join(__dirname, "..", "..", "frontend", body.product.datasheetUrl.replace(/^\//, ""));
  assert.equal(fs.existsSync(uploadedDatasheet), true);
  fs.unlinkSync(uploadedDatasheet);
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

test("installation requests are validated and managed by administrators", async () => {
  const requestResponse = await apiRequest("/installations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test Customer",
      phone: "9876543210",
      product: "Solar Panel",
      serviceType: "Solar Site Visit",
      address: "1 Test Street",
      pincode: "411001",
      preferredDate: "2099-01-01",
      message: "Please confirm availability"
    })
  });
  assert.equal(requestResponse.status, 201);
  assert.equal(createdInstallation.serviceType, "Solar Site Visit");

  const originalAdminEmails = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "test@example.com";
  const token = jwt.sign({ sub: "test-user" }, process.env.JWT_SECRET);
  Installation.find = () => queryWith([createdInstallation]);
  Installation.findOne = async () => ({
    ...createdInstallation,
    save: async function save() {
      Object.assign(createdInstallation, this);
    }
  });

  const listResponse = await apiRequest("/admin/installations", {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).requests.length, 1);

  const statusResponse = await apiRequest("/admin/installations/test-installation", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ status: "Scheduled" })
  });
  assert.equal(statusResponse.status, 200);
  assert.equal(createdInstallation.status, "Scheduled");

  if (originalAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
  else process.env.ADMIN_EMAILS = originalAdminEmails;
});

test("health and API routes ensure database connectivity and return 503 on failure", async () => {
  const originalConnectBehavior = connectBehavior;
  const originalDatabaseConnected = databaseConnected;
  const originalFind = Product.find;
  let findCalled = false;

  try {
    connectCalls = 0;
    databaseConnected = true;
    connectBehavior = async () => {};
    const healthyResponse = await apiRequest("/health");
    assert.equal(healthyResponse.status, 200);
    assert.deepEqual(await healthyResponse.json(), { success: true, database: "connected" });
    assert.equal(connectCalls, 1);

    databaseConnected = false;
    connectBehavior = async () => {
      throw new Error("Simulated Atlas outage");
    };
    Product.find = () => {
      findCalled = true;
      return queryWith([]);
    };

    const unhealthyHealth = await apiRequest("/health");
    assert.equal(unhealthyHealth.status, 503);
    assert.deepEqual(await unhealthyHealth.json(), { success: false, database: "disconnected" });

    const productsResponse = await apiRequest("/products");
    assert.equal(productsResponse.status, 503);
    const productsBody = await productsResponse.json();
    assert.equal(productsBody.success, false);
    assert.equal(findCalled, false);
  } finally {
    connectBehavior = originalConnectBehavior;
    databaseConnected = originalDatabaseConnected;
    Product.find = originalFind;
  }
});

test("phone login matches 10-digit and 91-prefixed numbers and email login avoids empty phone match", async () => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  const queries = [];
  const bcrypt = require("bcryptjs");
  const passwordHash = await bcrypt.hash("secret123", 4);
  const storedUser = {
    id: "phone-user",
    _id: { toString: () => "phone-user" },
    name: "Phone User",
    email: "phone@example.com",
    phone: "918090956226",
    passwordHash
  };

  try {
    User.findOne = (query) => {
      queries.push(query);
      return {
        select: async () => {
          if (query.email === storedUser.email) return storedUser;
          if (query.$or && query.$or.some((clause) => clause.email === storedUser.email
            || (clause.phone && clause.phone.$in && clause.phone.$in.includes(storedUser.phone)))) {
            return storedUser;
          }
          return null;
        }
      };
    };

    const emailRes = await apiRequest("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "phone@example.com", password: "secret123" })
    });
    assert.equal(emailRes.status, 200);
    assert.deepEqual(queries[0], { email: "phone@example.com" });

    const tenDigitRes = await apiRequest("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "8090956226", password: "secret123" })
    });
    assert.equal(tenDigitRes.status, 200);

    const plusRes = await apiRequest("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "+91 80909 56226", password: "secret123" })
    });
    assert.equal(plusRes.status, 200);

    // Missing passwordHash returns 401 instead of 500
    User.findOne = () => ({ select: async () => ({ ...storedUser, passwordHash: undefined }) });
    const corruptRes = await apiRequest("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "phone@example.com", password: "secret123" })
    });
    assert.equal(corruptRes.status, 401);

    // Missing JWT_SECRET returns 503 instead of 500
    delete process.env.JWT_SECRET;
    User.findOne = () => ({ select: async () => storedUser });
    const noSecretLogin = await apiRequest("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "phone@example.com", password: "secret123" })
    });
    assert.equal(noSecretLogin.status, 503);

    const noSecretMe = await apiRequest("/auth/me", {
      headers: { Authorization: "Bearer dummy-token" }
    });
    assert.equal(noSecretMe.status, 503);
  } finally {
    User.findOne = originalFindOne;
    process.env.JWT_SECRET = originalSecret;
  }
});

test("CORS allows both 5500 and 5501 dev origins and auth/me is not login-rate-limited", async () => {
  for (const origin of ["http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:5501", "http://127.0.0.1:5501"]) {
    const preflight = await apiRequest("/auth/login", {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type"
      }
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  }

  // Same-origin production POST (e.g. Vercel / Render) is allowed automatically
  const sameOriginPreflight = await apiRequest("/auth/login", {
    method: "OPTIONS",
    headers: {
      Origin: "https://dbs-store.vercel.app",
      "X-Forwarded-Host": "dbs-store.vercel.app",
      "X-Forwarded-Proto": "https",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  });
  assert.equal(sameOriginPreflight.status, 204);
  assert.equal(sameOriginPreflight.headers.get("access-control-allow-origin"), "https://dbs-store.vercel.app");

  // Untrusted cross-origin is still blocked
  const blockedOrigin = await apiRequest("/auth/login", {
    method: "OPTIONS",
    headers: {
      Origin: "https://evil.example.com",
      "X-Forwarded-Host": "dbs-store.vercel.app",
      "X-Forwarded-Proto": "https",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  });
  assert.equal(blockedOrigin.status, 403);

  const token = jwt.sign({ sub: "test-user" }, process.env.JWT_SECRET);
  for (let i = 0; i < 35; i += 1) {
    const meResponse = await apiRequest("/auth/me", {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(meResponse.status, 200);
  }
});

test("forgot-password and reset-password securely hash tokens, update password, and invalidate old JWTs", async () => {
  const bcrypt = require("bcryptjs");
  const mailer = require("../services/mailer");
  const originalFindOne = User.findOne;
  const originalFindById = User.findById;
  const originalIsConfigured = mailer.isConfigured;
  const originalSendEmail = mailer.sendPasswordResetEmail;
  const originalNodeEnv = process.env.NODE_ENV;

  let savedUser = {
    id: "reset-user",
    _id: { toString: () => "reset-user" },
    name: "Reset User",
    email: "reset@example.com",
    phone: "9876543210",
    passwordHash: await bcrypt.hash("oldPassword1", 4),
    resetPasswordTokenHash: "",
    resetPasswordExpiresAt: null,
    passwordChangedAt: null,
    async save() {}
  };
  let sentResetUrl = "";

  try {
    mailer.isConfigured = () => true;
    mailer.sendPasswordResetEmail = async ({ to, resetUrl }) => {
      assert.equal(to, savedUser.email);
      sentResetUrl = resetUrl;
    };

    User.findOne = (filter) => ({
      select: async () => {
        if (filter.email === savedUser.email) return savedUser;
        if (filter.resetPasswordTokenHash
          && filter.resetPasswordTokenHash === savedUser.resetPasswordTokenHash
          && savedUser.resetPasswordExpiresAt
          && savedUser.resetPasswordExpiresAt > new Date()) {
          return savedUser;
        }
        return null;
      }
    });

    // Rejects invalid email
    const badEmailRes = await apiRequest("/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "not-an-email" })
    });
    assert.equal(badEmailRes.status, 400);

    // Returns generic 200 for unknown email (no enumeration)
    const unknownRes = await apiRequest("/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "missing@example.com" })
    });
    assert.equal(unknownRes.status, 200);
    assert.equal(sentResetUrl, "");

    // Generates hashed token and sends reset link containing raw token
    const forgotRes = await apiRequest("/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: savedUser.email })
    });
    assert.equal(forgotRes.status, 200);
    const forgotBody = await forgotRes.json();
    assert.equal(forgotBody.token, undefined);
    assert.ok(sentResetUrl.includes("/reset-password.html?token="));
    const rawToken = new URL(sentResetUrl).searchParams.get("token");
    assert.match(rawToken, /^[a-f0-9]{64}$/);
    const expectedHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    assert.equal(savedUser.resetPasswordTokenHash, expectedHash);
    assert.ok(savedUser.resetPasswordExpiresAt > new Date());

    // Rejects malformed token and short password
    const badTokenRes = await apiRequest("/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "bad", password: "newPassword1" })
    });
    assert.equal(badTokenRes.status, 400);

    const shortPassRes = await apiRequest("/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: rawToken, password: "123" })
    });
    assert.equal(shortPassRes.status, 400);

    // Capture a JWT issued before password reset
    const oldToken = jwt.sign(
      { sub: "reset-user", iat: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET
    );

    // Resets password and clears single-use token
    const resetRes = await apiRequest("/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: rawToken, password: "newPassword1" })
    });
    assert.equal(resetRes.status, 200);
    assert.equal(await bcrypt.compare("newPassword1", savedUser.passwordHash), true);
    assert.equal(savedUser.resetPasswordTokenHash, "");
    assert.equal(savedUser.resetPasswordExpiresAt, null);
    assert.ok(savedUser.passwordChangedAt instanceof Date);

    // Reusing the same token fails
    const reuseRes = await apiRequest("/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: rawToken, password: "anotherPassword1" })
    });
    assert.equal(reuseRes.status, 400);

    // Old JWT issued before passwordChangedAt is rejected
    User.findById = () => ({ select: async () => savedUser });
    const oldTokenRes = await apiRequest("/auth/me", {
      headers: { Authorization: `Bearer ${oldToken}` }
    });
    assert.equal(oldTokenRes.status, 401);

    // Production without SMTP returns 503
    mailer.isConfigured = () => false;
    process.env.NODE_ENV = "production";
    const unconfiguredRes = await apiRequest("/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: savedUser.email })
    });
    assert.equal(unconfiguredRes.status, 503);
  } finally {
    User.findOne = originalFindOne;
    User.findById = originalFindById;
    mailer.isConfigured = originalIsConfigured;
    mailer.sendPasswordResetEmail = originalSendEmail;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test("orders validate real Mongoose schema (including string ah) and enforce Baroya, Ballia, UP delivery", async () => {
  const notDeliverableMessage = "Sorry! Delivery is currently available only in Baroya Village, Ballia, Uttar Pradesh. Your location is outside our delivery service area.";

  // Real Mongoose validation succeeds for product subdocuments with `type` and string/number `ah`
  const orderDoc = new Order({
    orderId: "DBSSCHEMA1",
    customer: {
      name: "Shreya",
      phone: "9876543210",
      email: "shreya@example.com",
      address: "Near Temple",
      village: "Baroya",
      district: "Ballia",
      city: "Ballia",
      state: "Uttar Pradesh",
      country: "India",
      pincode: "277201"
    },
    products: [
      { id: 1, model: "MXTT 1860N", brand: "Livfast", category: "Battery", type: "Inverter Battery", ah: "150", warranty: "36+24*", containerType: "TT", price: 13532, quantity: 1 },
      { id: 2, model: "MXTT 2666", brand: "Livfast", category: "Battery", type: "Inverter Battery", ah: "230Ah", warranty: "66 Months", containerType: "Tall Tubular", price: 20988, quantity: 1 }
    ],
    total: 34720,
    paymentMethod: "Cash on Delivery"
  });
  await orderDoc.validate();

  // Case-insensitive valid location with "UP" shorthand is allowed and normalized
  const validRes = await apiRequest("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: "Shreya",
        phone: "9876543210",
        address: "Near Primary School",
        village: "baroya",
        district: "ballia",
        state: "up",
        country: "India",
        pincode: "277201"
      },
      products: [{ id: 1, quantity: 1 }],
      paymentMethod: "Cash on Delivery"
    })
  });
  assert.equal(validRes.status, 201);
  assert.equal(createdOrder.customer.village, "Baroya");
  assert.equal(createdOrder.customer.district, "Ballia");
  assert.equal(createdOrder.customer.state, "Uttar Pradesh");

  // Unsupported locations are blocked with exact message
  const blockedCases = [
    { label: "other village in Ballia", village: "Bariya", district: "Ballia", state: "Uttar Pradesh", country: "India" },
    { label: "other district in UP", village: "Baroya", district: "Varanasi", state: "Uttar Pradesh", country: "India" },
    { label: "other state", village: "Baroya", district: "Ballia", state: "Bihar", country: "India" },
    { label: "other country", village: "Baroya", district: "Ballia", state: "Uttar Pradesh", country: "Nepal" }
  ];

  for (const testCase of blockedCases) {
    const res = await apiRequest("/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: {
          name: "Test Buyer",
          phone: "9876543210",
          address: "Main Road",
          village: testCase.village,
          district: testCase.district,
          state: testCase.state,
          country: testCase.country,
          pincode: "277201"
        },
        products: [{ id: 1, quantity: 1 }],
        paymentMethod: "Cash on Delivery"
      })
    });
    assert.equal(res.status, 400, testCase.label);
    const body = await res.json();
    assert.equal(body.deliverable, false, testCase.label);
    assert.equal(body.message, notDeliverableMessage, testCase.label);
  }

  // Incomplete / invalid address details return 400
  const incompleteRes = await apiRequest("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: "Test Buyer",
        phone: "12345",
        address: "Main Road",
        village: "",
        district: "Ballia",
        state: "Uttar Pradesh",
        pincode: "2772"
      },
      products: [{ id: 1, quantity: 1 }],
      paymentMethod: "Cash on Delivery"
    })
  });
  assert.equal(incompleteRes.status, 400);
});
