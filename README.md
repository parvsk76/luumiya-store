# LUUMIYA Store (Vaani Trading)

Static storefront for luumiya.com. Runs in any browser with no build step.

## Structure
- index.html: storefront, SEO meta, trust section, ad placeholder
- styles/theme.css: ivory, plum, champagne-gold design system
- js/seed-products.js: 7 dummy products (cosmetics, garments, footwear)
- js/store.js: products, cart, totals, GST split (CGST/SGST vs IGST), orders, tracking
- js/app.js: storefront UI, search, categories, detail view, cart, address form with pincode lookup, Razorpay hook, order tracking
- ads.txt: AdSense placeholder
- CNAME: custom domain for GitHub Pages

## Run locally
Open index.html in a browser, or run `python -m http.server 8000` in this folder.

## Host free on GitHub Pages
1. Create a public repo (e.g. luumiya-store) and push this folder to its root.
2. Repo Settings > Pages > Source: Deploy from branch, main, / (root).
3. Settings > Pages > Custom domain: luumiya.com (CNAME file is already included).
4. At your DNS provider, add an A record set to GitHub's Pages IPs (185.199.108.153 through 185.199.111.153), or a CNAME for www pointing to <username>.github.io.
5. Enable "Enforce HTTPS" once the certificate is issued.

## Razorpay (test mode)
1. Put only the test key id (rzp_test_...) in CONFIG.RAZORPAY_KEY_ID in js/store.js.
2. Deploy a Cloudflare Worker with the secret kept as a Worker secret, exposing /create-order (creates an order with Razorpay's Orders API) and /verify (checks the signature with HMAC SHA256 using key_secret). Put its URL in CONFIG.WORKER_URL.
3. Without these values, checkout uses a clearly labelled simulated test payment.

## Limits of this version
- Data lives in each browser's localStorage. Orders and products are not shared across devices. Add a backend (Firebase/Firestore) for real multi-device use.
- Admin panel, shipping labels, GST Excel export, image uploads, and policy pages are the next phase.
- Verify HSN codes and GST slabs with your CA before live use (footwear and apparel rates change by price).

## AdSense
Ads are kept away from Buy, Pay and Add to Cart controls and out of navigation. Add the approved ad unit inside #ad-slot-placeholder after approval and update ads.txt.

## Phase 2 additions
- admin/: seller login, product manager (add, edit, delete, up to 4 auto-compressed images with reorder), order status with courier and AWB, printable shipping labels, GST .xlsx export (monthly or custom range, sales returns, summary sheet).
- worker/: Cloudflare Worker for Razorpay /create-order and /verify. Deploy with `wrangler secret put RAZORPAY_KEY_SECRET`.
- pages/: privacy policy, terms, shipping, refund/return, contact. Fill the [bracketed] fields before going live.
- Change DEMO credentials in admin/admin.js before going live. Admin login is client-side only and is not real security. Move admin to a backend with authentication for production.
