/* LUUMIYA store: browser-side state in localStorage. */
window.CONFIG = {
  RAZORPAY_KEY_ID: 'rzp_test_U2VvaMe5UAuPsJ', // Razorpay Test Key ID (never put key_secret here)
  WORKER_URL: '',                            // Optional Cloudflare Worker URL for /create-order and /verify
  SELLER_NAME: 'Vaani Trading (LUUMIYA)',
  SELLER_STATE: 'West Bengal',               // Same state = CGST+SGST, otherwise IGST
  SELLER_ADDRESS: 'Kolkata, West Bengal, India',
  SELLER_GSTIN: '19XXXXX0000X1Z5'            // Update with your actual GSTIN before live printing
};

const Store = (() => {
  const KEY = 'luumiya_v1';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const round2 = (n) => Math.round(n * 100) / 100;

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && Array.isArray(raw.products)) return raw;
    } catch (_) {}
    return { products: clone(SEED_PRODUCTS), cart: {}, orders: [], seq: 1001 };
  }

  let db = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const product = (id) => db.products.find((p) => p.id === id);

  const cartLines = () => Object.entries(db.cart)
    .map(([id, qty]) => ({ product: product(id), qty }))
    .filter((l) => l.product);

  const totals = () => {
    let subtotal = 0, shipping = 0;
    cartLines().forEach(({ product: p, qty }) => {
      subtotal += Number(p.price) * qty;
      shipping += Number(p.shipping || 0);
    });
    return { subtotal: round2(subtotal), shipping: round2(shipping), total: round2(subtotal + shipping) };
  };

  return {
    products: () => db.products,
    product,
    addProduct(p) {
      p.id = p.id || 'LM-' + Date.now().toString(36).toUpperCase();
      p.images = Array.isArray(p.images) ? p.images.slice(0, 4) : [];
      db.products.unshift(p);
      save();
      return p;
    },
    updateProduct(id, patch) {
      const i = db.products.findIndex((p) => p.id === id);
      if (i > -1) {
        if (patch.images) patch.images = patch.images.slice(0, 4);
        db.products[i] = { ...db.products[i], ...patch };
        save();
      }
    },
    deleteProduct(id) {
      db.products = db.products.filter((p) => p.id !== id);
      delete db.cart[id];
      save();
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
        const lineTotal = round2(Number(p.price) * qty);
        const taxable = round2(lineTotal / (1 + Number(p.gst) / 100));
        const gst = round2(lineTotal - taxable);
        return {
          sku: p.sku, hsn: p.hsn, title: p.title, qty, unitPrice: Number(p.price),
          gstRate: Number(p.gst), taxable, gst,
          cgst: interstate ? 0 : round2(gst / 2),
          sgst: interstate ? 0 : round2(gst / 2),
          igst: interstate ? gst : 0
        };
      });
      cartLines().forEach(({ product: p, qty }) => { p.stock = Math.max(0, Number(p.stock) - qty); });
      const order = {
        id: 'LM' + db.seq++,
        date: new Date().toISOString(),
        status: 'Order Placed',
        timeline: ['Order Placed (' + new Date().toLocaleDateString('en-IN') + ')'],
        address,
        paymentMode,
        paymentRef,
        items,
        shipping: t.shipping,
        total: t.total,
        interstate,
        courier: '',
        awb: '',
        isReturn: false,
        returnDate: ''
      };
      db.orders.unshift(order);
      db.cart = {};
      save();
      return order;
    },
    orders: () => db.orders,
    updateOrder(id, patch) {
      const o = db.orders.find((x) => x.id === id);
      if (!o) return;
      if (patch.status && patch.status !== o.status) {
        o.timeline = o.timeline || [];
        o.timeline.push(patch.status + ' (' + new Date().toLocaleDateString('en-IN') + ')');
      }
      if (patch.status === 'Returned' && !o.isReturn) {
        o.isReturn = true;
        o.returnDate = new Date().toISOString();
      }
      Object.assign(o, patch);
      save();
    },
    findOrders(q) {
      const s = q.trim().toLowerCase();
      return db.orders.filter((o) => o.id.toLowerCase() === s || o.address.mobile === s);
    },
    reset() { localStorage.removeItem(KEY); location.reload(); }
  };
})();
