import { getCart, updateCartItem, removeCartItem } from "../services/cart.service.js";
import { buildCartLines } from "../services/order.service.js";
import { getSettings, calculateShipping } from "../services/settings.service.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";

const root = document.querySelector("#cart-page-content");
let settings;

function lineAttrs(item) {
  return `data-id="${escapeHTML(item.productId)}" data-size="${escapeHTML(item.size)}" data-color="${escapeHTML(item.color)}"`;
}

function emptyState() {
  root.innerHTML = `<div class="empty-cart"><span>♧</span><h2>Your bag is empty.</h2><p>There is a whole lineup waiting for you.</p><a class="button button-primary" href="./index.html#shop">EXPLORE RUNNING SHOES ↗</a></div>`;
}

async function render() {
  const lines = await buildCartLines();
  // Drop items whose product no longer exists so they never linger in the bag.
  const validIds = new Set(lines.map(({ item }) => item.productId));
  getCart().filter(item => !validIds.has(item.productId)).forEach(item => removeCartItem(item.productId, item.size, item.color));
  if (!lines.length) return emptyState();

  const subtotal = lines.reduce((sum, { item, product }) => sum + product.price * item.quantity, 0);
  const shipping = calculateShipping(subtotal, settings);
  const remaining = settings.shippingFreeThreshold - subtotal;

  root.innerHTML = `<div class="cart-layout">
    <section class="cart-lines">${lines.map(({ item, product }) => `
      <article class="cart-line">
        <img src="${escapeHTML(product.image)}" alt="">
        <div>
          <p>${escapeHTML(product.brand)}</p>
          <h3>${escapeHTML(product.name)}</h3>
          <p>US ${escapeHTML(item.size)} · ${escapeHTML(item.color)}</p>
          <div class="line-controls">
            <button ${lineAttrs(item)} data-change="-1" aria-label="Decrease quantity">−</button>
            <span>${item.quantity}</span>
            <button ${lineAttrs(item)} data-change="1" aria-label="Increase quantity" ${item.quantity >= Number(product.stock) ? "disabled" : ""}>+</button>
            <button class="remove-line" ${lineAttrs(item)} data-remove="1">REMOVE</button>
          </div>
          ${item.quantity >= Number(product.stock) ? `<p class="stock-note">Maximum available: ${Number(product.stock)}</p>` : ""}
        </div>
        <strong>${formatPrice(product.price * item.quantity)}</strong>
      </article>`).join("")}
    </section>
    <aside class="order-summary">
      <p class="eyebrow">ORDER SUMMARY</p>
      <h2>Almost yours.</h2>
      <div class="summary-row"><span>Subtotal</span><strong>${formatPrice(subtotal)}</strong></div>
      <div class="summary-row"><span>Shipping</span><strong>${shipping === 0 ? "FREE" : formatPrice(shipping)}</strong></div>
      <div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(subtotal + shipping)}</strong></div>
      ${remaining > 0 ? `<p class="summary-note">Add ${formatPrice(remaining)} more to get free shipping.</p>` : `<p class="summary-note">You qualify for free shipping.</p>`}
      <a class="button button-primary summary-checkout" href="./checkout.html">CONTINUE TO CHECKOUT ↗</a>
    </aside>
  </div>`;
}

root.addEventListener("click", async event => {
  const button = event.target.closest("button[data-id]");
  if (!button || button.disabled) return;
  const { id, size, color } = button.dataset;
  const item = getCart().find(i => i.productId === id && String(i.size) === size && i.color === color);
  if (!item) return;
  if (button.dataset.remove) removeCartItem(id, size, color);
  else {
    const next = item.quantity + Number(button.dataset.change);
    if (next < 1) removeCartItem(id, size, color);
    else updateCartItem(id, size, color, next);
  }
  await render();
});

try {
  settings = await getSettings();
  await render();
} catch (error) {
  console.error(error);
  root.innerHTML = '<p class="loading-message">We could not load your bag. Please refresh the page.</p>';
}
