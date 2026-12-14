
const PRODUCTS = [
   { name: "Anta Rocket 6", brand: "Anta",  price: 4995, image: "products/anta/1.jpg", badge: "New" },
   { name: "Anta C202 8", brand: "Anta", price: 2660, image: "products/anta/2.jpg" },
   { name: "Anta C202 7.0", brand: "Anta", price: 9000, image: "products/anta/3.jpg" },
   { name: "Anta C202 6.0 Pro", brand: "Anta", price: 10800, image: "products/anta/4.jpg" },
   { name: "Anta Mach 5.0", brand: "Anta", price: 6000, image: "products/anta/5.jpg" },
   { name: "Anta Rocket 6", brand: "Anta", price: 2997, image: "products/anta/6.jpg" },
   { name: "Anta Champion 5", brand: "Anta", price: 6437, image: "products/anta/7.jpg" },
   { name: "Anta G21 4", brand: "Anta", price: 3597, image: "products/anta/8.jpg" },
   { name: "Anta PG7 Travel 2.5", brand: "Anta", price: 4595, image: "products/anta/9.jpg" },
   { name: "Anta PG7 Travel 1.5", brand: "Anta", price: 4500, image: "products/anta/10.jpg" },
  
   { name: "Nike Pegasus 42", brand: "Nike", price: 4617, image: "products/nike/1.jpg" },
   { name: "Nike Vomero Plus", brand: "Nike", price: 9395, image: "products/nike/2.jpg" },
   { name: "Nike Vomero 18", brand: "Nike", price: 6716, image: "products/nike/3.jpg" },
   { name: "Nike Structure Plus", brand: "Nike", price: 9295, image: "products/nike/4.jpg" },
   { name: "Nike Invincible 3", brand: "Nike", price: 5575, image: "products/nike/5.jpg" },
   { name: "Nike Zoom Fly 6", brand: "Nike", price: 7207, image: "products/nike/6.jpg" },
   { name: "Nike Alphafly 3", brand: "Nike", price: 7946, image: "products/nike/7.jpg" },
   { name: "Nike Vaporfly 3", brand: "Nike", price: 3140, image: "products/nike/8.jpg" },
   { name: "Nike Winflo 12", brand: "Nike", price: 4197, image: "products/nike/9.jpg" },
   { name: "Nike Revolution 8", brand: "Nike", price: 3295, image: "products/nike/10.jpg" },

   { name: "adidas Response 2 Running Shoes osh79", brand: "adidas", price: 2660, image: "products/adidas/1.jpg" },
   { name: "adidas Adizero Boston 12", brand: "adidas", price: 5600, image: "products/adidas/2.jpg" },
   { name: "adidas Adizero Adios Pro 4", brand: "adidas", price: 13000, image: "products/adidas/3.jpg" },
   { name: "adidas Supernova Rise 2", brand: "adidas", price: 3750, image: "products/adidas/4.jpg" },
   { name: "adidas Supernova Prima", brand: "adidas", price: 5600, image: "products/adidas/5.jpg" },
   { name: "adidas Ultraboost 5X", brand: "adidas", price: 5000, image: "products/adidas/6.jpg" },
   { name: "adidas Duramo SL 2", brand: "adidas", price: 2660, image: "products/adidas/7.jpg" },
   { name: "adidas Ultrarun 5", brand: "adidas", price: 3150, image: "products/adidas/8.jpg" },
   { name: "adidas Terrex Agravic Speed", brand: "adidas", price: 5560, image: "products/adidas/9.jpg" },
   { name: "adidas Ultraboost 22", brand: "adidas", price: 12995, image: "products/adidas/10.jpg" },

   { name: "PUMA Velocity Nitro 3", brand: "PUMA", price: 5806, image: "products/puma/1.jpg" },
   { name: "PUMA Deviate Nitro 3", brand: "PUMA", price: 6344, image: "products/puma/2.jpg" },
   { name: "PUMA Deviate Nitro Elite 4", brand: "PUMA", price: 11040, image: "products/puma/3.jpg" },
   { name: "PUMA Magnify Nitro 3", brand: "PUMA", price: 8300, image: "products/puma/4.jpg" },
   { name: "PUMA ForeverRun Nitro", brand: "PUMA", price: 7040, image: "products/puma/5.jpg" },
   { name: "PUMA Fast-R Nitro Elite 2", brand: "PUMA", price: 12995, image: "products/puma/6.jpg" },
 
   { name: "ASICS Novablast 6", brand: "ASICS", price: 7592, image: "products/asics/1.jpg" },
   { name: "ASICS Superblast 3", brand: "ASICS", price: 13458, image: "products/asics/2.jpg" },
   { name: "ASICS Gel-Nimbus 28", brand: "ASICS", price: 8957, image: "products/asics/3.jpg" },
   { name: "ASICS Gel-Kayano 33", brand: "ASICS", price: 12533, image: "products/asics/4.jpg" },

   { name: "New Balance Fresh Foam X 1080v14", brand: "New Balance", price: 13512, image: "products/new balance/1.jpg" },
   { name: "New Balance FuelCell Rebel v4", brand: "New Balance", price: 2499, image: "products/new balance/2.jpg" },
   { name: "New Balance FuelCell SuperComp Elite v4", brand: "New Balance", price: 13022, image: "products/new balance/3.jpg" },
   { name: "New Balance Fresh Foam X 880v14", brand: "New Balance", price: 10189, image: "products/new balance/4.jpg" },
   { name: "New Balance Fresh Foam X More v5", brand: "New Balance", price: 9274, image: "products/new balance/5.jpg" },
   

   { name: "Under Armour Velociti Elite 2", brand: "Under Armour", price: 699, image: "products/under armour/1.jpg" },
   { name: "Under Armour Charged+ Assert 11", brand: "Under Armour", price: 2457, image: "products/under armour/2.jpg" },
   { name: "UA Men Velociti Distance Running Shoes", brand: "Under Armour", price: 5997, image: "products/under armour/3.jpg" },
   { name: "Woman Under Armour Velociti Distance Running Shoes", brand: "Under Armour", price: 5678, image: "products/under armour/4.jpg" },
   { name: "UA Unisex Velociti Elite 3 6005377 Black", brand: "Under Armour", price: 7377, image: "products/under armour/5.jpg" },

   

];

const BRANDS = ["Nike", "adidas", "PUMA", "ASICS", "New Balance", "Under Armour", "Anta"];
const FREE_SHIPPING_OVER = 3500;
const SHIPPING_FEE = 150;   // change to your real fee
// Change these to the sizes you actually sell
const DEFAULT_SIZES = ["US 6", "US 6.5", "US 7", "US 7.5", "US 8", "US 8.5", "US 9", "US 9.5", "US 10", "US 10.5", "US 11", "US 11.5", "US 12"];
