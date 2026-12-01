# LUUMIYA Store (Vaani Trading) — Complete GitHub Pages Project

Complete static e-commerce storefront + Seller Admin Panel for `luumiya.com`.

## Folder Structure
- `index.html` — Main Customer Storefront (Cosmetics, Garments, Footwear, Cart, Checkout, Order Tracking)
- `CNAME` — Custom domain (`luumiya.com`) for GitHub Pages
- `ads.txt` — Google AdSense publisher verification file
- `styles/theme.css` — Ivory, Plum, and Champagne Gold design system
- `js/seed-products.js` — Pre-loaded dummy catalog across Cosmetics, Garments & Footwear
- `js/store.js` — Products, Cart, GST split (`CGST`/`SGST` vs `IGST`), Orders & Tracking state
- `js/app.js` — Storefront UI, 4-image gallery switcher, Pincode auto-fill, Razorpay Test Mode & Tracking
- `admin/index.html` & `admin/admin.js` — Meesho-style Seller Admin Panel (4-photo upload, Add/Edit/Delete listings, 4x6 Shipping Label PDF/Print, Monthly & Period GST `.xlsx` Excel Report with Shipping & Sales Returns)
- `pages/` — AdSense & e-commerce legal pages (`privacy-policy.html`, `terms.html`, `shipping-policy.html`, `refund-policy.html`, `contact.html`)

## How to Deploy on GitHub Pages
1. Extract this ZIP and upload all files/folders directly to the root of your `luumiya-store` repository.
2. Open **Settings → Pages** and ensure Branch is `main` and folder is `/ (root)`.
3. Storefront opens at `https://luumiya.com/` and Admin Panel opens at `https://luumiya.com/admin/`.
