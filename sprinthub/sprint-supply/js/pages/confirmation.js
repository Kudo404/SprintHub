import { getOrder } from "../services/order.service.js";
import { PAYMENT_LABELS } from "../services/settings.service.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";

const root = document.querySelector("#confirmation-content");
const order = getOrder(new URLSearchParams(location.search).get("id"));

if (!order) {
  root.innerHTML = '<div class="empty-cart"><h2>We could not find that order.</h2><p>It may have been placed on a different device or browser.</p><a class="button button-primary" href="./index.html#shop">BACK TO SHOP</a></div>';
} else {
  const { customer } = order;
  const payment = PAYMENT_LABELS[order.paymentMethod];
  root.innerHTML = `
    <p class="eyebrow">ORDER CONFIRMED</p>
    <h1>Thank you, <em>${escapeHTML(customer.fullName.split(" ")[0])}.</em></h1>
    <p class="confirm-lead">Your order <strong>${escapeHTML(order.id)}</strong> has been received and is now ${escapeHTML(order.status.toLowerCase())}. ${payment ? escapeHTML(payment.note) : ""}</p>
    <div class="checkout-layout">
      <section class="confirm-details">
        <h2>Delivery details</h2>
        <p>${escapeHTML(customer.fullName)}<br>${escapeHTML(customer.address)}<br>${escapeHTML(customer.city)}, ${escapeHTML(customer.province)} ${escapeHTML(customer.postalCode)}<br>${escapeHTML(customer.phone)} · ${escapeHTML(customer.email)}</p>
        <h2>Payment</h2>
        <p>${escapeHTML(payment?.title || order.paymentMethod)}</p>
        ${order.notes ? `<h2>Notes</h2><p>${escapeHTML(order.notes)}</p>` : ""}
        <div class="confirm-actions"><a class="button button-primary" href="./index.html#shop">CONTINUE SHOPPING ↗</a><a class="text-link" href="./account.html#orders">VIEW ORDER HISTORY <span>→</span></a></div>
      </section>
      <aside class="order-summary">
        <p class="eyebrow">ORDER SUMMARY</p>
        ${order.lines.map(line => `<div class="summary-line"><img src="${escapeHTML(line.image)}" alt=""><div><strong>${escapeHTML(line.name)}</strong><small>US ${escapeHTML(line.size)} · ${escapeHTML(line.color)} · Qty ${line.quantity}</small></div><b>${formatPrice(line.price * line.quantity)}</b></div>`).join("")}
        <div class="summary-row"><span>Subtotal</span><strong>${formatPrice(order.subtotal)}</strong></div>
        <div class="summary-row"><span>Shipping</span><strong>${order.shipping === 0 ? "FREE" : formatPrice(order.shipping)}</strong></div>
        <div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(order.total)}</strong></div>
      </aside>
    </div>`;
}
