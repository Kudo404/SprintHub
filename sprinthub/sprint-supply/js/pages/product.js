import { getProducts } from "../services/product.service.js";
import { addToCart, getCartCount } from "../services/cart.service.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";
import { storage } from "../core/storage.js";
const params = new URLSearchParams(location.search);
const id = params.get("id");
let selectedSize = "";
let selectedColor = "";
let product;
const container = document.querySelector("#product-detail");
function applyTheme(theme) { document.documentElement.dataset.theme = theme; storage.set("theme",theme); }
document.querySelector("#theme-toggle").addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
applyTheme(storage.get("theme","light"));
try {
  const products = await getProducts();
  product = products.find(p=>p.id===id);
  if (!product) throw new Error("Product not found.");
  selectedSize = String(product.sizes?.[0] ?? "");
  selectedColor = product.colors?.[0] ?? "Black / White";
  container.innerHTML = `<div class="detail-image"><img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.brand+" "+product.name)}"></div>
  <div class="detail-copy"><p class="eyebrow">${escapeHTML(product.brand)} / ${escapeHTML(product.category)}</p><h1>${escapeHTML(product.name)}</h1><div class="detail-price">${formatPrice(product.price)}</div>
  <p class="detail-description">${escapeHTML(product.description)}</p>
  <span class="option-label">SELECT YOUR US SIZE</span><div class="size-options">${(product.sizes||[]).map(size=>`<button class="size-option ${String(size)===selectedSize?"selected":""}" data-size="${size}">${size}</button>`).join("")}</div>
  <span class="option-label">COLORWAY</span><div class="color-options">${(product.colors||[]).map((color,i)=>`<button class="color-option ${i===0?"selected":""}" data-color="${escapeHTML(color)}">${escapeHTML(color)}</button>`).join("")}</div>
  <button class="button button-primary detail-add" id="add-detail-cart">ADD TO BAG — ${formatPrice(product.price)} <span>↗</span></button><p class="detail-feedback" id="detail-feedback" aria-live="polite"></p><p class="product-brand">AVAILABLE STOCK: ${Number(product.stock)} PAIRS</p></div>`;
  container.addEventListener("click",event=>{
    const size=event.target.closest("[data-size]"), color=event.target.closest("[data-color]");
    if(size){selectedSize= size.dataset.size;container.querySelectorAll("[data-size]").forEach(b=>b.classList.toggle("selected",b===size));}
    if(color){selectedColor=color.dataset.color;container.querySelectorAll("[data-color]").forEach(b=>b.classList.toggle("selected",b===color));}
    if(event.target.closest("#add-detail-cart")){
      if(!selectedSize){document.querySelector("#detail-feedback").textContent="Please select a shoe size.";return;}
      addToCart(product.id,selectedSize,selectedColor);
      document.querySelector("#detail-feedback").textContent=`Added to your bag. ${getCartCount()} item(s) in your cart.`;
    }
  });
} catch(error) {
  container.innerHTML='<div class="empty-cart"><h2>We could not find that shoe.</h2><a class="button button-primary" href="./index.html#shop">BACK TO SHOP</a></div>';
}
