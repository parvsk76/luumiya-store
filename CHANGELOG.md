# Optimisation & SEO fixes (9 Dec 2026)

## Indexing / SEO
- product.html shell is now indexable (was noindex). Each product sets its own canonical `/product?id=...` (created if missing); the wrong static canonical to `/product` is removed.
- Removed fake `/product` breadcrumb item; schema offer URL now matches the canonical (`/product?id=`).
- track.html: removed self-canonical on a noindex page (still noindex).
- robots.txt: removed Disallow on /cart, /checkout, /account so their `noindex` tags can be read by Google. /admin/ still blocked.
- All internal links are clean URLs (no `.html`, no duplicate `pages/x.html` vs `/pages/x`).
- `_redirects`: 301 from every old `.html` URL to its clean URL.
- sitemap.xml validated: every URL maps to an existing file.

## Performance / loading
- Firebase: script loads time out after 15s; auth waits max 8s; Firestore sync max 12s. A timeout now shows the page instead of hanging, and triggers a re-render.
- Firestore offline persistence enabled (faster repeat visits).
- Product JPEGs re-encoded (progressive, q80): 422 KB -> 391 KB, same size and names.

## Layout stability (CLS)
- Hero images: width/height now match real 800x1000 ratio (was 380x1000, 477x1000, 438x1000).
- Product card images: intrinsic width/height added.

## Headers
- HSTS, X-Frame-Options SAMEORIGIN, COOP same-origin-allow-popups (keeps Google sign-in popup working), Permissions-Policy.
- Images cached 30 days; JS/CSS cached 1 day.

## Docs
- README: seller state corrected to Haryana (Hansi), matching js/config.js.

## Still to do (needs you)
- Razorpay: config.js has a LIVE key and WORKER_URL set. Confirm this is intended before real customers pay.
- Product pages are rendered in JS from Firestore. For full SEO, pre-render or generate product sitemap entries from Firestore.
- ads.txt: add the publisher line after AdSense approval.
- Google Fonts is still an external request; self-hosting would remove it.
