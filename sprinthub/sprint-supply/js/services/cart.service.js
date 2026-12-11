import { storage } from "../core/storage.js";

export function getCart() {
  return storage.get("cart", []);
}
export function getCartCount() {
  return getCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}
export function addToCart(productId, size, color = "Black / White", quantity = 1) {
  const cart = getCart();
  const existing = cart.find(item => item.productId === productId && String(item.size) === String(size) && item.color === color);
  if (existing) existing.quantity += quantity;
  else cart.push({ productId, size, color, quantity });
  storage.set("cart", cart);
  return getCartCount();
}
export function updateCartItem(productId, size, color, quantity) {
  const cart = getCart().map(item =>
    item.productId === productId && String(item.size) === String(size) && item.color === color
      ? { ...item, quantity: Math.max(1, Number(quantity) || 1) } : item
  );
  storage.set("cart", cart);
  return cart;
}
export function removeCartItem(productId, size, color) {
  const cart = getCart().filter(item =>
    !(item.productId === productId && String(item.size) === String(size) && item.color === color)
  );
  storage.set("cart", cart);
  return cart;
}
export function clearCart() {
  storage.set("cart", []);
}
