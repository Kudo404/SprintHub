# Sprint Supply

A running-shoe storefront built with vanilla HTML, CSS, JavaScript and JSON.

## Requirements
- Visual Studio Code
- A modern browser
- VS Code Live Server extension (recommended)

## Run locally
1. Extract the project folder.
2. Open the `sprint-supply` folder in VS Code.
3. Install the **Live Server** extension if you do not already have it.
4. Right-click `index.html` and choose **Open with Live Server**.
5. The storefront should open in your browser. Customer pages: `/login.html`, `/register.html`, `/account.html`, `/cart.html`, `/checkout.html` and `/info.html`. Product details use `/product.html?id=ss-001`. The store admin is at `/admin.html`.

Do not open `index.html` directly with `file://`. ES modules and JSON fetch requests need a local HTTP server.

## Current foundation
- Responsive athletic storefront shell
- Light/dark theme toggle
- Product catalog loaded from `data/products.json`
- Product search and brand/category/size/price filters
- Product detail pages with size and color selection
- Wishlist persistence
- Cart drawer and full cart page with quantity/removal controls
- LocalStorage persistence layer
- Basic cart count persistence
- Customer registration and login
- Password hashes derived with browser PBKDF2 (not production authentication)
- Persistent browser login session using LocalStorage
- Checkout with delivery details, validation, COD / GCash / Maya selection and an order confirmation page
- Orders that check stock, reduce inventory and are saved in the browser
- Customer account page: order history, wishlist and profile / password management
- Store admin: live stats, add / edit / delete products, stock levels and order status updates (cancelling an order returns its stock)
- Shared footer and a Help & Information page (shipping, returns, size guide, contact)

## Current limitations
This is a frontend-only demonstration. Authentication, payment processing, checkout, admin authorization, customer data and inventory are not secure or production-ready. LocalStorage authentication is only a learning/demo flow: users can inspect or modify browser storage, there is no trusted server, and the password hash does not make client-side authentication secure. Do not use real passwords or personal data. Never collect real passwords or payment details in this prototype. A backend and trusted payment provider are required before accepting real orders.

## Admin access
The first account created in a browser is the store administrator and can open `/admin.html`. Other accounts see an access message. Because all data lives in browser storage, this is a convenience gate and not security. Use "Reset catalog" in the admin to restore the original products from `data/products.json`.

## Data
- `data/*.json` contains starter catalog/configuration data.
- Browser-side user changes belong in LocalStorage; a browser cannot write changes back into static JSON files.
