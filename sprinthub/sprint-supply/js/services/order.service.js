import { storage } from "../core/storage.js";
import { getProducts, saveProducts } from "./product.service.js";
import { getCart, clearCart } from "./cart.service.js";
import { getCurrentUser } from "./auth.service.js";
import { getSettings, calculateShipping } from "./settings.service.js";

const ORDERS_KEY = "orders";
export const ORDER_STATUSES = ["Processing", "Shipped", "Delivered", "Cancelled"];

export function getOrders() {
  return storage.get(ORDERS_KEY, []);
}

export function getOrder(id) {
  return getOrders().find(order => order.id === id) || null;
}

export function getOrdersForUser(userId) {
  return getOrders().filter(order => order.userId === userId);
}

export async function updateOrderStatus(id, status) {
  if (!ORDER_STATUSES.includes(status)) throw new Error("Unknown order status.");
  const orders = getOrders();
  const order = orders.find(o => o.id === id);
  if (!order) throw new Error("Order not found.");
  if (order.status === status) return;
  if (order.status === "Cancelled") throw new Error("Cancelled orders cannot be reopened. Ask the customer to place a new order.");
  if (status === "Cancelled") {
    // Return the cancelled pairs to inventory.
    const products = await getProducts();
    const restocked = products.map(product => {
      const returned = order.lines.filter(line => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
      return returned ? { ...product, stock: Number(product.stock) + returned } : product;
    });
    if (!(await saveProducts(restocked))) throw new Error("Could not restore stock in this browser.");
  }
  if (!storage.set(ORDERS_KEY, orders.map(o => o.id === id ? { ...o, status } : o))) throw new Error("Could not update the order.");
}

function generateOrderId() {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");
  const stamp = `${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const random = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(5, "0").slice(0, 5);
  return `SS-${stamp}-${random}`;
}

export async function buildCartLines() {
  const products = await getProducts();
  const lines = [];
  for (const item of getCart()) {
    const product = products.find(p => p.id === item.productId);
    if (product) lines.push({ item, product });
  }
  return lines;
}

export async function placeOrder({ customer, paymentMethod, notes }) {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  const cart = getCart();
  if (!cart.length) throw new Error("Your bag is empty.");
  if (!settings.paymentMethods.includes(paymentMethod)) throw new Error("Choose a payment method.");

  const quantityByProduct = {};
  const lines = cart.map(item => {
    const product = products.find(p => p.id === item.productId);
    if (!product) throw new Error("An item in your bag is no longer available. Please review your bag.");
    quantityByProduct[product.id] = (quantityByProduct[product.id] || 0) + item.quantity;
    return {
      productId: product.id, name: product.name, brand: product.brand, image: product.image,
      size: item.size, color: item.color, price: product.price, quantity: item.quantity
    };
  });
  for (const [productId, quantity] of Object.entries(quantityByProduct)) {
    const product = products.find(p => p.id === productId);
    if (quantity > Number(product.stock)) {
      throw new Error(Number(product.stock) > 0
        ? `Only ${product.stock} pair(s) of ${product.name} left in stock. Please update your bag.`
        : `${product.name} is now out of stock. Please remove it from your bag.`);
    }
  }

  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const shipping = calculateShipping(subtotal, settings);
  const user = getCurrentUser();
  const order = {
    id: generateOrderId(),
    userId: user?.id || null,
    customer,
    paymentMethod,
    notes: notes || "",
    lines, subtotal, shipping, total: subtotal + shipping,
    status: "Processing",
    createdAt: new Date().toISOString()
  };

  const updatedProducts = products.map(product =>
    quantityByProduct[product.id] ? { ...product, stock: Number(product.stock) - quantityByProduct[product.id] } : product);
  if (!(await saveProducts(updatedProducts))) throw new Error("Could not update inventory in this browser. Check storage settings.");
  if (!storage.set(ORDERS_KEY, [...getOrders(), order])) {
    await saveProducts(products);
    throw new Error("Could not save your order in this browser. Check storage settings.");
  }
  clearCart();
  return order;
}
