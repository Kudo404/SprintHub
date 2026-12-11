import { storage } from "./storage.js";

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  storage.set("theme", theme);
  const button = document.querySelector("#theme-toggle");
  if (button) button.textContent = theme === "dark" ? "☾" : "☼";
}

export function initTheme() {
  applyTheme(storage.get("theme", "light"));
  document.querySelector("#theme-toggle")?.addEventListener("click", () =>
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
}

export function renderFooter() {
  const target = document.querySelector("#site-footer");
  if (!target) return;
  target.className = "site-footer";
  target.innerHTML = `
    <div class="footer-grid">
      <div class="footer-about">
        <a class="brand brand-footer" href="./index.html"><span class="brand-mark">S<span>↗</span></span><span class="brand-copy">SPRINT <b>SUPPLY</b><small>RUN FASTER. GO FURTHER.</small></span></a>
        <p>Performance running footwear from the brands runners trust, delivered across the Philippines.</p>
      </div>
      <nav class="footer-col" aria-label="Shop">
        <h3>SHOP</h3>
        <a href="./index.html#shop">All running shoes</a>
        <a href="./index.html#brands">Brands</a>
        <a href="./account.html#wishlist">Wishlist</a>
        <a href="./cart.html">Shopping bag</a>
      </nav>
      <nav class="footer-col" aria-label="Help">
        <h3>HELP</h3>
        <a href="./info.html#shipping">Shipping &amp; payment</a>
        <a href="./info.html#returns">Returns &amp; exchanges</a>
        <a href="./info.html#size-guide">Size guide</a>
        <a href="./info.html#contact">Contact us</a>
      </nav>
      <nav class="footer-col" aria-label="Account">
        <h3>ACCOUNT</h3>
        <a href="./account.html">My account</a>
        <a href="./account.html#orders">Order history</a>
        <a href="./login.html">Sign in</a>
        <a href="./register.html">Create account</a>
      </nav>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} Sprint Supply. All rights reserved.</span><span>Cash on delivery · GCash · Maya</span></div>`;
}

initTheme();
renderFooter();
