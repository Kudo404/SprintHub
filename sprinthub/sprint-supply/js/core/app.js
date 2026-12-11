import { getProducts } from "../services/product.service.js";
import { addToCart, getCart, getCartCount, updateCartItem, removeCartItem } from "../services/cart.service.js";
import { formatPrice, escapeHTML } from "./helpers.js";
import { storage } from "./storage.js";

const $ = selector => document.querySelector(selector);
const productGrid = $("#product-grid");
const searchInput = $("#product-search");
const productTotal = $("#product-total");
const cartCount = $("#cart-count");
let allProducts = [];

function renderProducts(products) {
  productTotal.textContent = `${String(products.length).padStart(2, "0")} PRODUCTS`;
  if (!products.length) {
    productGrid.innerHTML = '<p class="loading-message">No shoes found. Try changing your filters.</p>';
    return;
  }
  productGrid.innerHTML = products.map(product => `
    <article class="product-card">
      <div class="product-image">
        <span class="product-tag">${escapeHTML(product.tag || "RUN READY")}</span>
        <button class="wishlist-button ${isWishlisted(product.id) ? "is-saved" : ""}" data-wishlist="${escapeHTML(product.id)}" aria-label="Toggle wishlist">${isWishlisted(product.id) ? "♥" : "♡"}</button>
        <a href="./product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${escapeHTML(product.name)}">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.brand + " " + product.name)}" loading="lazy">
        </a>
      </div>
      <div class="product-info">
        <p class="product-brand">${escapeHTML(product.brand)}</p>
        <h3 class="product-name"><a href="./product.html?id=${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3>
        <div class="product-card-bottom"><span class="product-price">${formatPrice(product.price)}</span><a class="quick-view-link" href="./product.html?id=${encodeURIComponent(product.id)}">VIEW ↗</a></div>
        <a class="card-add-button" href="./product.html?id=${encodeURIComponent(product.id)}">CHOOSE SIZE <span>+</span></a>
      </div>
    </article>`).join("");
}

function isWishlisted(id) {
  return storage.get("wishlist", []).includes(id);
}
function fillSelect(selector, values, label) {
  const select = $(selector);
  values.forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  });
}
function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const brand = $("#brand-filter").value;
  const category = $("#category-filter").value;
  const size = $("#size-filter").value;
  const maxPrice = Number($("#price-filter").value || Infinity);
  const sort = $("#sort-filter").value;
  let filtered = allProducts.filter(p =>
    `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query) &&
    (!brand || p.brand === brand) &&
    (!category || p.category === category) &&
    (!size || (p.sizes || []).some(s => String(s) === size)) &&
    p.price <= maxPrice
  );
  if (sort === "price-low") filtered.sort((a,b) => a.price - b.price);
  if (sort === "price-high") filtered.sort((a,b) => b.price - a.price);
  if (sort === "name") filtered.sort((a,b) => a.name.localeCompare(b.name));
  renderProducts(filtered);
}
function updateHeaderCart() {
  cartCount.textContent = getCartCount();
}
function openDrawer() {
  renderDrawer();
  $("#cart-drawer").classList.add("is-open");
  $("#drawer-backdrop").classList.add("is-visible");
  $("#cart-drawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
}
function closeDrawer() {
  $("#cart-drawer").classList.remove("is-open");
  $("#drawer-backdrop").classList.remove("is-visible");
  $("#cart-drawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
}
function renderDrawer() {
  const cart = getCart();
  const rows = cart.map(item => {
    const p = allProducts.find(product => product.id === item.productId);
    if (!p) return "";
    return `<div class="drawer-item">
      <img src="${escapeHTML(p.image)}" alt="">
      <div class="drawer-item-info"><strong>${escapeHTML(p.name)}</strong><small>${escapeHTML(p.brand)} · US ${escapeHTML(item.size)} · ${escapeHTML(item.color)}</small>
      <div class="drawer-quantity"><button data-qty="-1" data-id="${p.id}" data-size="${item.size}" data-color="${escapeHTML(item.color)}">−</button><span>${item.quantity}</span><button data-qty="1" data-id="${p.id}" data-size="${item.size}" data-color="${escapeHTML(item.color)}">+</button><button class="remove-item" data-remove="${p.id}" data-size="${item.size}" data-color="${escapeHTML(item.color)}">Remove</button></div></div>
      <b>${formatPrice(p.price * item.quantity)}</b></div>`;
  }).join("");
  $("#drawer-items").innerHTML = rows || '<div class="empty-cart"><span>♧</span><h3>Your bag is taking a breather.</h3><p>Add a pair to get moving.</p><button class="button button-primary" id="drawer-continue">CONTINUE SHOPPING</button></div>';
  const subtotal = cart.reduce((sum,item) => {
    const p = allProducts.find(product => product.id === item.productId);
    return sum + (p ? p.price * item.quantity : 0);
  }, 0);
  $("#drawer-subtotal").textContent = formatPrice(subtotal);
  $("#drawer-continue")?.addEventListener("click", closeDrawer);
}
function toggleWishlist(id) {
  const wishlist = storage.get("wishlist", []);
  const next = wishlist.includes(id) ? wishlist.filter(x => x !== id) : [...wishlist, id];
  storage.set("wishlist", next);
  applyFilters();
}

async function init() {
  $("#current-year").textContent = new Date().getFullYear();
  updateHeaderCart();
  const savedTheme = storage.get("theme", "light");
  applyTheme(savedTheme);
  try {
    allProducts = await getProducts();
    fillSelect("#brand-filter", [...new Set(allProducts.map(p => p.brand))].sort());
    fillSelect("#category-filter", [...new Set(allProducts.map(p => p.category))].sort());
    fillSelect("#size-filter", [...new Set(allProducts.flatMap(p => p.sizes || []))].sort((a,b) => Number(a)-Number(b)));
    applyFilters();
  } catch (error) {
    console.error(error);
    productGrid.innerHTML = '<p class="loading-message">Catalog unavailable. Please run the site through a local web server.</p>';
  }

  [searchInput, $("#brand-filter"), $("#category-filter"), $("#size-filter"), $("#price-filter"), $("#sort-filter")]
    .forEach(control => control?.addEventListener(control === searchInput ? "input" : "change", applyFilters));
  $("#clear-filters")?.addEventListener("click", () => {
    searchInput.value = "";
    ["#brand-filter","#category-filter","#size-filter","#price-filter"].forEach(id => $(id).value = "");
    $("#sort-filter").value = "featured";
    applyFilters();
  });
  productGrid?.addEventListener("click", event => {
    const wish = event.target.closest("[data-wishlist]");
    if (wish) { event.preventDefault(); toggleWishlist(wish.dataset.wishlist); }
  });
  $("#open-cart")?.addEventListener("click", openDrawer);
  $("#close-cart")?.addEventListener("click", closeDrawer);
  $("#drawer-backdrop")?.addEventListener("click", closeDrawer);
  $("#drawer-items")?.addEventListener("click", event => {
    const qty = event.target.closest("[data-qty]");
    const remove = event.target.closest("[data-remove]");
    if (qty) {
      const item = getCart().find(i => i.productId === qty.dataset.id && String(i.size) === qty.dataset.size && i.color === qty.dataset.color);
      if (item) {
        if (item.quantity + Number(qty.dataset.qty) <= 0) removeCartItem(item.productId,item.size,item.color);
        else updateCartItem(item.productId,item.size,item.color,item.quantity + Number(qty.dataset.qty));
      }
    } else if (remove) removeCartItem(remove.dataset.remove,remove.dataset.size,remove.dataset.color);
    updateHeaderCart(); renderDrawer();
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeDrawer(); });
  $("#theme-toggle")?.addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
  $("#menu-toggle")?.addEventListener("click", () => $(".main-nav")?.classList.toggle("is-open"));
  $(".main-nav")?.addEventListener("click", event => { if (event.target.closest("a")) $(".main-nav").classList.remove("is-open"); });
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  storage.set("theme", theme);
  const button = $("#theme-toggle");
  if (button) button.textContent = theme === "dark" ? "☾" : "☼";
}
init();
