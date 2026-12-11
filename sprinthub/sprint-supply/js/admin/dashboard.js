import { getCurrentUser, isAdminUser, getCustomerCount } from "../services/auth.service.js";
import { getProducts, saveProducts } from "../services/product.service.js";
import { getOrders, updateOrderStatus, ORDER_STATUSES } from "../services/order.service.js";
import { PAYMENT_LABELS } from "../services/settings.service.js";
import { storage } from "../core/storage.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";

const $ = selector => document.querySelector(selector);
const LOW_STOCK = 5;
const dateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" });

const user = getCurrentUser();
if (!user) {
  location.replace(`./login.html?next=${encodeURIComponent("./admin.html")}`);
  await new Promise(() => {}); // stop here while the browser redirects
}
if (!isAdminUser()) {
  $("#admin-denied").hidden = false;
  await new Promise(() => {}); // stop here; the access message is shown
}

let products = [];
let editingId = null;
let brands = [];
let categories = [];

function say(text, ok = false) {
  const el = $("#admin-message");
  el.textContent = text;
  el.classList.toggle("success", ok);
}

function showTab() {
  const name = location.hash === "#orders" ? "orders" : "products";
  $("#panel-products").hidden = name !== "products";
  $("#panel-orders").hidden = name !== "orders";
  document.querySelectorAll("[data-tab]").forEach(link => link.classList.toggle("is-active", link.dataset.tab === name));
}

function renderStats() {
  const orders = getOrders();
  const revenue = orders.filter(o => o.status !== "Cancelled").reduce((sum, o) => sum + o.total, 0);
  const low = products.filter(p => Number(p.stock) <= LOW_STOCK).length;
  const open = orders.filter(o => o.status === "Processing").length;
  const cards = [
    ["PRODUCTS", products.length, `${low} low or out of stock`],
    ["ORDERS", orders.length, `${open} awaiting fulfilment`],
    ["CUSTOMERS", getCustomerCount(), "Registered accounts"],
    ["REVENUE", formatPrice(revenue), "Excludes cancelled orders"]
  ];
  $("#admin-stats").innerHTML = cards.map(([label, value, note]) =>
    `<article class="stat-card"><span>${label}</span><strong>${escapeHTML(value)}</strong><small>${escapeHTML(note)}</small></article>`).join("");
}

function renderProducts() {
  $("#admin-product-list").innerHTML = products.map(product => {
    const stock = Number(product.stock);
    return `<tr>
      <td><img class="admin-thumb" src="${escapeHTML(product.image)}" alt=""></td>
      <td><strong>${escapeHTML(product.name)}</strong><br><small class="muted">${escapeHTML(product.brand)} · ${escapeHTML(product.id)}</small></td>
      <td>${escapeHTML(product.category)}</td>
      <td>${formatPrice(product.price)}</td>
      <td><span class="stock-pill ${stock === 0 ? "is-out" : stock <= LOW_STOCK ? "is-low" : ""}">${stock === 0 ? "Out of stock" : stock}</span></td>
      <td class="row-actions"><button class="text-link" data-edit="${escapeHTML(product.id)}" type="button">EDIT</button><button class="text-link danger" data-delete="${escapeHTML(product.id)}" type="button">DELETE</button></td>
    </tr>`;
  }).join("") || '<tr><td colspan="6">No products yet. Add your first product.</td></tr>';
}

function renderOrders() {
  const orders = [...getOrders()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  $("#admin-order-list").innerHTML = orders.map(order => `<tr>
    <td><a href="./order-confirmation.html?id=${encodeURIComponent(order.id)}"><strong>${escapeHTML(order.id)}</strong></a><br><small class="muted">${escapeHTML(dateFormat.format(new Date(order.createdAt)))}</small></td>
    <td>${escapeHTML(order.customer.fullName)}<br><small class="muted">${escapeHTML(order.customer.city)}, ${escapeHTML(order.customer.province)}</small></td>
    <td>${escapeHTML(PAYMENT_LABELS[order.paymentMethod]?.title || order.paymentMethod)}</td>
    <td>${formatPrice(order.total)}</td>
    <td><select class="status-select" data-order="${escapeHTML(order.id)}" aria-label="Order status">${ORDER_STATUSES.map(status =>
      `<option ${status === order.status ? "selected" : ""}>${status}</option>`).join("")}</select></td>
  </tr>`).join("") || '<tr><td colspan="5">No orders yet. Orders placed at checkout will appear here.</td></tr>';
}

function renderAll() { renderStats(); renderProducts(); renderOrders(); }

function fillSelect(select, values, selected) {
  select.innerHTML = values.map(value => `<option ${value === selected ? "selected" : ""}>${escapeHTML(value)}</option>`).join("");
}

function openForm(product) {
  const form = $("#product-form");
  editingId = product?.id || null;
  $("#dialog-title").textContent = product ? "Edit product" : "Add product";
  $("#dialog-message").textContent = "";
  fillSelect(form.brand, brands, product?.brand);
  fillSelect(form.category, categories, product?.category);
  form.name.value = product?.name || "";
  form.price.value = product?.price ?? "";
  form.stock.value = product?.stock ?? "";
  form.tag.value = product?.tag || "";
  form.image.value = product?.image || "";
  form.sizes.value = (product?.sizes || []).join(", ");
  form.colors.value = (product?.colors || []).join(", ");
  form.description.value = product?.description || "";
  $("#product-dialog").showModal();
}

function readForm(form) {
  const list = value => value.split(",").map(item => item.trim()).filter(Boolean);
  const sizes = list(form.sizes.value).map(Number);
  const price = Number(form.price.value);
  const stock = Number(form.stock.value);
  const image = form.image.value.trim();
  const colors = list(form.colors.value);
  const name = form.name.value.trim();
  const description = form.description.value.trim();
  if (name.length < 2) return { error: "Enter a product name." };
  if (!(price > 0)) return { error: "Enter a price greater than zero." };
  if (!Number.isInteger(stock) || stock < 0 || form.stock.value === "") return { error: "Stock must be a whole number, zero or more." };
  if (!/^https:\/\/\S+$/i.test(image)) return { error: "Enter an image URL that starts with https://." };
  if (!sizes.length || sizes.some(size => !(size >= 3 && size <= 16))) return { error: "Enter US sizes between 3 and 16, separated by commas." };
  if (!colors.length) return { error: "Enter at least one colorway." };
  if (description.length < 10) return { error: "Write a short description (at least 10 characters)." };
  return { value: { name, brand: form.brand.value, category: form.category.value, price, stock, tag: form.tag.value.trim().toUpperCase(), image, sizes, colors, description } };
}

function nextId() {
  const numbers = products.map(p => Number(String(p.id).replace(/\D/g, "")) || 0);
  return `ss-${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}`;
}

async function persist(next, message) {
  if (!(await saveProducts(next))) return say("Could not save changes in this browser. Check storage settings.");
  products = next;
  renderAll();
  say(message, true);
}

$("#product-form").addEventListener("submit", async event => {
  event.preventDefault();
  const result = readForm(event.target);
  if (result.error) { $("#dialog-message").textContent = result.error; return; }
  const next = editingId
    ? products.map(p => p.id === editingId ? { ...p, ...result.value } : p)
    : [...products, { id: nextId(), ...result.value }];
  $("#product-dialog").close();
  await persist(next, editingId ? "Product updated." : "Product added.");
});
$("#cancel-dialog").addEventListener("click", () => $("#product-dialog").close());
$("#add-product").addEventListener("click", () => openForm(null));

$("#admin-product-list").addEventListener("click", async event => {
  const edit = event.target.closest("[data-edit]");
  const del = event.target.closest("[data-delete]");
  if (edit) openForm(products.find(p => p.id === edit.dataset.edit));
  if (del) {
    const product = products.find(p => p.id === del.dataset.delete);
    if (product && confirm(`Delete "${product.name}"? This cannot be undone.`)) await persist(products.filter(p => p.id !== product.id), "Product deleted.");
  }
});

$("#admin-order-list").addEventListener("change", async event => {
  const select = event.target.closest("[data-order]");
  if (!select) return;
  try {
    await updateOrderStatus(select.dataset.order, select.value);
    products = await getProducts();
    say(`Order ${select.dataset.order} marked as ${select.value.toLowerCase()}.`, true);
  } catch (error) {
    say(error.message);
  }
  renderAll();
});

$("#reset-catalog").addEventListener("click", async () => {
  if (!confirm("Reset the catalog to the original products? Your product edits and current stock levels will be lost. Orders are kept.")) return;
  storage.remove("products");
  location.reload();
});

window.addEventListener("hashchange", showTab);

try {
  const [loadedProducts, brandList, categoryList] = await Promise.all([
    getProducts(),
    fetch("./data/brands.json").then(r => r.json()),
    fetch("./data/categories.json").then(r => r.json())
  ]);
  products = loadedProducts; brands = brandList; categories = categoryList;
  $("#admin-name").textContent = user.fullName.split(" ")[0];
  renderAll();
  showTab();
  $("#admin-main").hidden = false;
} catch (error) {
  console.error(error);
  $("#admin-main").hidden = false;
  say("We could not load the store data. Please refresh the page.");
}
