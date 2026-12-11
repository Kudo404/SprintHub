import { buildCartLines, placeOrder } from "../services/order.service.js";
import { getSettings, calculateShipping, PAYMENT_LABELS } from "../services/settings.service.js";
import { getCurrentUser } from "../services/auth.service.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";

const root = document.querySelector("#checkout-content");

function field(id, label, attrs = "", wide = false) {
  return `<div class="field ${wide ? "field-wide" : ""}"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${attrs}></div>`;
}

function validate(data) {
  const phone = data.phone.replace(/[\s-]/g, "");
  if (data.fullName.length < 2) return ["fullName", "Enter your full name."];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return ["email", "Enter a valid email address."];
  if (!/^(\+63|0)9\d{9}$/.test(phone)) return ["phone", "Enter a valid Philippine mobile number, e.g. 09171234567."];
  if (data.address.length < 5) return ["address", "Enter your street address."];
  if (data.city.length < 2) return ["city", "Enter your city or municipality."];
  if (data.province.length < 2) return ["province", "Enter your province."];
  if (!/^\d{4}$/.test(data.postalCode)) return ["postalCode", "Enter a 4-digit postal code."];
  return null;
}

async function init() {
  const [lines, settings] = await Promise.all([buildCartLines(), getSettings()]);
  if (!lines.length) {
    root.innerHTML = '<div class="empty-cart"><span>♧</span><h2>Your bag is empty.</h2><p>Add a pair before checking out.</p><a class="button button-primary" href="./index.html#shop">EXPLORE RUNNING SHOES ↗</a></div>';
    return;
  }
  const user = getCurrentUser();
  const subtotal = lines.reduce((sum, { item, product }) => sum + product.price * item.quantity, 0);
  const shipping = calculateShipping(subtotal, settings);

  root.innerHTML = `
    <form id="checkout-form" class="checkout-form" novalidate>
      <section>
        <h2>Contact &amp; delivery</h2>
        <div class="field-grid">
          ${field("fullName", "FULL NAME", `type="text" autocomplete="name" maxlength="80" value="${escapeHTML(user?.fullName || "")}"`, true)}
          ${field("email", "EMAIL ADDRESS", `type="email" autocomplete="email" maxlength="254" value="${escapeHTML(user?.email || "")}"`)}
          ${field("phone", "MOBILE NUMBER", `type="tel" autocomplete="tel" placeholder="09171234567" maxlength="16"`)}
          ${field("address", "STREET ADDRESS", `type="text" autocomplete="street-address" maxlength="160" placeholder="House no., street, barangay"`, true)}
          ${field("city", "CITY / MUNICIPALITY", `type="text" autocomplete="address-level2" maxlength="80"`)}
          ${field("province", "PROVINCE", `type="text" autocomplete="address-level1" maxlength="80"`)}
          ${field("postalCode", "POSTAL CODE", `type="text" inputmode="numeric" autocomplete="postal-code" maxlength="4"`)}
        </div>
      </section>
      <section>
        <h2>Payment method</h2>
        <div class="payment-options">
          ${settings.paymentMethods.map((method, index) => `
            <label class="payment-option">
              <input type="radio" name="paymentMethod" value="${escapeHTML(method)}" ${index === 0 ? "checked" : ""}>
              <span><strong>${escapeHTML(PAYMENT_LABELS[method]?.title || method)}</strong><small>${escapeHTML(PAYMENT_LABELS[method]?.note || "")}</small></span>
            </label>`).join("")}
        </div>
      </section>
      <section>
        <h2>Order notes <small>(optional)</small></h2>
        <div class="field"><textarea id="notes" name="notes" rows="3" maxlength="300" placeholder="Delivery instructions or landmarks"></textarea></div>
      </section>
      <p class="form-message" id="form-message" role="alert" aria-live="polite"></p>
      <button class="button button-primary" id="place-order" type="submit">PLACE ORDER · ${formatPrice(subtotal + shipping)} <span>↗</span></button>
    </form>
    <aside class="order-summary">
      <p class="eyebrow">YOUR ORDER</p>
      ${lines.map(({ item, product }) => `
        <div class="summary-line"><img src="${escapeHTML(product.image)}" alt=""><div><strong>${escapeHTML(product.name)}</strong><small>US ${escapeHTML(item.size)} · ${escapeHTML(item.color)} · Qty ${item.quantity}</small></div><b>${formatPrice(product.price * item.quantity)}</b></div>`).join("")}
      <div class="summary-row"><span>Subtotal</span><strong>${formatPrice(subtotal)}</strong></div>
      <div class="summary-row"><span>Shipping</span><strong>${shipping === 0 ? "FREE" : formatPrice(shipping)}</strong></div>
      <div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(subtotal + shipping)}</strong></div>
    </aside>`;

  const form = document.querySelector("#checkout-form");
  const message = document.querySelector("#form-message");
  const submit = document.querySelector("#place-order");
  const original = submit.innerHTML;

  form.addEventListener("submit", async event => {
    event.preventDefault();
    message.textContent = "";
    const data = Object.fromEntries(["fullName", "email", "phone", "address", "city", "province", "postalCode"]
      .map(name => [name, form.elements[name].value.trim()]));
    const problem = validate(data);
    if (problem) {
      message.textContent = problem[1];
      form.elements[problem[0]].focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = "PLACING ORDER...";
    try {
      const order = await placeOrder({
        customer: { ...data, phone: data.phone.replace(/[\s-]/g, "") },
        paymentMethod: form.elements.paymentMethod.value,
        notes: form.elements.notes.value.trim()
      });
      location.href = `./order-confirmation.html?id=${encodeURIComponent(order.id)}`;
    } catch (error) {
      message.textContent = error.message || "We could not place your order. Please try again.";
      submit.disabled = false;
      submit.innerHTML = original;
    }
  });
}

init().catch(error => {
  console.error(error);
  root.innerHTML = '<p class="loading-message">We could not load checkout. Please refresh the page.</p>';
});
