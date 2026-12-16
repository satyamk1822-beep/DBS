function adminApiBaseUrl() {
  if (window.DBS_API_URL) return window.DBS_API_URL.replace(/\/$/, "");
  return window.location.protocol === "file:"
    ? "http://localhost:5000/api"
    : `${window.location.origin}/api`;
}

function adminEscape(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function adminPrice(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

const adminStatusOptions = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
const adminMessage = document.getElementById("adminMessage");
const adminOrders = document.getElementById("adminOrders");

async function adminRequest(path, options) {
  const token = localStorage.getItem("dbs_auth_token");
  if (!token) throw new Error("Sign in with an administrator account to view orders.");
  const response = await fetch(`${adminApiBaseUrl()}/${path}`, {
    ...options,
    headers: { ...(options && options.headers), Authorization: `Bearer ${token}` }
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to complete the request");
  return result;
}

function renderAdminOrders(orders) {
  if (!orders.length) {
    adminOrders.innerHTML = '<div class="empty-cart"><h2>No orders yet</h2><p>New customer orders will appear here.</p></div>';
    return;
  }
  adminOrders.innerHTML = orders.map((order) => `<article class="admin-order">
    <div class="admin-order-heading"><div><span class="eyebrow">${adminEscape(order.orderId)}</span><h2>${adminEscape(order.customer.name)}</h2></div>
      <strong>${adminPrice(order.total)}</strong></div>
    <div class="admin-order-details"><p><b>Placed:</b> ${adminEscape(new Date(order.createdAt).toLocaleString())}</p>
      <p><b>Phone:</b> ${adminEscape(order.customer.phone)}${order.customer.email ? ` · ${adminEscape(order.customer.email)}` : ""}</p>
      <p><b>Address:</b> ${adminEscape([order.customer.address, order.customer.city, order.customer.state, order.customer.pincode].filter(Boolean).join(", "))}</p>
      <p><b>Payment:</b> ${adminEscape(order.paymentMethod)} · ${adminEscape(order.paymentStatus)}</p>
      <ul>${order.products.map((product) => `<li>${adminEscape(product.name)} × ${adminEscape(product.quantity)} — ${adminPrice(product.price * product.quantity)}</li>`).join("")}</ul>
    </div>
    <form class="admin-status-form" data-order-id="${adminEscape(order.orderId)}">
      <label>Order status <select name="status">${adminStatusOptions.map((status) => `<option${status === order.status ? " selected" : ""}>${status}</option>`).join("")}</select></label>
      <button class="primary-button" type="submit">Update status</button>
    </form>
  </article>`).join("");
}

async function loadAdminOrders() {
  adminMessage.textContent = "Loading orders...";
  try {
    const result = await adminRequest("admin/orders");
    renderAdminOrders(result.orders);
    adminMessage.textContent = `${result.orders.length} order${result.orders.length === 1 ? "" : "s"} loaded.`;
  } catch (error) {
    adminOrders.innerHTML = "";
    adminMessage.textContent = error.message;
  }
}

document.getElementById("refreshOrders").addEventListener("click", loadAdminOrders);
adminOrders.addEventListener("submit", async (event) => {
  const form = event.target.closest(".admin-status-form");
  if (!form) return;
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await adminRequest(`admin/orders/${encodeURIComponent(form.dataset.orderId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: new FormData(form).get("status") })
    });
    adminMessage.textContent = "Order status updated.";
    await loadAdminOrders();
  } catch (error) {
    adminMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

document.querySelectorAll("[data-year]").forEach((element) => { element.textContent = new Date().getFullYear(); });
loadAdminOrders();
