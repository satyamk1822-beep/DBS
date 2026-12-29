function adminApiBaseUrl() {
  if (window.DBS_API_URL) return window.DBS_API_URL.replace(/\/$/, "");
  return window.location.protocol === "file:" ||
    (["localhost", "127.0.0.1"].includes(window.location.hostname) &&
     window.location.port !== "5000")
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

function adminPriceDisplay(product) {
  if (!product.originalPrice || product.originalPrice <= product.price) {
    return adminPrice(product.price);
  }
  return `${adminEscape(product.discountPercentage)}% off · <del>${adminPrice(product.originalPrice)}</del> <strong>${adminPrice(product.price)}</strong>`;
}

function adminAh(value) {
  const ah = String(value || "").trim();
  return /ah$/i.test(ah) ? ah : ah ? `${ah}Ah` : "";
}

function adminProductSpecs(product) {
  return [
    product.containerType,
    adminAh(product.ah),
    product.warranty
  ].filter(Boolean).join(" ");
}

const adminStatusOptions = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
const installationStatusOptions = ["Pending", "Scheduled", "Completed", "Cancelled"];
const adminMessage = document.getElementById("adminMessage");
const adminOrders = document.getElementById("adminOrders");
const adminProducts = document.getElementById("adminProducts");
const adminInstallations = document.getElementById("adminInstallations");
const adminProductForm = document.getElementById("adminProductForm");
const cancelProductEdit = document.getElementById("cancelProductEdit");
const categorySelect = adminProductForm.elements.category;
const displayStyleSelect = adminProductForm.elements.visual;
const displayTypeSelect = adminProductForm.elements.displayType;
const specificationFields = document.getElementById("categorySpecificationFields");
let loadedProducts = [];

async function adminRequest(path, options) {
  const token = localStorage.getItem("dbs_auth_token");
  if (!token) throw new Error("Sign in with an administrator account to view orders.");
  let response;
  try {
    response = await fetch(`${adminApiBaseUrl()}/${path}`, {
      ...options,
      headers: { ...(options && options.headers), Authorization: `Bearer ${token}` }
    });
  } catch {
    throw new Error("Unable to reach the server. Please make sure the backend is running.");
  }
  let result = {};
  try {
    result = await response.json();
  } catch {
    result = {};
  }
  if (!response.ok) throw new Error(result.message || "Unable to complete the request");
  return result;
}

function adminImageUrl(imageUrl) {
  if (!imageUrl) return "";
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${adminApiBaseUrl().replace(/\/api$/, "")}${imageUrl}`;
}

function renderAdminProducts(products) {
  loadedProducts = products;
  if (!products.length) {
    adminProducts.innerHTML = '<div class="empty-cart"><h2>No products yet</h2><p>Add a product and photo using the form above.</p></div>';
    return;
  }
  adminProducts.innerHTML = products.map((product) => {
    const imageUrl = adminImageUrl(product.imageUrl);
    return `<article class="admin-product">
      ${imageUrl ? `<img class="admin-product-photo" src="${adminEscape(imageUrl)}" alt="${adminEscape(product.model)}">` : '<div class="admin-product-photo"></div>'}
      <div><span class="eyebrow">${adminEscape(product.brand)} · ${adminEscape(product.category)}</span>
        <h2>${adminEscape(product.model)}</h2>        <p>${adminEscape(product.type)} · ${adminPriceDisplay(product)}</p>
        ${Number.isInteger(product.stock) ? `<p>Stock: ${adminEscape(product.stock)}</p>` : ""}
        <p>${adminEscape(adminProductSpecs(product))}</p>
        <p>${adminEscape(product.tag)}</p>
        <div class="admin-product-actions"><button type="button" data-edit-product="${adminEscape(product.id)}">Edit</button><button class="danger" type="button" data-delete-product="${adminEscape(product.id)}">Delete</button></div>
      </div>
    </article>`;
  }).join("");
}

async function loadAdminProducts() {
  adminMessage.textContent = "Loading products...";
  try {
    const result = await adminRequest("admin/products");
    renderAdminProducts(result.products);
    adminMessage.textContent = `${result.products.length} product${result.products.length === 1 ? "" : "s"} loaded.`;
  } catch (error) {
    adminProducts.innerHTML = "";
    adminMessage.textContent = error.message;
  }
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
      <p><b>Address:</b> ${adminEscape([order.customer.address, order.customer.village, order.customer.district || order.customer.city, order.customer.state, order.customer.pincode, order.customer.country].filter(Boolean).join(", "))}</p>
      <p><b>Payment:</b> ${adminEscape(order.paymentMethod)} · ${adminEscape(order.paymentStatus)}</p>
      <ul>${order.products.map((product) => `<li>${adminEscape(product.model || product.name)} × ${adminEscape(product.quantity)} — ${adminPrice(product.price * product.quantity)}</li>`).join("")}</ul>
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

function renderAdminInstallations(requests) {
  if (!requests.length) {
    adminInstallations.innerHTML = '<div class="empty-cart"><h2>No installation requests yet</h2></div>';
    return;
  }
  adminInstallations.innerHTML = requests.map((request) => `
    <article class="admin-order">
      <div class="admin-order-heading"><div><span class="eyebrow">${adminEscape(request.serviceType)}</span><h2>${adminEscape(request.name)}</h2></div><strong>${adminEscape(request.status)}</strong></div>
      <div class="admin-order-details">
        <p><b>Phone:</b> ${adminEscape(request.phone)}</p>
        <p><b>Product:</b> ${adminEscape(request.product)}</p>
        <p><b>Address:</b> ${adminEscape(request.address)}, ${adminEscape(request.pincode)}</p>
        <p><b>Preferred date:</b> ${adminEscape(new Date(request.preferredDate).toLocaleDateString())}</p>
        ${request.message ? `<p><b>Details:</b> ${adminEscape(request.message)}</p>` : ""}
      </div>
      <form class="admin-installation-status-form" data-installation-id="${adminEscape(request.id || request._id)}">
        <label>Installation status <select name="status">${installationStatusOptions.map((status) =>
          `<option${status === request.status ? " selected" : ""}>${status}</option>`).join("")}</select></label>
        <button class="primary-button" type="submit">Update status</button>
      </form>
    </article>`).join("");
}

async function loadAdminInstallations() {
  adminMessage.textContent = "Loading installation requests...";
  try {
    const result = await adminRequest("admin/installations");
    renderAdminInstallations(result.requests);
    adminMessage.textContent = `${result.requests.length} installation request${result.requests.length === 1 ? "" : "s"} loaded.`;
  } catch (error) {
    adminInstallations.innerHTML = "";
    adminMessage.textContent = error.message;
  }
}

async function loadAdminOverview() {
  try {
    const [productResult, orderResult] = await Promise.all([
      adminRequest("admin/products"),
      adminRequest("admin/orders")
    ]);
    const products = Array.isArray(productResult.products) ? productResult.products : [];
    const orders = Array.isArray(orderResult.orders) ? orderResult.orders : [];
    const sales = orders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const pending = orders.filter((order) => order.status === "Pending").length;
    const lowStock = products.filter((product) => Number.isInteger(product.stock) && product.stock <= 5).length;
    document.querySelector('[data-admin-stat="sales"]').textContent = adminPrice(sales);
    document.querySelector('[data-admin-stat="orders"]').textContent = String(orders.length);
    document.querySelector('[data-admin-stat="products"]').textContent = String(products.length);
    document.querySelector('[data-admin-stat="pending"]').textContent = String(pending);
    document.querySelector('[data-admin-stat="lowStock"]').textContent = String(lowStock);
  } catch (error) {
    adminMessage.textContent = error.message;
  }
}

function resetProductForm() {
  adminProductForm.reset();
  delete adminProductForm.dataset.editId;
  adminProductForm.querySelector('[type="submit"]').textContent = "Save product";
  cancelProductEdit.hidden = true;
  renderSpecificationFields("");
  updateDisplayTypeOptions("");
}

function renderSpecificationFields(category, values) {
  specificationFields.innerHTML = window.DBS_SPECIFICATIONS.render(category, values);
  setupSpecificationEvents(category);
}

const displayTypeOptions = {
  battery: [
    "Inverter battery",
    "Solar Battery",
    "Automotive Battery",
    "Lithium ion Battery",
    "UPS Battery",
    "Bike Battery"
  ],
  inverter: [
    "Squre Wave inverte",
    "Sine Wave inverte",
    "Solar inverter",
    "High Capicty inveretr"
  ],
  panel: [
    "MONO PERC Solar panel",
    "TOP CON panel",
    "polycrystalline panel",
    "Bifacial panel"
  ]
};

function updateDisplayTypeOptions(selectedValue) {
  const options = displayTypeOptions[displayStyleSelect.value] || [];
  displayTypeSelect.innerHTML = '<option value="">Select display type</option>';
  options.forEach((option) => {
    const element = document.createElement("option");
    element.value = option;
    element.textContent = option;
    displayTypeSelect.appendChild(element);
  });
  displayTypeSelect.disabled = options.length === 0;
  displayTypeSelect.required = options.length > 0;
  displayTypeSelect.value = options.includes(selectedValue) ? selectedValue : "";
}

function setupSpecificationEvents(category) {
  const warrantyInput = adminProductForm.elements.warranty;
  const updateWarranty = () => {
    if (category === "Battery") {
      const free = Number(specificationFields.querySelector('[data-spec-field="freeWarrantyMonths"]')?.value) || 0;
      const proRata = Number(specificationFields.querySelector('[data-spec-field="proRataWarrantyMonths"]')?.value) || 0;
      const total = free + proRata;
      const totalInput = specificationFields.querySelector('[data-spec-field="totalWarrantyMonths"]');
      if (totalInput) totalInput.value = total ? String(total) : "";
      warrantyInput.value = total ? `${total} Months` : "";
      warrantyInput.readOnly = true;
    } else if (category === "Solar") {
      const years = specificationFields.querySelector('[data-spec-field="productWarrantyYears"]')?.value;
      warrantyInput.value = years ? `${years} Years` : "";
      warrantyInput.readOnly = true;
    } else {
      warrantyInput.readOnly = false;
    }
  };

  specificationFields.querySelectorAll("input, select, textarea").forEach((field) => {
    field.addEventListener("input", updateWarranty);
    field.addEventListener("change", updateWarranty);
  });
  if (category === "Solar") {
    const panelType = specificationFields.querySelector('[data-spec-field="panelType"]');
    const updateSolarFields = () => {
      const isOther = panelType && panelType.value === "Other";
      specificationFields.querySelectorAll(".solar-conditional").forEach((field) => {
        field.hidden = isOther;
      });
    };
    panelType?.addEventListener("change", updateSolarFields);
    updateSolarFields();
  }
  if (category === "Battery") {
    const batteryType = specificationFields.querySelector('[data-spec-field="batteryType"]');
    const updateBatteryFields = () => {
      const selectedType = batteryType?.value || "";
      const isUps = selectedType === "UPS Battery";
      const isAutomotive = selectedType === "Automotive" || selectedType === "Bike Battery";
      specificationFields.querySelectorAll("[data-spec-field-wrapper]").forEach((field) => {
        const fieldName = field.dataset.specFieldWrapper;
        field.hidden = isUps && !["batteryType", "capacityAh", "voltageV"].includes(fieldName);
      });
      specificationFields.querySelectorAll(".automotive-conditional").forEach((field) => {
        field.hidden = !isAutomotive;
      });
      specificationFields.querySelectorAll("[data-spec-field-wrapper]").forEach((field) => {
        field.querySelectorAll("input, select, textarea").forEach((control) => {
          control.disabled = field.hidden;
        });
      });
    };
    batteryType?.addEventListener("change", updateBatteryFields);
    updateBatteryFields();
  }
  updateWarranty();
}

function populateSpecificationFields(values) {
  values = values || {};
  Object.entries(values).forEach(([name, value]) => {
    if (name === "dimensions") {
      Object.entries(value || {}).forEach(([part, partValue]) => {
        const field = specificationFields.querySelector(`[data-spec-field="dimensions.${part}"]`);
        if (field) field.value = partValue;
      });
      return;
    }
    const fields = specificationFields.querySelectorAll(`[data-spec-field="${name}"]`);
    fields.forEach((field) => {
      if (field.type === "checkbox") {
        field.checked = Array.isArray(value) && value.includes(field.value);
      } else {
        field.value = value;
      }
    });
  });
  setupSpecificationEvents(categorySelect.value);
}

function updateDiscountedPrice() {
  const originalPrice = Number(adminProductForm.elements.originalPrice.value);
  const discountPercentage = Number(adminProductForm.elements.discountPercentage.value);
  if (Number.isFinite(originalPrice) && Number.isFinite(discountPercentage)
    && originalPrice >= 1 && discountPercentage >= 0 && discountPercentage < 100) {
    adminProductForm.elements.price.value = Math.round(originalPrice * (1 - discountPercentage / 100));
  } else {
    adminProductForm.elements.price.value = "";
  }
}

adminProductForm.elements.originalPrice.addEventListener("input", updateDiscountedPrice);
adminProductForm.elements.discountPercentage.addEventListener("input", updateDiscountedPrice);
categorySelect.addEventListener("change", () => {
  renderSpecificationFields(categorySelect.value);
});
displayStyleSelect.addEventListener("change", () => {
  updateDisplayTypeOptions("");
});

adminProductForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const editId = adminProductForm.dataset.editId;
  const button = adminProductForm.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    const formData = new FormData(adminProductForm);
    formData.set("categorySpecifications", JSON.stringify(
      window.DBS_SPECIFICATIONS.collect(adminProductForm)
    ));
    await adminRequest(editId ? `admin/products/${encodeURIComponent(editId)}` : "admin/products", {
      method: editId ? "PATCH" : "POST",
      body: formData
    });
    adminMessage.textContent = editId ? "Product updated." : "Product added.";
    resetProductForm();
    await loadAdminProducts();
  } catch (error) {
    adminMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

cancelProductEdit.addEventListener("click", resetProductForm);

adminProducts.addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit-product]");
  const deleteButton = event.target.closest("[data-delete-product]");
  if (editButton) {
    const product = loadedProducts.find((item) => item.id === Number(editButton.dataset.editProduct));
    if (!product) return;
    adminProductForm.dataset.editId = String(product.id);
    adminProductForm.elements.name.value = product.name || product.model || "";
    adminProductForm.elements.brand.value = product.brand;
    adminProductForm.elements.model.value = product.model;
    adminProductForm.elements.sku.value = product.sku || "";
    adminProductForm.elements.category.value = product.category;
    adminProductForm.elements.type.value = product.type;
    const originalPrice = product.originalPrice || product.price;
    adminProductForm.elements.originalPrice.value = originalPrice;
    adminProductForm.elements.discountPercentage.value = product.discountPercentage
      ?? Math.round((1 - product.price / originalPrice) * 100);
    adminProductForm.elements.price.value = product.price;
    adminProductForm.elements.tag.value = product.tag;
    adminProductForm.elements.visual.value = product.visual;
    updateDisplayTypeOptions(product.displayType || product.type);
    adminProductForm.elements.warranty.value = product.warranty;
    adminProductForm.elements.stock.value = Number.isInteger(product.stock) ? product.stock : "";
    adminProductForm.elements.description.value = product.description || "";
    adminProductForm.elements.specifications.value = product.specifications || "";
    adminProductForm.elements.manufacturerName.value = product.manufacturerName || "";
    adminProductForm.elements.brandName.value = product.brandName || product.brand || "";
    adminProductForm.elements.countryOfOrigin.value = product.countryOfOrigin || "";
    adminProductForm.elements.manufacturerAddress.value = product.manufacturerAddress || "";
    adminProductForm.elements.manufacturerEmail.value = product.manufacturerEmail || "";
    adminProductForm.elements.manufacturerPhone.value = product.manufacturerPhone || "";
    adminProductForm.elements.website.value = product.website || "";
    adminProductForm.elements.manufacturerGSTIN.value = product.manufacturerGSTIN || "";
    adminProductForm.elements.customerCareDetails.value = product.customerCareDetails || "";
    adminProductForm.elements.warrantyProvider.value = product.warrantyProvider || "";
    renderSpecificationFields(product.category, product.categorySpecifications);
    populateSpecificationFields(product.categorySpecifications);
    adminProductForm.querySelector('[type="submit"]').textContent = "Update product";
    cancelProductEdit.hidden = false;
    updateDiscountedPrice();
    adminProductForm.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (deleteButton && window.confirm("Delete this product and its photo?")) {
    try {
      await adminRequest(`admin/products/${encodeURIComponent(deleteButton.dataset.deleteProduct)}`, { method: "DELETE" });
      adminMessage.textContent = "Product deleted.";
      await loadAdminProducts();
    } catch (error) {
      adminMessage.textContent = error.message;
    }
  }
});

document.querySelectorAll("[data-admin-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-tab]").forEach((item) => item.setAttribute("aria-selected", String(item === tab)));
    document.querySelectorAll("[data-admin-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.adminPanel !== tab.dataset.adminTab;
    });
    if (tab.dataset.adminTab === "orders") loadAdminOrders();
    if (tab.dataset.adminTab === "installations") loadAdminInstallations();
  });
});

document.getElementById("refreshAdmin").addEventListener("click", () => {
  const selected = document.querySelector('[data-admin-tab][aria-selected="true"]').dataset.adminTab;
  if (selected === "orders") loadAdminOrders();
  else if (selected === "installations") loadAdminInstallations();
  else loadAdminProducts();
  loadAdminOverview();
});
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

adminInstallations.addEventListener("submit", async (event) => {
  const form = event.target.closest(".admin-installation-status-form");
  if (!form) return;
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await adminRequest(`admin/installations/${encodeURIComponent(form.dataset.installationId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: new FormData(form).get("status") })
    });
    adminMessage.textContent = "Installation status updated.";
    await loadAdminInstallations();
  } catch (error) {
    adminMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

document.querySelectorAll("[data-year]").forEach((element) => { element.textContent = new Date().getFullYear(); });
renderSpecificationFields("");
updateDisplayTypeOptions("");
loadAdminProducts();
loadAdminOverview();
