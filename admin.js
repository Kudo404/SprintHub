/* =====================================================
   SPRINT HUB ADMIN (used only by admin.html)
   Reads the same saved JSON as the shop.
   ===================================================== */
const DB = { users: "sprintHub.users", orders: "sprintHub.orders", payments: "sprintHub.payments", products: "sprintHub.products", session: "sprintHub.session" };
const ORDER_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
const TITLES = { overview: "Dashboard", orders: "Orders", products: "Products", customers: "Customers" };

/* ----- Helpers ----- */
const $ = id => document.getElementById(id);
const peso = n => "₱" + n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function readRows(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { throw new Error("Saved data could not be read. Check your browser's storage settings."); }
}
function writeRows(key, rows) {
  try { localStorage.setItem(key, JSON.stringify(rows)); }
  catch { throw new Error("Could not save. Your browser's storage is full or blocked."); }
}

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

/* ----- Products ----- */
let CATALOG = [...PRODUCTS];
function loadCatalog() {
  try {
    const saved = JSON.parse(localStorage.getItem(DB.products));
    CATALOG = Array.isArray(saved) ? saved : [...PRODUCTS];
  } catch { CATALOG = [...PRODUCTS]; }
}
function saveCatalog(list, message) {
  if (list) writeRows(DB.products, list);
  else localStorage.removeItem(DB.products);
  loadCatalog();
  editing = null;
  uploaded = "";
  render();
  toast(message);
}

let tab = "overview";
let editing = null;      // position in CATALOG of the shoe being edited
let uploaded = "";       // photo chosen from the computer

/* ----- Order status follows payment ----- */
// the date of each stage is what customers see under "Track order"
const withStatus = (o, status) => ({ ...o, status, history: { ...o.history, [status]: new Date().toISOString() } });

function moveOrders(pick, from, to) {
  let moved = 0;
  const orders = readRows(DB.orders).map(o => {
    if (!pick(o) || (o.status || "Pending") !== from) return o;
    moved++;
    return withStatus(o, to);
  });
  if (moved) writeRows(DB.orders, orders);
  return moved;
}

// Runs once: catches up orders that were marked paid before this update
function syncPaidOrders() {
  if (localStorage.getItem("sprintHub.paidSynced")) return;
  const paid = new Set(readRows(DB.payments).filter(p => p.status === "paid").map(p => p.orderId));
  moveOrders(o => paid.has(o.id), "Pending", "Processing");
  localStorage.setItem("sprintHub.paidSynced", "1");
}

/* ----- Sales chart ----- */
function salesChart(orders) {
  const days = [...Array(7)].map((_, n) => { const d = new Date(); d.setDate(d.getDate() - 6 + n); return d; });
  const totals = days.map(d => orders
    .filter(o => new Date(o.createdAt).toDateString() === d.toDateString())
    .reduce((s, o) => s + o.total, 0));
  const top = Math.max(...totals, 1);
  return `<div class="chart">${days.map((d, n) => `
    <div class="bar" title="${peso(totals[n])}">
      <small>${totals[n] ? "₱" + Math.round(totals[n]).toLocaleString("en-PH") : ""}</small>
      <span style="height:${totals[n] / top * 100}%"></span>
      <b>${d.toLocaleDateString("en-PH", { weekday: "short" })}</b>
    </div>`).join("")}</div>`;
}

/* ----- Screens ----- */
const stat = (label, value) => `<div class="stat"><small class="muted">${label}</small><strong>${value}</strong></div>`;
const table = (heads, rows, empty) => rows.length
  ? `<div class="table"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`
  : `<p class="empty">${empty}</p>`;

const screens = {
  overview() {
    const orders = readRows(DB.orders), payments = readRows(DB.payments);
    const active = orders.filter(o => (o.status || "Pending") !== "Cancelled");
    const sold = {};
    active.forEach(o => o.items.forEach(i => sold[i.name] = (sold[i.name] || 0) + i.qty));
    const best = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return `
      <div class="stats">
        ${stat("Total sales", peso(active.reduce((s, o) => s + o.total, 0)))}
        ${stat("Payments received", peso(payments.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0)))}
        ${stat("Orders", orders.length)}
        ${stat("Waiting to be processed", orders.filter(o => (o.status || "Pending") === "Pending").length)}
        ${stat("Customers", readRows(DB.users).filter(u => u.role !== "admin").length)}
        ${stat("Shoes listed", CATALOG.length)}
      </div>
      <div class="panels">
        <section class="panel glass"><h4>Sales in the last 7 days</h4>${salesChart(active)}</section>
        <section class="panel glass"><h4>Best sellers</h4>
      ${table(["Shoe", "Pairs sold"], best.map(([name, qty]) => `<tr><td>${esc(name)}</td><td>${qty}</td></tr>`), "No sales yet.")}</section>
      </div>
      <section class="panel glass"><h4>Recent orders</h4>
        ${table(["Order", "Customer", "Total", "Delivery status", "Payment"], orders.slice(-5).reverse().map(o => `<tr>
          <td><b>${esc(o.id)}</b></td><td>${esc(o.delivery.fullName)}</td><td>${peso(o.total)}</td><td>${esc(o.status || "Pending")}</td><td>${payments.find(p => p.orderId === o.id)?.status === "paid" ? "✓ Paid" : "Unpaid"}</td></tr>`), "No orders yet.")}
      </section>`;
  },

  orders() {
    const payments = readRows(DB.payments);
    const rows = readRows(DB.orders).reverse().map(o => {
      const paid = payments.find(p => p.orderId === o.id)?.status === "paid";
      return `<tr>
        <td><b>${esc(o.id)}</b><br><small class="muted">${new Date(o.createdAt).toLocaleString("en-PH")}</small></td>
        <td>${esc(o.delivery.fullName)}<br><small class="muted">${esc(o.delivery.contact)}<br>${esc(o.delivery.address)}</small></td>
        <td>${o.items.map(i => `${esc(i.name)}<br><small class="muted">${esc(i.size)} × ${i.qty}</small>`).join("<br>")}</td>
        <td><b>${peso(o.total)}</b><br><small class="muted">${esc(o.payment)}</small></td>
        <td><select data-status="${esc(o.id)}" aria-label="Order status">
          ${ORDER_STATUSES.map(s => `<option ${s === (o.status || "Pending") ? "selected" : ""}>${s}</option>`).join("")}
        </select></td>
        <td><button class="chip ${paid ? "on" : ""}" data-pay="${esc(o.id)}">${paid ? "Paid" : "Mark paid"}</button></td>
      </tr>`;
    });
    return table(["Order", "Customer", "Items", "Total", "Delivery status", "Payment"], rows, "No orders yet.");
  },

  products() {
    const p = editing === null ? {} : CATALOG[editing];
    const field = (label, name, value = "", extra = "") => `<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
    return `
      <p class="muted">Changes here show in this browser only. To keep them in your project, press <b>Download products.js</b> and replace your old file.</p>
      <form id="productForm" class="product-form">
        <h4>${editing === null ? "Add a shoe" : `Edit: ${esc(p.name)}`}</h4>
        ${field("Name", "name", p.name, "required")}
        <label>Brand<select name="brand">${BRANDS.map(b => `<option ${b === p.brand ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></label>
        ${field("Price (₱)", "price", p.price, 'type="number" min="1" step="0.01" required')}
        ${field("Badge (optional)", "badge", p.badge)}
        ${field("Sizes, separated by commas (optional)", "sizes", (p.sizes || []).join(", "), 'placeholder="US 7, US 8, US 9"')}
        ${field("Description (optional)", "description", p.description)}
        ${field("Photo path", "image", p.image?.startsWith("data:") ? "" : p.image, 'placeholder="products/nike/11.jpg"')}
        <label>Or choose a photo<input type="file" id="photo" accept="image/*"></label>
        <div class="form-buttons">
          <button class="btn btn-primary" type="submit">${editing === null ? "ADD SHOE" : "SAVE CHANGES"}</button>
          ${editing === null ? "" : `<button class="btn btn-glass" type="button" data-cancel>CANCEL</button>`}
        </div>
      </form>
      <div class="form-buttons">
        <button class="chip" data-export>Download products.js</button>
        <button class="chip" data-reset>Undo all changes (use products.js)</button>
      </div>
      ${table(["Photo", "Shoe", "Price", ""], CATALOG.map((s, i) => `<tr>
        <td><span class="thumb"><img src="${esc(s.image)}" alt="" loading="lazy"></span></td>
        <td>${esc(s.name)}<br><small class="muted">${esc(s.brand)}</small></td>
        <td>${peso(s.price)}</td>
        <td class="nowrap"><button class="chip" data-edit="${i}">Edit</button> <button class="chip" data-delete="${i}">Delete</button></td>
      </tr>`), "No shoes yet.")}`;
  },

  customers() {
    const orders = readRows(DB.orders);
    const rows = readRows(DB.users).filter(u => u.role !== "admin").map(u => {
      const mine = orders.filter(o => o.userId === u.id && o.status !== "Cancelled");
      return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${mine.length}</td><td>${peso(mine.reduce((s, o) => s + o.total, 0))}</td></tr>`;
    });
    return table(["Name", "Email", "Orders", "Spent"], rows, "No customers yet.");
  }
};

function render() {
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  $("pageTitle").textContent = TITLES[tab];
  try { $("adminBody").innerHTML = screens[tab](); }
  catch (error) { toast(error.message, "error"); }
  // on phones each table row becomes a card, so every cell needs its column name
  $("adminBody").querySelectorAll("table").forEach(t => {
    const heads = [...t.querySelectorAll("th")].map(th => th.textContent);
    t.querySelectorAll("tbody tr").forEach(tr => [...tr.children].forEach((td, i) => {
      td.dataset.label = heads[i];
      const value = document.createElement("div");   // keeps a cell's lines together
      value.append(...td.childNodes);
      td.append(value);
    }));
  });
}

function show(next) {
  if (!signedIn()) return toLogin();
  tab = next;
  editing = null;
  uploaded = "";
  render();
  window.scrollTo(0, 0);
}

// Shrinks a chosen photo so it fits in browser storage
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", .85);
}

function exportProducts() {
  const text = `const PRODUCTS = ${JSON.stringify(CATALOG, null, 2)};

const DEFAULT_SIZES = ${JSON.stringify(DEFAULT_SIZES)};
const BRANDS = ${JSON.stringify(BRANDS)};
const FREE_SHIPPING_OVER = ${FREE_SHIPPING_OVER};
const SHIPPING_FEE = ${SHIPPING_FEE};
`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  link.download = "products.js";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  toast("products.js downloaded");
}

$("adminBody").addEventListener("change", async e => {
  try {
    if (e.target.id === "photo" && e.target.files[0]) {
      uploaded = await shrink(e.target.files[0]);
      toast("Photo ready. Save the shoe to keep it", "info");
    }
    const id = e.target.dataset.status;
    if (!id) return;
    const status = e.target.value;
    if (status === "Cancelled" && !await ask("Cancel this order?", `Order ${id} will be marked as cancelled.`, "Cancel order")) return render();
    writeRows(DB.orders, readRows(DB.orders).map(o => o.id === id ? withStatus(o, status) : o));
    toast(`Order ${id} is now ${status}`);
    render();
  } catch (error) { toast(error.message, "error"); }
});

$("adminBody").addEventListener("click", async e => {
  const button = e.target.closest("button");
  if (!button) return;
  const { pay, edit, delete: remove } = button.dataset;
  try {
    if (pay !== undefined) {
      const payments = readRows(DB.payments);
      const record = payments.find(p => p.orderId === pay);
      if (!record) return toast("No payment record for this order", "error");
      const status = record.status === "paid" ? "pending" : "paid";
      writeRows(DB.payments, payments.map(p => p === record ? { ...p, status } : p));
      const [from, to] = status === "paid" ? ["Pending", "Processing"] : ["Processing", "Pending"];
      const moved = moveOrders(o => o.id === pay, from, to);
      toast(`Payment for ${pay} marked as ${status === "paid" ? "paid" : "unpaid"}${moved ? `. Order is now ${to}` : ""}`);
      render();
    }
    if (edit !== undefined) { editing = Number(edit); uploaded = ""; render(); window.scrollTo(0, 0); }
    if ("cancel" in button.dataset) show("products");
    if ("export" in button.dataset) exportProducts();
    if (remove !== undefined && await ask("Delete this shoe?", `${CATALOG[remove].name} will be removed from the shop.`, "Delete"))
      saveCatalog(CATALOG.filter((_, i) => i !== Number(remove)), "Shoe deleted");
    if ("reset" in button.dataset && await ask("Undo all product changes?", "The shop will use your products.js file again.", "Undo changes"))
      saveCatalog(null, "Product list restored");
  } catch (error) { toast(error.message, "error"); }
});

$("adminBody").addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const shoe = { name: data.name.trim(), brand: data.brand, price: Number(data.price), image: uploaded || data.image.trim() };
  // keep the old uploaded photo if nothing new was given
  if (!shoe.image && editing !== null) shoe.image = CATALOG[editing].image;
  if (!shoe.name || !(shoe.price > 0) || !shoe.image) return toast("Add a name, price and photo", "error");
  if (data.badge.trim()) shoe.badge = data.badge.trim();
  if (data.description.trim()) shoe.description = data.description.trim();
  const sizes = data.sizes.split(",").map(s => s.trim().replace(/\|/g, "")).filter(Boolean);
  if (sizes.length) shoe.sizes = sizes;
  const list = [...CATALOG];
  if (editing === null) list.unshift(shoe); else list[editing] = shoe;
  try { saveCatalog(list, editing === null ? "Shoe added" : "Changes saved"); }
  catch (error) { toast(error.message, "error"); }
});


/* ----- Who is logged in ----- */
const signedIn = () => {
  let id = null;
  try { id = JSON.parse(localStorage.getItem(DB.session)); } catch {}
  return readRows(DB.users).find(u => u.id === id && u.role === "admin") || null;
};
// There is no login here: the shop's form is the only one
const toLogin = () => location.replace("index.html#login");

function showApp() {
  const admin = signedIn();
  if (!admin) return toLogin();
  loadCatalog();
  syncPaidOrders();
  $("app").hidden = false;
  $("adminName").textContent = admin.name;
  render();
}

$("logoutBtn").addEventListener("click", async () => {
  if (!await ask("Log out?", "You will need your password to come back.", "Log out")) return;
  localStorage.removeItem(DB.session);
  toLogin();
});

/* ----- Page ----- */
document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => show(b.dataset.tab)));
$("confirmDialog").addEventListener("click", e => {
  if (e.target === $("confirmDialog") || e.target.closest("[data-close]")) $("confirmDialog").close();
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("sprintTheme", JSON.stringify(theme)); } catch {}
}
let theme = "light";
try { theme = JSON.parse(localStorage.getItem("sprintTheme")) || "light"; } catch {}
setTheme(theme);
$("themeBtn").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  setTheme(theme);
  toast(`${theme === "dark" ? "Dark" : "Light"} mode on`, "info");
});

// new orders from a shop tab appear without refreshing
window.addEventListener("storage", e => {
  if (!e.key?.startsWith("sprintHub.") || $("app").hidden) return;
  if (!signedIn()) return toLogin();
  if (e.key === DB.orders) toast("Orders were updated", "info");
  loadCatalog();
  if (tab !== "products") render();
});

try {
  showApp();
  const welcome = sessionStorage.getItem("sprintHub.welcome");
  if (welcome && signedIn()) {
    sessionStorage.removeItem("sprintHub.welcome");
    toast(welcome);
  }
} catch (error) { toast(error.message, "error"); }