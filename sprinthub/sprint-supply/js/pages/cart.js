import { getProducts } from "../services/product.service.js";
import { getCart, updateCartItem, removeCartItem } from "../services/cart.service.js";
import { formatPrice, escapeHTML } from "../core/helpers.js";
const root=document.querySelector("#cart-page-content");
let products=[];
function render(){
 const cart=getCart();
 if(!cart.length){root.innerHTML='<div class="empty-cart"><span>♧</span><h2>Your bag is empty.</h2><p>There is a whole lineup waiting for you.</p><a class="button button-primary" href="./index.html#shop">EXPLORE RUNNING SHOES ↗</a></div>';return;}
 const subtotal=cart.reduce((sum,item)=>{const p=products.find(x=>x.id===item.productId);return sum+(p?p.price*item.quantity:0)},0);
 root.innerHTML=`<div class="cart-layout"><section class="cart-lines">${cart.map(item=>{const p=products.find(x=>x.id===item.productId);if(!p)return "";return `<article class="cart-line"><img src="${escapeHTML(p.image)}" alt=""><div><p>${escapeHTML(p.brand)}</p><h3>${escapeHTML(p.name)}</h3><p>US ${escapeHTML(item.size)} · ${escapeHTML(item.color)}</p><div class="line-controls"><button data-change="-1" data-id="${p.id}" data-size="${item.size}" data-color="${escapeHTML(item.color)}">−</button><span>${item.quantity}</span><button data-change="1" data-id="${p.id}" data-size="${item.size}" data-color="${escapeHTML(item.color)}">+</button><button class="remove-line" data-remove="${p.id}" data-size="${item.size}" data-color="${escapeHTML(item.color)}">REMOVE</button></div></div><strong>${formatPrice(p.price*item.quantity)}</strong></article>`}).join("")}</section>
 <aside class="order-summary"><p class="eyebrow">ORDER SUMMARY</p><h2>Almost yours.</h2><div class="summary-row"><span>Subtotal</span><strong>${formatPrice(subtotal)}</strong></div><div class="summary-row"><span>Shipping</span><strong>${subtotal>=3500?"FREE":"Calculated next step"}</strong></div><div class="summary-row summary-total"><span>Estimated total</span><strong>${formatPrice(subtotal)}</strong></div><p class="summary-note">This is a frontend demo. Checkout and payment processing will be implemented in a later phase. No payment will be collected.</p><button class="button button-primary summary-checkout" id="demo-checkout">CONTINUE TO CHECKOUT ↗</button></aside></div>`;
}
root.addEventListener("click",event=>{
 const change=event.target.closest("[data-change]"),remove=event.target.closest("[data-remove]");
 if(change){const item=getCart().find(i=>i.productId===change.dataset.id&&String(i.size)===change.dataset.size&&i.color===change.dataset.color);if(item){const q=item.quantity+Number(change.dataset.change);if(q<1)removeCartItem(item.productId,item.size,item.color);else updateCartItem(item.productId,item.size,item.color,q)}render();}
 if(remove){removeCartItem(remove.dataset.remove,remove.dataset.size,remove.dataset.color);render();}
 if(event.target.closest("#demo-checkout")) alert("Checkout will be built in Phase 03. This prototype does not process payments.");
});
const data=await getProducts();products=data;render();
