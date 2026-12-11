import { getProducts } from "../services/product.service.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";

const list = document.querySelector("#admin-product-list");
try {
  const products = await getProducts();
  document.querySelector("#admin-products").textContent = products.length;
  list.innerHTML = products.map(product => `
    <tr>
      <td><strong>${escapeHTML(product.name)}</strong></td>
      <td>${escapeHTML(product.brand)}</td>
      <td>${formatPrice(product.price)}</td>
      <td>${Number(product.stock)}</td>
    </tr>`).join("");
} catch (error) {
  console.error(error);
  list.innerHTML = '<tr><td colspan="4">Unable to load catalog. Start the local server first.</td></tr>';
}
