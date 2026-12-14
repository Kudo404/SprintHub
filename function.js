// Changes made in the admin dashboard replace the list from products.js
try {
  const saved = JSON.parse(localStorage.getItem("sprintHub.products"));
  if (Array.isArray(saved)) PRODUCTS.splice(0, PRODUCTS.length, ...saved);
} catch {}
const CATALOG = [...PRODUCTS];   // unshuffled copy for the dashboard

// Mix the brands: a new order every time the page loads
for (let i = PRODUCTS.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [PRODUCTS[i], PRODUCTS[j]] = [PRODUCTS[j], PRODUCTS[i]];
}

/* ===== HELPERS ===== */
const $ = id => document.getElementById(id);
const peso = n => "₱" + n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

let cart = {};          // { "productIndex|size": quantity }
let checkoutItems = {}; // what is being bought right now
let fromCart = false;

/* ===== MARQUEE ===== */
// Two identical halves, so sliding by -50% loops with no jump
const half = [...BRANDS, ...BRANDS].map(b => `<span>${esc(b)}</span>`).join("");
$("marqueeTrack").innerHTML =
  `<div class="marquee-group">${half}</div><div class="marquee-group" aria-hidden="true">${half}</div>`;

/* ===== PRODUCTS ===== */
let activeBrand = "All";
let query = "";
const matches = (p, text) => `${p.name} ${p.brand}`.toLowerCase().includes(text.trim().toLowerCase());

function renderProducts(brand = activeBrand) {
  activeBrand = brand;
  $("filters").innerHTML = ["All", ...BRANDS].map(b =>
    `<button class="chip ${b === brand ? "on" : ""}" data-brand="${esc(b)}">${esc(b)}</button>`).join("");

  if (!PRODUCTS.length) {
    $("products").innerHTML = Array(4).fill(
      `<article class="card glass empty-card">
         <div class="card-img">+</div>
         <p>Your product here</p>
       </article>`).join("");
    return;
  }

  const cards = PRODUCTS
    .map((p, i) => ({ ...p, i }))
    .filter(p => (brand === "All" || p.brand === brand) && matches(p, query))
    .map(p => `
      <article class="card glass">
        <button class="card-img" data-view="${p.i}" aria-label="View details of ${esc(p.name)}">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">
          ${p.badge ? `<span class="tag">${esc(p.badge)}</span>` : ""}
          <span class="view-hint">View details</span>
        </button>
        <small class="muted">${esc(p.brand)}</small>
        <h3>${esc(p.name)}</h3>
        <strong class="price">${peso(p.price)}</strong>
        <div class="card-actions">
          <button class="btn btn-glass" data-add="${p.i}">Add to cart</button>
          <button class="btn btn-primary" data-buy="${p.i}">Buy now</button>
        </div>
      </article>`);

  $("products").innerHTML = cards.join("") || `<p class="muted">No shoes found. Try another name or brand.</p>`;
}

$("filters").addEventListener("click", e => {
  const chip = e.target.closest("[data-brand]");
  if (chip) renderProducts(chip.dataset.brand);
});

// The same shoe in two sizes is two separate cart lines
function parseKey(key) {
  const [i, size] = key.split("|");
  return { i, size, p: PRODUCTS[i] };
}

function addToCart(i, size) {
  const key = `${i}|${size}`;
  cart[key] = (cart[key] || 0) + 1;
  renderCart();
  toast(`Added ${PRODUCTS[i].name} (${size}) to cart`);
}

$("products").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  const { view, add, buy } = button.dataset;
  if (view !== undefined) openDetails(view);
  if (add !== undefined) openDetails(add);
  if (buy !== undefined) openDetails(buy);
});

/* ===== PRODUCT DETAILS ===== */
let pickedSize = "";

function openDetails(i, size = "") {
  const p = PRODUCTS[i];
  pickedSize = size;
  $("detail").innerHTML = `
    <div class="detail">
      <div class="detail-img"><img src="${esc(p.image)}" alt="${esc(p.name)}"></div>
      <div class="detail-info">
        <small class="muted">${esc(p.brand)}</small>
        <h3>${esc(p.name)}</h3>
        <strong class="detail-price">${peso(p.price)}</strong>
        ${p.description ? `<p>${esc(p.description)}</p>` : ""}
        <fieldset class="sizes">
          <legend>Select size</legend>
          ${(p.sizes || DEFAULT_SIZES).map(s =>
            `<button type="button" data-size="${esc(s)}" aria-pressed="${s === size}">${esc(s)}</button>`).join("")}
        </fieldset>
        <p class="size-warning" id="sizeWarning" role="alert" hidden>Please select a size first.</p>
        <ul>
          <li>${p.price > FREE_SHIPPING_OVER ? "Free shipping" : `Shipping ${peso(SHIPPING_FEE)}`}</li>
          <li>Cash on delivery, GCash or Maya</li>
        </ul>
        <div class="card-actions">
          <button class="btn btn-glass" data-add="${i}">Add to cart</button>
          <button class="btn btn-primary" data-buy="${i}">Buy now</button>
        </div>
      </div>
    </div>`;
  $("detailDialog").showModal();
}

$("detail").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  const { size, add, buy } = button.dataset;

  if (size !== undefined) {
    pickedSize = size;
    $("detail").querySelectorAll("[data-size]").forEach(b => b.setAttribute("aria-pressed", b === button));
    $("sizeWarning").hidden = true;
    return;
  }
  if (!pickedSize) { $("sizeWarning").hidden = false; toast("Please select a size first", "error"); return; }

  $("detailDialog").close();
  if (add !== undefined) addToCart(add, pickedSize);
  if (buy !== undefined) openCheckout({ [`${buy}|${pickedSize}`]: 1 }, false);
});

/* ===== CAROUSEL ===== */
// Shows your products. Until you add some, it shows three placeholders.
const slides = PRODUCTS.length ? PRODUCTS : [1, 2, 3].map(n => ({ name: `Your shoe ${n}` }));
let current = 0, timer;

$("slides").innerHTML = slides.map((p, i) => `
  <figure class="slide">
    <span class="slide-word" aria-hidden="true">${esc(p.brand || "")}</span>
    <div class="slide-img">${p.image
      ? `<button class="shot" data-view="${i}" aria-label="View details of ${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}"></button>`
      : `<span class="hero-placeholder">Product photo</span>`}</div>
    <figcaption>
      <span><small class="muted">${esc(p.brand || "Brand")}</small><b>${esc(p.name)}</b></span>
      ${p.price !== undefined
        ? `<span class="slide-buy"><strong>${peso(p.price)}</strong><button class="btn btn-primary" data-slide="${i}">BUY NOW</button></span>`
        : ""}
    </figcaption>
  </figure>`).join("");

// Say which file is missing instead of showing a broken icon
$("slides").querySelectorAll("img").forEach(img => img.addEventListener("error", () => {
  const note = document.createElement("span");
  note.className = "hero-placeholder";
  note.textContent = `Image not found: ${img.getAttribute("src")}`;
  img.replaceWith(note);
}));

if (slides.length < 2) $("prevBtn").hidden = $("nextBtn").hidden = true;

function goTo(i) {
  current = (i + slides.length) % slides.length;
  $("slides").style.transform = `translateX(-${current * 100}%)`;
  [...$("slides").children].forEach((s, n) => { s.classList.toggle("on", n === current); s.inert = n !== current; });
}

function play() {
  clearInterval(timer);
  if (slides.length > 1) timer = setInterval(() => goTo(current + 1), 3000);
}
const jump = i => { goTo(i); play(); };

$("prevBtn").addEventListener("click", () => jump(current - 1));
$("nextBtn").addEventListener("click", () => jump(current + 1));
$("slides").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  const { view, slide } = button.dataset;
  if (view !== undefined) openDetails(view);
  if (slide !== undefined) openDetails(slide);
});

// Swipe on phones
const carousel = $("carousel");
let startX = 0;
carousel.addEventListener("touchstart", e => { startX = e.touches[0].clientX; }, { passive: true });
carousel.addEventListener("touchend", e => {
  const moved = e.changedTouches[0].clientX - startX;
  if (Math.abs(moved) > 40) jump(current + (moved < 0 ? 1 : -1));
});

/* ===== SEARCH ===== */
function showResults() {
  const found = PRODUCTS.map((p, i) => ({ ...p, i })).filter(p => matches(p, query)).slice(0, 5);
  $("results").hidden = !query.trim();
  $("results").innerHTML = found.map(p => `
    <button type="button" data-result="${p.i}">
      <span><b>${esc(p.name)}</b><small class="muted">${esc(p.brand)}</small></span>
      <strong>${peso(p.price)}</strong>
    </button>`).join("") || `<p class="muted">No shoes found.</p>`;
}

function showInShop() {
  $("results").hidden = true;
  renderProducts("All");
  $("shop").scrollIntoView();
}

$("search").addEventListener("input", e => { query = e.target.value; showResults(); renderProducts("All"); });
$("search").addEventListener("focus", showResults);
$("searchForm").addEventListener("submit", e => { e.preventDefault(); showInShop(); });
$("results").addEventListener("click", e => {
  const hit = e.target.closest("[data-result]");
  if (!hit) return;
  query = $("search").value = PRODUCTS[hit.dataset.result].name;
  showInShop();
});
document.addEventListener("click", e => { if (!$("searchForm").contains(e.target)) $("results").hidden = true; });
$("searchForm").addEventListener("keydown", e => { if (e.key === "Escape") $("results").hidden = true; });

/* ===== CART ===== */
const subtotalOf = items => Object.entries(items).reduce((sum, [key, q]) => sum + parseKey(key).p.price * q, 0);

function renderCart() {
  const entries = Object.entries(cart);
  const count = entries.reduce((sum, [, q]) => sum + q, 0);
  $("cartCount").textContent = count;
  $("cartCount").hidden = count === 0;
  $("cartItems").innerHTML = entries.map(([key, q]) => {
    const { i, size, p } = parseKey(key);
    return `
    <div class="item">
      <button class="thumb" data-view="${i}" data-picked="${esc(size)}" aria-label="View details of ${esc(p.name)}"><img src="${esc(p.image)}" alt=""></button>
      <div class="item-info">
        <b>${esc(p.name)}</b>
        <small class="muted">${esc(p.brand)} · ${peso(p.price)} each</small>
        <span class="size-tag">Size ${esc(size)}</span>
        <span class="qty">
          <button data-key="${esc(key)}" data-step="-1" aria-label="Less">−</button>${q}
          <button data-key="${esc(key)}" data-step="1" aria-label="More">+</button>
        </span>
      </div>
      <div class="item-end">
        <button class="remove" data-remove="${esc(key)}" aria-label="Remove ${esc(p.name)}">Remove</button>
        <strong>${peso(p.price * q)}</strong>
      </div>
    </div>`;
  }).join("") || `<p class="empty">Your cart is empty.</p>`;

  const subtotal = subtotalOf(cart);
  $("cartHeading").textContent = count ? `(${count})` : "";
  $("cartSubtotal").textContent = peso(subtotal);
  $("checkoutBtn").disabled = count === 0;
  $("shipNote").hidden = $("shipBar").hidden = count === 0;
  $("shipNote").textContent = subtotal > FREE_SHIPPING_OVER
    ? "✓ You get free shipping"
    : `Free shipping on orders over ${peso(FREE_SHIPPING_OVER)}`;
  $("shipBar").firstElementChild.style.width = Math.min(100, subtotal / FREE_SHIPPING_OVER * 100) + "%";
}

$("cartItems").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  const { key, step, remove, view, picked } = button.dataset;
  if (view !== undefined) { $("cartDialog").close(); openDetails(view, picked); return; }
  const line = remove ?? key;
  if (line === undefined) return;
  const { p, size } = parseKey(line);
  const next = remove !== undefined ? 0 : cart[line] + Number(step);
  if (next > 0) {
    cart[line] = next;
    renderCart();
    return toast(`${p.name} (${size}): quantity is now ${next}`);
  }
  ask("Remove from cart?", `${p.name} (${size})`, "Remove").then(yes => {
    if (!yes) return;
    delete cart[line];
    renderCart();
    toast(`Removed ${p.name} from cart`, "info");
  });
});

/* ===== ACCOUNT ===== */
let user = null;
let pending = null;   // checkout to resume after logging in
let authMode = "login";

// Signing up with this email creates the one admin account. Change it to yours.
const ADMIN_EMAIL = "admin@sprinthub.com";

/* ----- JSON storage: everything is saved as JSON text in this browser ----- */
const DB = { users: "sprintHub.users", orders: "sprintHub.orders", payments: "sprintHub.payments", session: "sprintHub.session", products: "sprintHub.products" };

// Unlike load() and save(), these report problems, so an order is never silently lost
function readRows(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { throw new Error("Saved data could not be read. Check your browser's storage settings."); }
}
function writeRows(key, rows) {
  try { localStorage.setItem(key, JSON.stringify(rows)); }
  catch { throw new Error("Could not save. Your browser's storage is full or blocked."); }
}

// Passwords are saved scrambled (hashed), never as typed
const toHex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
const randomId = () => toHex(crypto.getRandomValues(new Uint8Array(8)));
async function hashPassword(password, salt) {
  const encode = text => new TextEncoder().encode(text);
  const key = await crypto.subtle.importKey("raw", encode(password), "PBKDF2", false, ["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encode(salt), iterations: 100000 }, key, 256));
}

const currentUser = () => readRows(DB.users).find(u => u.id === load(DB.session, null)) || null;
const publicUser = u => u && { name: u.name, email: u.email, role: u.role || "customer" };
function requireUser() {
  const found = currentUser();
  if (!found) throw Object.assign(new Error("Please log in first."), { status: 401 });
  return found;
}

async function signUp({ name, email, password }) {
  name = name.trim();
  email = email.trim().toLowerCase();
  if (!name) throw new Error("Please enter your name.");
  if (password.length < 8) throw new Error("Password needs at least 8 characters.");
  const salt = randomId();
  const passwordHash = await hashPassword(password, salt);
  const users = readRows(DB.users);
  if (users.some(u => u.email === email)) throw new Error("That email already has an account.");
  const account = { id: randomId(), name, email, role: email === ADMIN_EMAIL.toLowerCase() && !users.some(u => u.role === "admin") ? "admin" : "customer", salt, passwordHash, createdAt: new Date().toISOString() };
  writeRows(DB.users, [...users, account]);
  writeRows(DB.session, account.id);
  return publicUser(account);
}

async function logIn({ email, password }) {
  const account = readRows(DB.users).find(u => u.email === email.trim().toLowerCase());
  if (!account || await hashPassword(password, account.salt) !== account.passwordHash)
    throw new Error("Wrong email or password.");
  writeRows(DB.session, account.id);
  return publicUser(account);
}

const logOut = () => localStorage.removeItem(DB.session);
const myOrders = () => { const { id } = requireUser(); return readRows(DB.orders).filter(o => o.userId === id).reverse(); };

function placeOrder({ fullName, address, contact, payment }, cartItems) {
  const account = requireUser();
  const delivery = { fullName: fullName.trim(), address: address.trim(), contact: contact.trim() };
  if (!delivery.fullName || !delivery.address || !delivery.contact) throw new Error("Please fill in all delivery details.");
  const items = Object.entries(cartItems).map(([key, qty]) => {
    const { size, p } = parseKey(key);
    return { name: p.name, brand: p.brand, image: p.image, size, qty, price: p.price };
  });
  if (!items.length) throw new Error("Your order is empty.");
  const subtotal = subtotalOf(cartItems);
  const shipping = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
  const createdAt = new Date().toISOString();
  const order = { id: "SH-" + randomId().slice(0, 8).toUpperCase(), userId: account.id, items, subtotal, shipping, total: subtotal + shipping, payment, delivery, status: "Pending", createdAt };
  // No money is taken here: every payment starts as "pending"
  const record = { id: randomId(), orderId: order.id, userId: account.id, method: payment, amount: order.total, status: "pending", createdAt };
  const orders = readRows(DB.orders), payments = readRows(DB.payments);
  writeRows(DB.orders, [...orders, order]);
  writeRows(DB.payments, [...payments, record]);
  return order;
}

// Saves a copy of the logged-in shopper's records as a real .json file
function downloadData() {
  const account = requireUser();
  const mine = key => readRows(key).filter(row => row.userId === account.id);
  const data = { account: { ...publicUser(account), createdAt: account.createdAt }, orders: mine(DB.orders), payments: mine(DB.payments) };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = "sprint-hub-data.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function setUser(next) {
  user = next;
  $("initial").hidden = !user;
  $("initial").textContent = user ? user.name[0].toUpperCase() : "";
  $("accountBtn").title = user ? user.name : "Log in / Sign up";
  $("accountBtn").setAttribute("aria-label", user ? `Account of ${user.name}` : "Log in or sign up");
}

function setMode(mode) {
  authMode = mode;
  const signup = mode === "signup";
  const form = $("authForm");
  $("nameField").hidden = !signup;
  form.elements.name.disabled = !signup;
  form.elements.password.autocomplete = signup ? "new-password" : "current-password";
  form.elements.password.minLength = signup ? 8 : 0;
  $("authTitle").textContent = signup ? "Create account" : "Log in";
  $("authSubmit").textContent = signup ? "SIGN UP" : "LOG IN";
  $("authError").textContent = "";
  document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("on", b.dataset.mode === mode));
}

function openAuth(note = "") {
  setMode("login");
  $("authNote").textContent = note;
  $("authDialog").showModal();
}

document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));

$("authForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  $("authSubmit").disabled = true;
  try {
    const action = authMode === "signup" ? signUp : logIn;
    setUser(await action(Object.fromEntries(new FormData(form))));
    form.reset();
    // the admin goes straight to the dashboard
    if (user.role === "admin") {
      sessionStorage.setItem("sprintHub.welcome", `Welcome, ${user.name}!`);
      location.href = "admin.html";
      return;
    }
    const resume = pending;
    $("authDialog").close();
    toast(action === signUp ? `Account created. Welcome, ${user.name}!` : `Logged in. Welcome back, ${user.name}!`);
    if (resume) openCheckout(...resume);
  } catch (error) {
    $("authError").textContent = error.message;
    toast(error.message, "error");
  }
  $("authSubmit").disabled = false;
});

// closing the box cancels the waiting checkout
$("authDialog").addEventListener("close", () => { pending = null; });

$("accountBtn").addEventListener("click", () => {
  if (!user) return openAuth();
  $("accountName").textContent = user.name;
  $("accountEmail").textContent = user.email;
  $("adminBtn").hidden = user.role !== "admin";
  $("accountDialog").showModal();
});

$("logoutBtn").addEventListener("click", async () => {
  if (!await ask("Log out?", "Your cart will be emptied.", "Log out")) return;
  logOut();
  setUser(null);
  cart = {};
  renderCart();
  $("accountDialog").close();
  toast("You are logged out", "info");
});

$("downloadBtn").addEventListener("click", () => {
  try { downloadData(); toast("Your data was downloaded"); } catch (error) { toast(error.message, "error"); }
});

/* ===== CHECKOUT ===== */
function openCheckout(items, isCart) {
  if (!user) {
    openAuth("Please log in or sign up to check out.");
    pending = [{ ...items }, isCart];
    return;
  }
  $("checkoutError").textContent = "";
  $("checkoutForm").elements.fullName.value ||= user.name;
  checkoutItems = { ...items };
  fromCart = isCart;
  const subtotal = subtotalOf(items);
  const fee = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
  $("summaryItems").textContent = Object.entries(items).map(([key, q]) => {
    const { size, p } = parseKey(key);
    return `${p.name}, size ${size} (x${q})`;
  }).join("; ");
  $("summaryShipping").textContent = fee ? peso(fee) : "Free";
  $("summaryTotal").textContent = peso(subtotal + fee);
  $("checkoutDialog").showModal();
}

$("checkoutBtn").addEventListener("click", () => {
  $("cartDialog").close();
  openCheckout(cart, true);
});

$("checkoutForm").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  $("confirmBtn").disabled = true;   // stops double orders
  try {
    const order = placeOrder(Object.fromEntries(new FormData(form)), checkoutItems);
    if (fromCart) { cart = {}; renderCart(); }
    form.reset();
    $("checkoutDialog").close();
    $("doneText").textContent = `Order ${order.id} · ${peso(order.total)} · ${order.payment}. You can follow it in Order History.`;
    $("doneDialog").showModal();
    toast(`Order ${order.id} placed`);
  } catch (error) {
    if (error.status === 401) {
      const resume = [checkoutItems, fromCart];
      setUser(null);
      $("checkoutDialog").close();
      openCheckout(...resume);
    } else {
      $("checkoutError").textContent = error.message;
      toast(error.message, "error");
    }
  }
  $("confirmBtn").disabled = false;
});

/* ===== ORDERS ===== */
$("ordersBtn").addEventListener("click", () => {
  if (!user) return openAuth("Log in to see your order history.");
  let orders;
  try { orders = myOrders(); }
  catch (error) {
    if (error.status !== 401) return toast(error.message, "error");
    setUser(null);
    return openAuth("Please log in again.");
  }
  $("ordersList").innerHTML = orders.map(o => `
    <article class="order">
      <header>
        <span><b>${esc(o.id)}</b> <span class="size-tag">${esc(o.status || "Pending")}</span> <span class="size-tag">${readRows(DB.payments).find(p => p.orderId === o.id)?.status === "paid" ? "✓ Paid" : "Unpaid"}</span><br><small class="muted">${new Date(o.createdAt).toLocaleString("en-PH")}</small></span>
        <strong>${peso(o.total)}</strong>
      </header>
      ${o.items.map(i => `
        <div class="order-line">
          <span class="thumb"><img src="${esc(i.image)}" alt="${esc(i.name)}"></span>
          <span><b>${esc(i.name)}</b><br><small class="muted">Size ${esc(i.size)} · Qty ${i.qty} · ${peso(i.price)} each</small></span>
        </div>`).join("")}
      <small class="muted">${esc(o.payment)} · ${o.shipping ? `Shipping ${peso(o.shipping)}` : "Free shipping"}<br>${esc(o.delivery.address)}</small>
      <button type="button" class="btn btn-primary full" data-track="${esc(o.id)}">TRACK ORDER</button>
    </article>`).join("") || `<p class="empty">No orders yet.</p>`;
  $("ordersDialog").showModal();
});

/* ===== TRACK ORDER ===== */
const STAGES = [
  { status: "Pending", title: "Order placed", note: "We received your order." },
  { status: "Processing", title: "Processing", note: "Your shoes are being prepared." },
  { status: "Shipped", title: "Shipped", note: "Your order is on its way." },
  { status: "Delivered", title: "Delivered", note: "Your order has arrived." }
];
let trackedId = "";

function renderTrack() {
  const o = readRows(DB.orders).find(row => row.id === trackedId && row.userId === currentUser()?.id);
  if (!o) return $("trackDialog").close();
  const status = o.status || "Pending";
  const paid = readRows(DB.payments).find(p => p.orderId === o.id)?.status === "paid";
  const at = STAGES.findIndex(s => s.status === status);
  const when = date => date ? `<small class="muted">${new Date(date).toLocaleString("en-PH")}</small>` : "";

  const steps = status === "Cancelled"
    ? `<p class="form-error">This order was cancelled. ${when(o.history?.Cancelled)}</p>`
    : `<ol class="timeline">${STAGES.map((s, n) => `
        <li class="${n < at || status === "Delivered" ? "passed" : n === at ? "now" : ""}" ${n === at ? 'aria-current="step"' : ""}>
          <b>${s.title}</b><br><small>${s.note}</small><br>
          ${n <= at ? when(n === 0 ? o.createdAt : o.history?.[s.status]) : ""}
        </li>`).join("")}</ol>`;

  $("track").innerHTML = `
    <p><b>${esc(o.id)}</b> · ${peso(o.total)}<br>
    <small class="muted">${o.items.map(i => `${esc(i.name)} (${esc(i.size)}) × ${i.qty}`).join(", ")}</small></p>
    ${steps}
    <div class="row"><span>Payment (${esc(o.payment)})</span><strong>${paid ? "✓ Paid" : "Unpaid"}</strong></div>
    <small class="muted">Deliver to: ${esc(o.delivery.address)}</small>`;
}

$("ordersList").addEventListener("click", e => {
  const button = e.target.closest("[data-track]");
  if (!button) return;
  trackedId = button.dataset.track;
  renderTrack();
  $("trackDialog").showModal();
});

/* ===== DIALOGS, THEME, NAV, TOAST ===== */
$("cartBtn").addEventListener("click", () => $("cartDialog").showModal());

document.querySelectorAll("dialog").forEach(d => d.addEventListener("click", e => {
  if (e.target === d || e.target.closest("[data-close]")) d.close();
}));

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  save("sprintTheme", theme);
}
setTheme(load("sprintTheme", "light"));
$("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  toast(`${next === "dark" ? "Dark" : "Light"} mode on`, "info");
});

// on phones the menu hides once you scroll down (two different points stop flickering)
const topbar = document.querySelector(".topbar");
window.addEventListener("scroll", () => {
  if (scrollY > 160) topbar.classList.add("compact");
  else if (scrollY < 40) topbar.classList.remove("compact");
}, { passive: true });

const links = [...document.querySelectorAll(".nav a")];
const spy = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) links.forEach(a => a.classList.toggle("active", a.hash === "#" + en.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
links.forEach(a => spy.observe(document.querySelector(a.hash)));

// Notifications stack in the corner, above any open box
function toast(message, type = "success") {
  const holder = $("toasts");
  const note = document.createElement("div");
  note.className = `toast ${type}`;
  const icon = document.createElement("span");
  icon.textContent = { success: "✓", info: "i", error: "!" }[type];
  note.append(icon, message);
  holder.append(note);
  while (holder.children.length > 3) holder.firstElementChild.remove();
  if (holder.showPopover) {   // re-opening puts it in front of dialogs
    if (holder.matches(":popover-open")) holder.hidePopover();
    holder.showPopover();
  }
  setTimeout(() => {
    note.remove();
    if (!holder.children.length && holder.matches(":popover-open")) holder.hidePopover();
  }, 3000);
}

// Resolves true only when the person presses the orange button
function ask(title, text, yes) {
  const box = $("confirmDialog");
  $("askTitle").textContent = title;
  $("askText").textContent = text;
  $("askYes").textContent = yes.toUpperCase();
  box.returnValue = "";
  box.showModal();
  return new Promise(done => box.addEventListener("close", () => done(box.returnValue === "yes"), { once: true }));
}
$("askYes").addEventListener("click", () => $("confirmDialog").close("yes"));

renderProducts();
renderCart();
try { setUser(publicUser(currentUser())); } catch (error) { toast(error.message, "error"); }
// the dashboard sends visitors here when they need to log in
if (location.hash === "#login") {
  history.replaceState(null, "", location.pathname);
  if (!user) openAuth();
}
goTo(0);
play();