/* Live products are managed in Admin and loaded from Firestore.
   Keep this as a safe fallback array when no local seed items are bundled. */
if (!Array.isArray(window.SEED_PRODUCTS)) {
  window.SEED_PRODUCTS = [];
}

var SEED_PRODUCTS = window.SEED_PRODUCTS;
