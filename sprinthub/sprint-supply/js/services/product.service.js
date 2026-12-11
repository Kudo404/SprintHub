import { storage } from "../core/storage.js";

let catalogPromise;
export async function getProducts() {
  const saved = storage.get("products", null);
  if (saved) return saved;
  if (!catalogPromise) {
    catalogPromise = fetch("./data/products.json").then(response => {
      if (!response.ok) throw new Error("Unable to load product catalog.");
      return response.json();
    });
  }
  return catalogPromise;
}
export async function saveProducts(products) {
  return storage.set("products", products);
}
