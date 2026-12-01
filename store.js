/* LUUMIYA store: browser-side state in localStorage. Replace persistence with a backend later. */
window.CONFIG = {
  RAZORPAY_KEY_ID: '',          // Test key only, e.g. 'rzp_test_xxxxxxxx'. Never put key_secret here.
  WORKER_URL: '',               // Cloudflare Worker URL for /create-order and /verify
  SELLER_STATE: 'West Bengal'   // Same state = CGST+SGST, otherwise IGST
};

const Store = (() => {
  const KEY = 'luumiya_v1';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const round2 = (n) => Math.round(n * 100) / 100;
  let db = JSON.parse(localStorage.getItem(KEY) || 'null') ||
           { products: clone(SEED_PRODUCTS), cart: {}, orders: [], seq: 1001 };

  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const product = (id) => db.products.find((p) => p.id === id);
  const cartLines = () => Object.entries(db.cart)
    .map(([id, qty]) => ({ product: product(id), qty }))
    .filter((l) => l.product);
  const totals = () => {
    let subtotal = 0, shipping = 0;
    cartLines().forEach(({ product: p, qty }) => { subtotal += p.price * qty; shipping += p.shipping; });
    return { subtotal, shipping, total: subtotal + shipping };
  };

  return {
    products: () => db.products,
    product,
    addProduct(p) {
      p.id = p.id || 'LM-' + Date.now().toString(36);
      db.products.push(p); save(); return p;
    },
    updateProduct(id, patch) {
      const i = db.products.findIndex((p) => p.id === id);
      if (i > -1) { db.products[i] = { ...db.products[i], ...patch }; save(); }
    },
    deleteProduct(id) {
      db.products = db.products.filter((p) => p.id !== id);
      delete db.cart[id]; save();
    },
    cartCount: () => Object.values(db.cart).reduce((a, b) => a + b, 0),
    addToCart(id) { db.cart[id] = (db.cart[id] || 0) + 1; save(); },
    bumpQty(id, d) {
      const q = (db.cart[id] || 0) + d;
      if (q <= 0) delete db.cart[id]; else db.cart[id] = q;
      save();
    },
    cartLines,
    totals,
    placeOrder(address, paymentMode, paymentRef) {
      const t = totals();
      const interstate = address.state.trim().toLowerCase() !== CONFIG.SELLER_STATE.toLowerCase();
      const items = cartLines().map(({ product: p, qty }) => {
        const taxable = round2((p.price * qty) / (1 + p.gst / 100));
        const gst = round2(p.price * qty - taxable);
        return {
          sku: p.sku, hsn: p.hsn, title: p.title, qty, unitPrice: p.price, gstRate: p.gst,
          taxable, gst,
          cgst: interstate ? 0 : round2(gst / 2),
          sgst: interstate ? 0 : round2(gst / 2),
          igst: interstate ? gst : 0
        };
      });
      cartLines().forEach(({ product: p, qty }) => { p.stock = Math.max(0, p.stock - qty); });
      const order = {
        id: 'LM' + db.seq++, date: new Date().toISOString(), status: 'Order Placed',
        timeline: ['Order Placed'], address, paymentMode, paymentRef, items,
        shipping: t.shipping, total: t.total, courier: '', awb: ''
      };
      db.orders.unshift(order);
      db.cart = {};
      save();
      return order;
    },
    orders: () => db.orders,
    findOrders(q) {
      const s = q.trim().toLowerCase();
      return db.orders.filter((o) => o.id.toLowerCase() === s || o.address.mobile === s);
    },
    reset() { localStorage.removeItem(KEY); location.reload(); }
  };
})();
