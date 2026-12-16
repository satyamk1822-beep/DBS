let products = [];
let productsLoaded = false;
let productsLoadError = false;

function getApiBaseUrl() {
  if (window.DBS_API_URL) return window.DBS_API_URL.replace(/\/$/, "");
  return window.location.protocol === "file:"
    ? "http://localhost:5000/api"
    : `${window.location.origin}/api`;
}

async function requestApi(path, options) {
  const response = await fetch(`${getApiBaseUrl()}/${path}`, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "The server could not complete the request");
  return result;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

const formatPrice = (price) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
}).format(price);

function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("dbsCart"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let cart = getCart();

function saveCart() {
  localStorage.setItem("dbsCart", JSON.stringify(cart));
  document.querySelectorAll("[data-cart-count]").forEach((counter) => {
    counter.textContent = cart.reduce((total, item) => total + item.quantity, 0);
  });
}

function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2300);
}

function productCard(product) {
  const visual = product.visual === "panel" ? "visual-panel" : `visual-${product.visual}`;
  return `<article class="product-card">
    <a class="product-picture" href="product-details.html?id=${encodeURIComponent(product.id)}">
      <span class="product-badge">${escapeHtml(product.tag)}</span><div class="product-visual ${escapeHtml(visual)}"></div>
    </a>
    <div class="product-info"><span class="product-brand">${escapeHtml(product.brand)}</span>
      <h3><a href="product-details.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a></h3>
      <span class="product-type">${escapeHtml(product.type)}</span>
      <div class="product-bottom"><strong class="product-price">${formatPrice(product.price)}</strong>
        <button class="add-button" type="button" data-add="${escapeHtml(product.id)}">+ Add</button>
      </div>
    </div>
  </article>`;
}

document.querySelectorAll("[data-featured-products]").forEach((grid) => {
  grid.innerHTML = "<p>Loading products...</p>";
});

const productGrid = document.getElementById("productGrid");
let refreshProductList = () => {};
if (productGrid) {
  const search = document.getElementById("productSearch");
  const brandFilter = document.getElementById("brandFilter");
  const categoryFilter = document.getElementById("categoryFilter");
  const params = new URLSearchParams(window.location.search);
  search.value = params.get("q") || "";
  brandFilter.value = params.get("brand") || "all";
  categoryFilter.value = params.get("category") || "all";

  const renderProducts = () => {
    if (productsLoadError) {
      productGrid.hidden = true;
      document.getElementById("emptyProducts").hidden = true;
      document.getElementById("productResultCount").textContent = "Unable to load products. Please try again later.";
      return;
    }
    if (!productsLoaded) {
      productGrid.hidden = true;
      document.getElementById("emptyProducts").hidden = true;
      document.getElementById("productResultCount").textContent = productsLoadError
        ? "Unable to load products. Please try again later."
        : "Loading products...";
      return;
    }

    const query = search.value.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const text = `${product.brand} ${product.name} ${product.category} ${product.type} ${product.tag}`.toLowerCase();
      return (brandFilter.value === "all" || product.brand === brandFilter.value)
        && (categoryFilter.value === "all" || product.category === categoryFilter.value)
        && text.includes(query);
    });
    productGrid.innerHTML = filtered.map(productCard).join("");
    document.getElementById("productResultCount").textContent = `Showing ${filtered.length} of ${products.length} products`;
    document.getElementById("emptyProducts").hidden = filtered.length !== 0;
    productGrid.hidden = filtered.length === 0;
  };

  search.addEventListener("input", renderProducts);
  brandFilter.addEventListener("change", renderProducts);
  categoryFilter.addEventListener("change", renderProducts);
  refreshProductList = renderProducts;
  document.getElementById("clearProductFilters").addEventListener("click", () => {
    search.value = "";
    brandFilter.value = "all";
    categoryFilter.value = "all";
    renderProducts();
  });
  renderProducts();
}

const detailsContainer = document.getElementById("productDetails");
function renderProductDetails() {
  if (!detailsContainer) return;
  if (productsLoadError) {
    detailsContainer.textContent = "Unable to load this product. Please try again later.";
    return;
  }
  if (!productsLoaded) {
    detailsContainer.textContent = "Loading product...";
    return;
  }

  const product = products.find((item) => item.id === Number(new URLSearchParams(window.location.search).get("id")));
  if (!product) {
    detailsContainer.innerHTML = '<div class="empty-state"><h1>Product not found</h1><a class="text-link" href="products.html">Back to products</a></div>';
  } else {
    const visual = product.visual === "panel" ? "visual-panel" : `visual-${product.visual}`;
    detailsContainer.innerHTML = `<div class="product-details">
      <div class="details-visual"><div class="product-visual ${escapeHtml(visual)}"></div></div>
      <div><span class="eyebrow">${escapeHtml(product.brand)}</span><h1>${escapeHtml(product.name)}</h1>
      <p class="product-type">${escapeHtml(product.category)} / ${escapeHtml(product.type)}</p><strong class="details-price">${formatPrice(product.price)}</strong>
      <p>Reliable ${escapeHtml(product.brand)} power solution for dependable everyday use.</p>
      <button class="primary-button" type="button" data-add="${escapeHtml(product.id)}">Add to cart <span>→</span></button>
      <p><a class="text-link" href="products.html">← Back to products</a></p></div></div>`;
  }
}

async function loadProducts() {
  if (!document.querySelector("[data-featured-products], #productGrid, #productDetails")) return;
  try {
    if (detailsContainer && !productGrid && !document.querySelector("[data-featured-products]")) {
      const productId = new URLSearchParams(window.location.search).get("id");
      const result = await requestApi(`products/${encodeURIComponent(productId || "")}`);
      if (!result.product) throw new Error("The product API returned invalid data");
      products = [result.product];
    } else {
      const result = await requestApi("products");
      if (!Array.isArray(result.products)) throw new Error("The product API returned invalid data");
      products = result.products;
    }
  } catch (error) {
    productsLoadError = true;
    console.error("Unable to load products:", error);
  }
  productsLoaded = true;

  document.querySelectorAll("[data-featured-products]").forEach((grid) => {
    grid.innerHTML = productsLoadError
      ? "<p>Unable to load products. Please try again later.</p>"
      : products.length
        ? products.slice(0, 6).map(productCard).join("")
        : "<p>No products are currently available.</p>";
  });
  refreshProductList();
  renderProductDetails();
}

function renderCart() {
  const content = document.getElementById("cartContent");
  if (!content) return;
  const empty = document.getElementById("emptyCart");
  if (cart.length === 0) {
    content.hidden = true;
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  content.hidden = false;
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  content.innerHTML = `<div class="cart-layout"><section class="cart-products"><h2>Your products</h2>
    ${cart.map((item) => `<div class="cart-item"><div><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.brand)} · ${escapeHtml(item.type)}</p><strong>${formatPrice(item.price)}</strong></div>
    <div class="quantity"><button type="button" data-quantity="${item.id}" data-change="-1" aria-label="Decrease quantity">−</button><strong>${item.quantity}</strong><button type="button" data-quantity="${item.id}" data-change="1" aria-label="Increase quantity">+</button></div>
    <button class="remove-btn" type="button" data-remove="${item.id}">Remove</button></div>`).join("")}</section>
    <aside class="order-summary"><h2>Order summary</h2><div class="summary-row"><span>Subtotal</span><strong>${formatPrice(subtotal)}</strong></div><div class="summary-row"><span>Delivery</span><strong>Free</strong></div><div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(subtotal)}</strong></div><a class="primary-button summary-button" href="checkout.html">Proceed to checkout →</a><a class="continue-shopping" href="products.html">← Continue shopping</a></aside></div>`;
}

function renderCheckout() {
  const container = document.getElementById("checkoutContent");
  if (!container) return;
  if (cart.length === 0) {
    container.innerHTML = '<div class="empty-cart"><h2>Your cart is empty</h2><a class="primary-button" href="products.html">Explore products</a></div>';
    return;
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  container.innerHTML = `<div class="checkout-layout"><form class="checkout-form" id="checkoutForm">
    <label>Full name<input name="name" maxlength="100" required></label>
    <div class="form-row"><label>Mobile number<input name="phone" type="tel" pattern="[6-9][0-9]{9}" maxlength="10" required></label><label>Email<input name="email" type="email"></label></div>
    <label>Complete address<textarea name="address" maxlength="500" required></textarea></label>
    <div class="form-row"><label>City<input name="city" required></label><label>State<input name="state" required></label></div>
    <label>PIN code<input name="pincode" pattern="[0-9]{6}" maxlength="6" required></label>
    <fieldset class="payment-box"><legend>Payment method</legend>
      <label class="payment-option"><input type="radio" name="paymentMethod" value="Cash on Delivery" checked> Cash on Delivery</label>
      <label class="payment-option"><input type="radio" name="paymentMethod" value="Razorpay"> Pay online with Razorpay</label>
    </fieldset>
    <button class="primary-button summary-button" type="submit">Place order →</button><p class="form-message" id="checkoutMessage" aria-live="polite"></p>
  </form><aside class="order-summary"><h2>Your order</h2>${cart.map((item) => `<div class="order-product"><h4>${escapeHtml(item.name)}</h4><p>Quantity: ${item.quantity} · ${formatPrice(item.price * item.quantity)}</p></div>`).join("")}<div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(total)}</strong></div></aside></div>`;

  document.getElementById("checkoutForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const customer = Object.fromEntries(["name", "phone", "email", "address", "city", "state", "pincode"].map((key) => [key, formData.get(key).trim()]));
    const message = document.getElementById("checkoutMessage");
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    message.textContent = "Placing your order...";
    try {
      const paymentMethod = formData.get("paymentMethod");
      const result = await requestApi("orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          products: cart.map(({ id, quantity }) => ({ id, quantity })),
          paymentMethod
        })
      });
      if (paymentMethod === "Razorpay") {
        if (typeof window.Razorpay !== "function" || !result.order.razorpay) {
          throw new Error("Online payment is unavailable. Please try Cash on Delivery or try again later.");
        }
        const checkout = new window.Razorpay({
          key: result.order.razorpay.keyId,
          amount: result.order.razorpay.amount,
          currency: result.order.razorpay.currency,
          name: "DBS Power Solutions",
          description: `Order ${result.order.orderId}`,
          order_id: result.order.razorpay.orderId,
          prefill: { name: customer.name, email: customer.email, contact: customer.phone },
          handler: async (payment) => {
            try {
              const verified = await requestApi(`orders/${encodeURIComponent(result.order.orderId)}/verify-payment`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payment)
              });
              cart = [];
              saveCart();
              showCheckoutSuccess(customer, verified.order);
            } catch (error) {
              message.textContent = `${error.message || "Payment verification failed."} Contact support with order ${result.order.orderId} if you were charged.`;
              button.disabled = false;
            }
          },
          modal: {
            ondismiss: () => {
              message.textContent = "Payment was not completed. Your cart is unchanged.";
              button.disabled = false;
            }
          }
        });
        checkout.on("payment.failed", (payment) => {
          message.textContent = payment.error.description || "Payment failed. Please try again.";
          button.disabled = false;
        });
        message.textContent = "Complete payment in the Razorpay window...";
        checkout.open();
        return;
      }
      cart = [];
      saveCart();
      showCheckoutSuccess(customer, result.order);
    } catch (error) {
      message.textContent = error.message || "Unable to connect to the server. Please try again.";
      button.disabled = false;
    }
  });
}

function showCheckoutSuccess(customer, order) {
  document.getElementById("checkoutContent").innerHTML = `<div class="success-box"><div class="success-icon">✅</div><h1>${order.paymentStatus === "Paid" ? "Payment successful!" : "Order placed successfully!"}</h1><p>Thank you ${escapeHtml(customer.name)}.</p><p>Order ID: ${escapeHtml(order.orderId)}</p><a class="primary-button" href="index.html">Continue shopping</a></div>`;
}

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  if (addButton) {
    const product = products.find((item) => item.id === Number(addButton.dataset.add));
    if (!product) return;
    const existing = cart.find((item) => item.id === product.id);
    if (existing) existing.quantity += 1;
    else cart.push({ ...product, quantity: 1 });
    saveCart();
    showToast(`${product.name} added to cart`);
  }

  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) {
    const id = Number(quantityButton.dataset.quantity);
    const item = cart.find((product) => product.id === id);
    if (item) item.quantity += Number(quantityButton.dataset.change);
    cart = cart.filter((product) => product.quantity > 0);
    saveCart();
    renderCart();
  }

  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) {
    cart = cart.filter((product) => product.id !== Number(removeButton.dataset.remove));
    saveCart();
    renderCart();
  }
});

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => {
    window.location.href = `products.html?q=${encodeURIComponent(button.dataset.search)}`;
  });
});

const homeSearch = document.getElementById("homeSearch");
if (homeSearch) {
  homeSearch.addEventListener("submit", (event) => {
    event.preventDefault();
    window.location.href = `products.html?q=${encodeURIComponent(document.getElementById("homeSearchInput").value.trim())}`;
  });
}

document.querySelectorAll("[data-contact-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.querySelector(".form-message");
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    button.disabled = true;
    message.textContent = "Sending your enquiry...";
    try {
      const result = await requestApi("inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries()))
      });
      message.textContent = result.message;
      form.reset();
    } catch (error) {
      message.textContent = error.message || "Unable to send your enquiry. Please try again.";
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll("[data-demo-auth]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.querySelector(".form-message");
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    button.disabled = true;
    message.textContent = "Creating your account...";
    try {
      const result = await requestApi("auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries()))
      });
      localStorage.setItem("dbs_auth_token", result.token);
      localStorage.setItem("dbs_current_user", JSON.stringify(result.user));
      message.textContent = "Account created. You are now signed in.";
      form.reset();
    } catch (error) {
      message.textContent = error.message || "Unable to create your account. Please try again.";
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll(".account-button").forEach((button) => {
  if (!localStorage.getItem("dbs_auth_token")) return;
  button.href = "#logout";
  button.setAttribute("aria-label", "Log out");
  button.querySelector("span").textContent = "Log out";
  button.addEventListener("click", (event) => {
    event.preventDefault();
    localStorage.removeItem("dbs_auth_token");
    localStorage.removeItem("dbs_current_user");
    window.location.reload();
  });
});

document.querySelectorAll("[data-year]").forEach((element) => { element.textContent = new Date().getFullYear(); });
saveCart();
renderCart();
renderCheckout();
loadProducts();
