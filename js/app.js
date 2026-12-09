(function () {
  // Auto-inject clean, readable Google Fonts + anti-clipping base typography (fallback if not already loaded)
  (function loadCleanFonts() {
    if (!document.getElementById('luumiya-google-fonts')) {
      const p1 = document.createElement('link');
      p1.rel = 'preconnect';
      p1.href = 'https://fonts.googleapis.com';

      const p2 = document.createElement('link');
      p2.rel = 'preconnect';
      p2.href = 'https://fonts.gstatic.com';
      p2.crossOrigin = 'anonymous';

      const fontLink = document.createElement('link');
      fontLink.id = 'luumiya-google-fonts';
      fontLink.rel = 'stylesheet';
      fontLink.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap';

      document.head.append(p1, p2, fontLink);
    }

    if (!document.getElementById('luumiya-font-fix-style')) {
      const style = document.createElement('style');
      style.id = 'luumiya-font-fix-style';
      style.textContent = `
        :root {
          --font-body: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
          --font-heading: "Plus Jakarta Sans", "Inter", system-ui, sans-serif;
        }
        body {
          font-family: var(--font-body);
          font-size: clamp(0.95rem, 1vw + 0.5rem, 1.05rem);
          line-height: 1.65;
          letter-spacing: -0.005em;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
          text-rendering: optimizeLegibility;
        }
        h1, h2, h3, h4, .brand, .title, .heading {
          font-family: var(--font-heading);
          line-height: 1.3;
          letter-spacing: -0.01em;
          overflow: visible;
        }
        h1 { font-size: clamp(1.75rem, 3.2vw, 2.5rem); font-weight: 800; }
        h2 { font-size: clamp(1.35rem, 2.2vw, 1.85rem); font-weight: 700; }
        h3 { font-size: clamp(1.05rem, 1.4vw, 1.25rem); font-weight: 700; }
        .card, .price, .badge, .btn, button, input, select, textarea, label {
          font-family: var(--font-body);
          line-height: 1.45;
          letter-spacing: 0;
        }
        .price b { font-size: 1.15rem; font-weight: 700; }
        .btn, button { min-height: 40px; }
      `;
      document.head.appendChild(style);
    }
  })();

  const $ = (s, r = document) => (r || document).querySelector(s);
  const $$ = (s, r = document) => Array.from((r || document).querySelectorAll(s));
  const INR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );

  const pct = (p) => {
    const price = Number(p && p.price);
    const mrp = Number(p && p.mrp);
    if (!mrp || mrp <= 0 || !Number.isFinite(price) || !Number.isFinite(mrp) || price >= mrp) return 0;
    return Math.max(0, Math.round((1 - price / mrp) * 100));
  };

  const TINT = { Cosmetics: '#C58B4B', Garments: '#3B1D2A', Footwear: '#B85D3B' };
  const CATS = ['All', 'Cosmetics', 'Garments', 'Footwear'];
  const ui = { cat: 'All', q: '' };

  function getModal() {
    return $('#modal');
  }

  const art = (p, idx = 0) =>
    p && Array.isArray(p.images) && p.images[idx]
      ? `<img src="${esc(p.images[idx])}" alt="${esc(p.title)}" loading="lazy" decoding="async">`
      : `<svg viewBox="0 0 300 300" role="img" aria-label="${esc(p && p.category)} illustration">
          <rect width="300" height="300" fill="#FAF7F2"/>
          <rect x="52" y="52" width="196" height="196" rx="30" fill="${TINT[p && p.category] || '#3B1D2A'}"/>
          <text x="150" y="148" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="22" fill="#fff">${esc(p && p.category)}</text>
          <text x="150" y="176" text-anchor="middle" font-family="'Inter', sans-serif" font-weight="600" font-size="12" letter-spacing="0.5" fill="#F3E9DC">${esc(p && p.sku)}</text>
        </svg>`;

  function toast(msg) {
    let el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = String(msg ?? '');
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function getProducts() {
    return window.Store && typeof Store.products === 'function' ? Store.products() : [];
  }

  function getProduct(id) {
    return window.Store && typeof Store.product === 'function' ? Store.product(id) : null;
  }

  function getCartCount() {
    if (window.Store && Store.cart && typeof Store.cart.count === 'function') {
      return Store.cart.count();
    }
    if (window.Store && typeof Store.cartCount === 'function') {
      return Store.cartCount();
    }
    try {
      const c = JSON.parse(localStorage.getItem('luumiya_cart_v2') || '[]');
      return Array.isArray(c) ? c.reduce((a, b) => a + (Number(b && b.qty) || 0), 0) : 0;
    } catch (_) {
      return 0;
    }
  }

  function getCartLines() {
    if (window.Store && Store.cart && typeof Store.cart.lines === 'function') {
      return Store.cart.lines();
    }
    if (window.Store && typeof Store.cartLines === 'function') {
      return Store.cartLines();
    }
    return [];
  }

  function addItemToCart(id) {
    if (window.Store && Store.cart && typeof Store.cart.add === 'function') {
      return Store.cart.add(id, 1);
    }
    if (window.Store && typeof Store.addToCart === 'function') {
      Store.addToCart(id);
      return { ok: true };
    }
    return { ok: false, msg: 'Cart unavailable' };
  }

  function updateCartLineQty(lineKeyOrId, nextQty, delta) {
    if (window.Store && Store.cart && typeof Store.cart.setQty === 'function') {
      Store.cart.setQty(lineKeyOrId, nextQty);
      return;
    }
    if (window.Store && typeof Store.bumpQty === 'function') {
      Store.bumpQty(lineKeyOrId, delta);
    }
  }

  function getTotals(payMode) {
    if (window.Store && typeof Store.totals === 'function') {
      return Store.totals(payMode);
    }
    const lines = getCartLines();
    const subtotal = lines.reduce((a, l) => a + (Number(l.product && l.product.price) || 0) * (Number(l.qty) || 0), 0);
    return { subtotal, shipping: 0, codFee: 0, total: subtotal };
  }

  function renderCats() {
    const allProds = getProducts();
    const catsEl = $('#cats');
    if (catsEl) {
      catsEl.innerHTML = CATS.map(
        (c) => `<a href="#shop" data-cat="${esc(c)}" class="${ui.cat === c ? 'on' : ''}">${esc(c)}</a>`
      ).join('');
    }
    const categoriesEl = $('#categories');
    if (categoriesEl) {
      categoriesEl.innerHTML = CATS.slice(1)
        .map((c) => {
          const n = allProds.filter((p) => p.category === c).length;
          return `<button class="cat-card" data-cat="${esc(c)}" type="button"><span>${esc(c)}</span><small>${n} items</small></button>`;
        })
        .join('');
    }
  }

  function card(p) {
    const stockNum = Number(p.stock) || 0;
    const stock =
      stockNum > 0
        ? `<span class="badge ok">In stock (${stockNum})</span>`
        : `<span class="badge">Out of stock</span>`;
    const off = pct(p);
    return `<article class="card">
      <div class="thumb" data-view="${esc(p.id)}">${art(p, 0)}</div>
      <h3 data-view="${esc(p.id)}">${esc(p.title)}</h3>
      <p class="price"><b>${INR(p.price)}</b>${Number(p.mrp) > Number(p.price) ? `<s>${INR(p.mrp)}</s>` : ''}${off > 0 ? ` <span class="disc">${off}% off</span>` : ''}</p>
      ${stock}
      <button class="btn gold" data-add="${esc(p.id)}" type="button" ${stockNum < 1 ? 'disabled' : ''}>Add to Cart</button>
    </article>`;
  }

  function renderGrid() {
    $$('#cartCount').forEach((el) => {
      el.textContent = getCartCount();
    });
    renderCats();
    const grid = $('#grid');
    if (!grid) return;
    const q = ui.q.trim().toLowerCase();
    const list = getProducts().filter(
      (p) =>
        (ui.cat === 'All' || p.category === ui.cat) &&
        (!q || [p.title, p.category, p.sku, p.desc].filter(Boolean).join(' ').toLowerCase().includes(q))
    );
    const titleEl = $('#shopTitle');
    if (titleEl) titleEl.textContent = ui.cat === 'All' ? 'All Products' : ui.cat;
    grid.innerHTML = list.length ? list.map(card).join('') : '<p>No products match your search.</p>';
  }

  function open(html) {
    const modal = getModal();
    if (!modal) return;
    modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <button class="x" data-close type="button" aria-label="Close">×</button>${html}</div>`;
    modal.hidden = false;
  }

  function close() {
    const modal = getModal();
    if (modal) modal.hidden = true;
  }

  function showDetail(id) {
    const p = getProduct(id);
    if (!p) return;
    const stockNum = Number(p.stock) || 0;
    const off = pct(p);
    const thumbs =
      Array.isArray(p.images) && p.images.length > 1
        ? `<div class="thumbs-row">${p.images
            .map(
              (src, i) =>
                `<button type="button" class="${i === 0 ? 'active' : ''}" data-swap="${esc(p.id)}" data-idx="${i}">
            <img src="${esc(src)}" alt="View ${i + 1}">
          </button>`
            )
            .join('')}</div>`
        : '';
    open(`<div class="detail">
      <div>
        <div class="thumb" id="detailMainImg">${art(p, 0)}</div>
        ${thumbs}
      </div>
      <div>
        <h2>${esc(p.title)}</h2>
        <p class="note">SKU ${esc(p.sku)} · HSN ${esc(p.hsn)} · GST ${esc(p.gst)}% (inclusive)</p>
        <p class="price"><b>${INR(p.price)}</b>${Number(p.mrp) > Number(p.price) ? `<s>${INR(p.mrp)}</s>` : ''}${off > 0 ? ` <span class="disc">${off}% off</span>` : ''}</p>
        <p>${esc(p.desc)}</p>
        <p class="note">Shipping: ${Number(p.customShipping) > 0 ? INR(p.customShipping) : (p.shipping ? INR(p.shipping) : 'Free / Standard')}</p>
        <ul>${(Array.isArray(p.variants) ? p.variants : []).map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
        <button class="btn gold" data-add="${esc(p.id)}" type="button" ${stockNum < 1 ? 'disabled' : ''}>Add to Cart</button>
      </div>
    </div>`);
  }

  function showCart() {
    const lines = getCartLines();
    if (!lines.length) return open('<h2>Your cart</h2><p>Your cart is empty.</p>');
    const t = getTotals('ONLINE');
    open(
      `<h2>Your cart</h2>` +
        lines
          .map(
            (l) => {
              const p = l.product;
              const qty = Number(l.qty) || 1;
              const keyAttr = l.key ? `data-line-key="${esc(l.key)}"` : `data-qty="${esc(p.id)}"`;
              return `
      <div class="line"><span>${esc(p.title)}${l.size ? ` (${esc(l.size)})` : ''}</span>
        <span>
          <button ${keyAttr} data-next-qty="${qty - 1}" data-d="-1" type="button">−</button>
          <b>${qty}</b>
          <button ${keyAttr} data-next-qty="${qty + 1}" data-d="1" type="button">+</button>
        </span>
        <b>${INR((Number(p.price) || 0) * qty)}</b></div>`;
            }
          )
          .join('') +
        `<p>Items: ${INR(t.subtotal)} · Shipping: ${INR(t.shipping)}</p>
       <p><b>Total Payable: ${INR(t.total)}</b> <span class="note">(GST included in prices)</span></p>
       <button class="btn gold" id="toCheckout" type="button">Proceed to Checkout</button>`
    );
  }

  function showCheckout() {
    open(`<h2>Delivery address &amp; payment</h2>
    <form id="addr" class="form">
      <label>Full name<input name="name" placeholder="e.g. Ananya Sharma" required></label>
      <label>Mobile (10 digits)<input name="mobile" pattern="[6-9][0-9]{9}" placeholder="98XXXXXXXX" required></label>
      <label>Alternate phone (optional)<input name="alt" pattern="[6-9][0-9]{9}" placeholder="Optional"></label>
      <label>Pincode (6 digits)<input name="pincode" id="pin" pattern="[1-9][0-9]{5}" maxlength="6" placeholder="e.g. 700001" required></label>
      <label>City / District<input name="city" required></label>
      <label>State<input name="state" required></label>
      <label class="full">House / Flat / Building / Floor<input name="house" placeholder="Flat 4B, Green Residency" required></label>
      <label class="full">Street / Colony / Locality<input name="street" placeholder="MG Road, Sector 5" required></label>
      <label>Landmark (optional)<input name="landmark" placeholder="Near Metro Station"></label>
      <label>Address type<select name="type"><option>Home</option><option>Office</option></select></label>
      <label>Customer GSTIN (optional)<input name="gstin" placeholder="For B2B tax invoice"></label>
      <label>Payment mode<select name="pay">
        <option value="RAZORPAY_TEST">Razorpay (Test Mode — UPI / Card / Netbanking)</option>
        <option value="COD">Cash on Delivery (COD)</option></select></label>
      <button class="btn gold" type="submit">Place Order</button>
    </form>`);
  }

  async function payRazorpay(addr, payMode) {
    const cfg = window.CONFIG || {};
    const t = getTotals(payMode);
    const live = cfg.WORKER_URL && cfg.RAZORPAY_KEY_ID && window.Razorpay;
    if (!live) {
      return confirm(
        `RAZORPAY TEST MODE (${cfg.RAZORPAY_KEY_ID || 'Demo'}):\nSimulate successful payment of ${INR(t.total)}?`
      )
        ? 'pay_test_' + Date.now()
        : null;
    }
    const post = (path, body) =>
      fetch(String(cfg.WORKER_URL).replace(/\/$/, '') + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then((r) => r.json());
    const order = await post('/create-order', { amount: Math.round(Number(t.total || 0) * 100) });
    return new Promise((resolve) => {
      new window.Razorpay({
        key: cfg.RAZORPAY_KEY_ID,
        order_id: order.id,
        name: 'LUUMIYA',
        description: 'LUUMIYA Store Order',
        prefill: { name: addr.name, contact: addr.mobile },
        handler: async (res) => {
          const v = await post('/verify', res);
          resolve(v && v.ok ? res.razorpay_payment_id : null);
        },
        modal: { ondismiss: () => resolve(null) }
      }).open();
    });
  }

  async function submitAddr(form) {
    const f = Object.fromEntries(new FormData(form));
    const pay = f.pay;
    delete f.pay;

    if (window.Store && Store.Auth && typeof Store.Auth.user === 'function' && !Store.Auth.user()) {
      try {
        await Store.Auth.signIn();
      } catch (e) {
        toast((e && e.message) || 'Please sign in first');
        return;
      }
    }

    if (pay === 'COD') {
      await finish(f, 'COD', 'COD-' + Date.now());
      return;
    }
    const ref = await payRazorpay(f, 'ONLINE');
    if (ref) await finish(f, 'RAZORPAY TEST', ref);
    else toast('Payment cancelled or not completed');
  }

  async function finish(addr, mode, ref) {
    try {
      const normalizedMode = mode === 'COD' ? 'COD' : 'ONLINE';
      const o =
        window.Store && typeof Store.placeOrder === 'function'
          ? await Store.placeOrder(addr, normalizedMode, ref)
          : { id: 'LM-' + Date.now(), total: 0 };
      open(`<h2>Order Confirmed!</h2>
        <p>Your Order ID is <b>${esc(o.id)}</b>. Please save this ID to track your shipment.</p>
        <p class="note">Payment: ${esc(mode)} (${esc(ref)}) · Total: ${INR(o.total)}</p>
        ${mode === 'RAZORPAY TEST' ? '<p class="note">Test Mode payment — no real money was deducted.</p>' : ''}`);
      renderGrid();
    } catch (e) {
      toast((e && e.message) || 'Could not place order');
    }
  }

  document.addEventListener('click', (e) => {
    const modal = getModal();
    const t = e.target;
    if (!t) return;

    if (t.dataset.close !== undefined || (modal && t === modal)) {
      return close();
    }

    const catEl = t.closest('[data-cat]');
    if (catEl) {
      ui.cat = catEl.dataset.cat;
      renderGrid();
      return;
    }

    const filterEl = t.closest('[data-filter]');
    if (filterEl) {
      ui.cat = filterEl.dataset.filter;
      renderGrid();
      return;
    }

    const addEl = t.closest('[data-add]');
    if (addEl) {
      const res = addItemToCart(addEl.dataset.add);
      if (res && res.ok === false) {
        toast(res.msg || 'Could not add item');
        return;
      }
      renderGrid();
      toast('Added to cart');
      return;
    }

    const viewEl = t.closest('[data-view]');
    if (viewEl) {
      showDetail(viewEl.dataset.view);
      return;
    }

    const swapBtn = t.closest('[data-swap]');
    if (swapBtn) {
      const p = getProduct(swapBtn.dataset.swap);
      const idx = Number(swapBtn.dataset.idx);
      const mainImg = $('#detailMainImg');
      if (p && mainImg) {
        mainImg.innerHTML = art(p, idx);
        $$('.thumbs-row button').forEach((b) => b.classList.remove('active'));
        swapBtn.classList.add('active');
      }
      return;
    }

    const lineBtn = t.closest('[data-line-key], [data-qty]');
    if (lineBtn) {
      const keyOrId = lineBtn.dataset.lineKey || lineBtn.dataset.qty;
      const nextQty = Number(lineBtn.dataset.nextQty);
      const delta = Number(lineBtn.dataset.d) || 0;
      updateCartLineQty(keyOrId, nextQty, delta);
      showCart();
      renderGrid();
      return;
    }

    if (t.id === 'cartBtn' || t.closest('#cartBtn')) {
      showCart();
      return;
    }
    if (t.id === 'toCheckout' || t.closest('#toCheckout')) {
      showCheckout();
    }
  });

  document.addEventListener('submit', async (e) => {
    if (!e.target) return;
    if (e.target.id === 'addr') {
      e.preventDefault();
      await submitAddr(e.target);
      return;
    }

    if (e.target.id === 'trackForm') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const orderId = String(fd.get('orderId') || fd.get('q') || '').trim();
      const mobile = String(fd.get('mobile') || '').trim();
      const resultEl = $('#trackResult');
      if (!resultEl) return;

      if (window.Store && typeof Store.track === 'function') {
        const o = await Store.track(orderId, mobile);
        if (!o) {
          resultEl.innerHTML = '<p class="note" style="margin-top:10px">No order found for that Order ID or Mobile Number.</p>';
          return;
        }
        const itemsText = Array.isArray(o.items)
          ? o.items.map((i) => `${esc(i.title)} × ${esc(i.qty)}`).join(', ')
          : '';
        resultEl.innerHTML = `<div class="panel" style="margin:12px 0">
          <div class="row" style="justify-content:space-between">
            <b>Order #${esc(o.id)}</b>
            <span class="badge ok">${esc(o.status)}</span>
          </div>
          <ol class="timeline">${(o.timeline || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          ${o.awb ? `<p><b>Courier:</b> ${esc(o.courier)} · <b>AWB Tracking:</b> ${esc(o.awb)}</p>` : ''}
          <p>${itemsText} — <b>${INR(o.total)}</b></p>
          <p class="note">Destination: ${esc(o.city)}, ${esc(o.state)}</p>
        </div>`;
      } else {
        resultEl.innerHTML = '<p class="note" style="margin-top:10px">Order tracking is unavailable right now.</p>';
      }
    }
  });

  document.addEventListener('input', async (e) => {
    if (!e.target) return;
    if (e.target.id === 'search') {
      ui.q = e.target.value;
      renderGrid();
      return;
    }
    if (e.target.id === 'pin' && e.target.value.length === 6) {
      try {
        const res = await fetch('https://api.postalpincode.in/pincode/' + encodeURIComponent(e.target.value));
        const [d] = await res.json();
        if (d && d.Status === 'Success' && Array.isArray(d.PostOffice) && d.PostOffice[0]) {
          const po = d.PostOffice[0];
          if (e.target.form && e.target.form.city) e.target.form.city.value = po.District || '';
          if (e.target.form && e.target.form.state) e.target.form.state.value = po.State || '';
        }
      } catch (_) {}
    }
  });

  window.addEventListener('store:updated', renderGrid);
  window.addEventListener('cart:change', renderGrid);

  (async function initApp() {
    if (window.Store && typeof Store.init === 'function') {
      await Store.init();
    }
    renderGrid();
  })();
})();
