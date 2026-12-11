import { getCurrentUser, logoutUser, updateProfile, changePassword } from "../services/auth.service.js";
import { getOrdersForUser } from "../services/order.service.js";
import { getProducts } from "../services/product.service.js";
import { storage } from "../core/storage.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";

const user = getCurrentUser();
if (!user) {
  location.replace(`./login.html?next=${encodeURIComponent("./account.html" + location.hash)}`);
  await new Promise(() => {}); // stop here while the browser redirects
}

const main = document.querySelector("#account-main");
const panels = { orders: "#panel-orders", wishlist: "#panel-wishlist", profile: "#panel-profile" };
const dateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short" });

function showTab() {
  const name = location.hash.slice(1) in panels ? location.hash.slice(1) : "orders";
  Object.entries(panels).forEach(([key, selector]) => document.querySelector(selector).hidden = key !== name);
  document.querySelectorAll("[data-tab]").forEach(link => link.classList.toggle("is-active", link.dataset.tab === name));
}

function renderOrders() {
  const orders = getOrdersForUser(user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  document.querySelector("#panel-orders").innerHTML = !orders.length
    ? '<div class="empty-cart"><span>♧</span><h2>No orders yet.</h2><p>Orders you place while signed in will appear here.</p><a class="button button-primary" href="./index.html#shop">START SHOPPING ↗</a></div>'
    : orders.map(order => `
      <article class="order-card">
        <div class="order-card-head">
          <div><strong>${escapeHTML(order.id)}</strong><small>${escapeHTML(dateFormat.format(new Date(order.createdAt)))}</small></div>
          <span class="status-badge status-${escapeHTML(order.status.toLowerCase())}">${escapeHTML(order.status)}</span>
        </div>
        <div class="order-card-items">${order.lines.map(line => `<span>${escapeHTML(line.name)} · US ${escapeHTML(line.size)} × ${line.quantity}</span>`).join("")}</div>
        <div class="order-card-foot"><strong>${formatPrice(order.total)}</strong><a class="text-link" href="./order-confirmation.html?id=${encodeURIComponent(order.id)}">VIEW DETAILS <span>→</span></a></div>
      </article>`).join("");
}

async function renderWishlist() {
  const products = await getProducts();
  const saved = storage.get("wishlist", []).map(id => products.find(p => p.id === id)).filter(Boolean);
  document.querySelector("#panel-wishlist").innerHTML = !saved.length
    ? '<div class="empty-cart"><span>♡</span><h2>Your wishlist is empty.</h2><p>Tap the heart on any shoe to save it for later.</p><a class="button button-primary" href="./index.html#shop">BROWSE SHOES ↗</a></div>'
    : saved.map(product => `
      <article class="wish-row">
        <img src="${escapeHTML(product.image)}" alt="">
        <div><p class="product-brand">${escapeHTML(product.brand)}</p><h3><a href="./product.html?id=${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3><strong>${formatPrice(product.price)}</strong></div>
        <div class="wish-actions"><a class="button button-primary" href="./product.html?id=${encodeURIComponent(product.id)}">VIEW</a><button class="text-link" data-unsave="${escapeHTML(product.id)}" type="button">REMOVE</button></div>
      </article>`).join("");
}

function renderProfile(current) {
  document.querySelector("#greeting-name").textContent = current.fullName.split(" ")[0];
  document.querySelector("#panel-profile").innerHTML = `
    <div class="profile-grid">
      <form id="profile-form" class="profile-card" novalidate>
        <h2>Profile</h2>
        <div class="field"><label for="p-name">FULL NAME</label><input id="p-name" name="fullName" maxlength="80" value="${escapeHTML(current.fullName)}"></div>
        <div class="field"><label for="p-email">EMAIL ADDRESS</label><input id="p-email" value="${escapeHTML(current.email)}" disabled></div>
        <p class="profile-meta">Member since ${escapeHTML(new Intl.DateTimeFormat("en-PH", { dateStyle: "long" }).format(new Date(current.createdAt)))}</p>
        <p class="form-message" data-message role="alert" aria-live="polite"></p>
        <button class="button button-primary" type="submit">SAVE CHANGES</button>
      </form>
      <form id="password-form" class="profile-card" novalidate>
        <h2>Change password</h2>
        <div class="field"><label for="p-current">CURRENT PASSWORD</label><input id="p-current" name="current" type="password" autocomplete="current-password"></div>
        <div class="field"><label for="p-new">NEW PASSWORD</label><input id="p-new" name="next" type="password" autocomplete="new-password" placeholder="At least 8 characters"></div>
        <div class="field"><label for="p-confirm">CONFIRM NEW PASSWORD</label><input id="p-confirm" name="confirm" type="password" autocomplete="new-password"></div>
        <p class="form-message" data-message role="alert" aria-live="polite"></p>
        <button class="button button-primary" type="submit">UPDATE PASSWORD</button>
      </form>
    </div>
    <button class="text-link auth-signout" id="sign-out" type="button">SIGN OUT</button>`;
}

function setMessage(form, text, ok = false) {
  const el = form.querySelector("[data-message]");
  el.textContent = text;
  el.classList.toggle("success", ok);
}

document.addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === "profile-form") {
    try {
      const updated = updateProfile({ fullName: form.fullName.value });
      renderProfile(updated);
      setMessage(document.querySelector("#profile-form"), "Your profile has been updated.", true);
    } catch (error) { setMessage(form, error.message); }
  }
  if (form.id === "password-form") {
    if (form.next.value !== form.confirm.value) return setMessage(form, "Your new passwords do not match.");
    try {
      await changePassword(form.current.value, form.next.value);
      form.reset();
      setMessage(form, "Your password has been changed.", true);
    } catch (error) { setMessage(form, error.message); }
  }
});

document.addEventListener("click", async event => {
  if (event.target.closest("#sign-out")) { logoutUser(); location.href = "./index.html"; }
  const unsave = event.target.closest("[data-unsave]");
  if (unsave) {
    storage.set("wishlist", storage.get("wishlist", []).filter(id => id !== unsave.dataset.unsave));
    await renderWishlist();
  }
});

window.addEventListener("hashchange", showTab);
renderProfile(user);
renderOrders();
await renderWishlist();
showTab();
main.hidden = false;
