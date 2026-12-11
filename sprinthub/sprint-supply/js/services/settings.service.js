let settingsPromise;

export function getSettings() {
  if (!settingsPromise) {
    settingsPromise = fetch("./data/settings.json").then(response => {
      if (!response.ok) throw new Error("Unable to load store settings.");
      return response.json();
    });
  }
  return settingsPromise;
}

export function calculateShipping(subtotal, settings) {
  if (subtotal <= 0) return 0;
  return subtotal >= settings.shippingFreeThreshold ? 0 : Number(settings.shippingFee || 0);
}

export const PAYMENT_LABELS = {
  COD: { title: "Cash on delivery", note: "Pay in cash when your order arrives." },
  GCash: { title: "GCash", note: "We will send payment instructions after you place your order." },
  Maya: { title: "Maya", note: "We will send payment instructions after you place your order." }
};
