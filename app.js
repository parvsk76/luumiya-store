(function () {
  const $ = (s) => document.querySelector(s);
  const INR = (n) => '₹' + Number(n).toLocaleString('en-IN');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (p) => Math.round((1 - p.price / p.mrp) * 100);
  const TINT = { Cosmetics: '#C58B4B', Garments: '#3B1D2A', Footwear: '#B85D3B' };
  const CATS = ['All', 'Cosmetics', 'Garments', 'Footwear'];
  const ui = { cat: 'All', q: '' };
  const modal = $('#modal');

  const art = (p) => p.images && p.images[0]
    ? `<img src="${esc(p.images[0])}" alt="${esc(p.title)}" loading="lazy">`
    : `<svg viewBox="0 0 300 300" role="img" aria-label="${esc(p.category)} illustration">
        <rect width="300" height="300" fill="#FAF7F2"/>
        <rect x="60" y="60" width="180" height="180" rx="28" fill="${TINT[p.category]}"/>
        <text x="150" y="165" text-anchor="middle" font-family="Playfair Display,serif" font-size="24" fill="#fff">${esc(p.category)}</text>
      </svg>`;

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1800);
  }

  function renderCats() {
    $('#cats').innerHTML = CATS.map((c) =>
      `<a href="#shop" data-cat="${c}" class="${ui.cat === c ? 'on' : ''}">${c}</a>`).join('');
    $('#categories').innerHTML = CATS.slice(1).map((c) => {
      const n = Store.products().filter((p) => p.category === c).length;
      return `<button class="cat-card" data-cat="${c}" type="button"><span>${c}</span><small>${n} items</small></button>`;
    }).join('');
  }

  function card(p) {
    const stock = p.stock > 0
      ? `<span class="badge ok">In stock (${p.stock})</span>`
      : `<span class="badge">Out of stock</span>`;
    return `<article class="card">
      <div class="thumb" data-view="${esc(p.id)}">${art(p)}</div>
      <h3 data-view="${esc(p.id)}">${esc(p.title)}</h3>
      <p class="price"><b>${INR(p.price)}</b><s>${INR(p.mrp)}</s> <span class="disc">${pct(p)}% off</span></p>
      ${stock}
      <button class="btn gold" data-add="${esc(p.id)}" ${p.stock < 1 ? 'disabled' : ''}>Add to Cart</button>
    </article>`;
  }

  function renderGrid() {
    const q = ui.q.toLowerCase();
    const list = Store.products().filter((p) =>
      (ui.cat === 'All' || p.category === ui.cat) &&
      (!q || [p.title, p.category, p.sku].join(' ').toLowerCase().includes(q)));
    $('#shopTitle').textContent = ui.cat === 'All' ? 'All Products' : ui.cat;
    $('#grid').innerHTML = list.length ? list.map(card).join('') : '<p>No products match your search.</p>';
    $('#cartCount').textContent = Store.cartCount();
    renderCats();
  }

  function open(html) {
    modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <button class="x" data-close aria-label="Close">×</button>${html}</div>`;
    modal.hidden = false;
  }
  function close() { modal.hidden = true; }

  function showDetail(id) {
    const p = Store.product(id);
    open(`<div class="detail"><div class="thumb">${art(p)}</div><div>
      <h2>${esc(p.title)}</h2>
      <p class="note">SKU ${esc(p.sku)} · HSN ${esc(p.hsn)} · GST ${p.gst}% (inclusive)</p>
      <p class="price"><b>${INR(p.price)}</b><s>${INR(p.mrp)}</s> <span class="disc">${pct(p)}% off</span></p>
      <p>${esc(p.desc)}</p>
      <p class="note">Shipping: ${p.shipping ? INR(p.shipping) : 'Free'}</p>
      <ul>${p.variants.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
      <button class="btn gold" data-add="${esc(p.id)}" ${p.stock < 1 ? 'disabled' : ''}>Add to Cart</button>
    </div></div>`);
  }

  function showCart() {
    const lines = Store.cartLines();
    if (!lines.length) return open('<h2>Your cart</h2><p>Your cart is empty.</p>');
    const t = Store.totals();
    open(`<h2>Your cart</h2>` + lines.map(({ product: p, qty }) => `
      <div class="line"><span>${esc(p.title)}</span>
        <span><button data-qty="${esc(p.id)}" data-d="-1" type="button">−</button> ${qty}
        <button data-qty="${esc(p.id)}" data-d="1" type="button">+</button></span>
        <b>${INR(p.price * qty)}</b></div>`).join('') +
      `<p>Items ${INR(t.subtotal)} · Shipping ${INR(t.shipping)}</p>
       <p><b>Total ${INR(t.total)}</b> <span class="note">(GST included in prices)</span></p>
       <button class="btn gold" id="toCheckout" type="button">Checkout</button>`);
  }

  function showCheckout() {
    open(`<h2>Delivery address</h2>
    <form id="addr" class="form">
      <label>Full name<input name="name" required></label>
      <label>Mobile (10 digits)<input name="mobile" pattern="[6-9][0-9]{9}" required></label>
      <label>Alternate phone (optional)<input name="alt" pattern="[6-9][0-9]{9}"></label>
      <label>Pincode (6 digits)<input name="pincode" id="pin" pattern="[1-9][0-9]{5}" maxlength="6" required></label>
      <label>City<input name="city" required></label>
      <label>State<input name="state" required></label>
      <label>House / Flat / Floor<input name="house" required></label>
      <label>Street / Locality<input name="street" required></label>
      <label>Landmark (optional)<input name="landmark"></label>
      <label>Address type<select name="type"><option>Home</option><option>Office</option></select></label>
      <label>Payment<select name="pay">
        <option value="RAZORPAY_TEST">Razorpay (Test Mode)</option>
        <option value="COD">Cash on Delivery</option></select></label>
      <button class="btn gold" type="submit">Place order</button>
    </form>`);
  }

  async function payRazorpay(addr) {
    const t = Store.totals();
    const live = CONFIG.WORKER_URL && CONFIG.RAZORPAY_KEY_ID && window.Razorpay;
    if (!live) {
      return confirm(`TEST MODE: simulate a successful payment of ${INR(t.total)}?`)
        ? 'SIM-' + Date.now() : null;
    }
    const post = (path, body) => fetch(CONFIG.WORKER_URL + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then((r) => r.json());
    const order = await post('/create-order', { amount: Math.round(t.total * 100) });
    return new Promise((resolve) => {
      new window.Razorpay({
        key: CONFIG.RAZORPAY_KEY_ID, order_id: order.id, name: 'LUUMIYA',
        description: 'Vaani Trading order', prefill: { name: addr.name, contact: addr.mobile },
        handler: async (res) => {
          const v = await post('/verify', res);
          resolve(v.ok ? res.razorpay_payment_id : null);
        },
        modal: { ondismiss: () => resolve(null) }
      }).open();
    });
  }

  async function submitAddr(form) {
    const f = Object.fromEntries(new FormData(form));
    const pay = f.pay; delete f.pay;
    if (pay === 'COD') return finish(f, 'COD', 'COD-' + Date.now());
    const ref = await payRazorpay(f);
    if (ref) finish(f, 'RAZORPAY TEST', ref);
    else toast('Payment not completed');
  }

  function finish(addr, mode, ref) {
    const o = Store.placeOrder(addr, mode, ref);
    open(`<h2>Thank you!</h2>
      <p>Order <b>${esc(o.id)}</b> is placed. Keep this ID to track it.</p>
      ${mode === 'RAZORPAY TEST' ? '<p class="note">Test Mode payment. No real money was charged.</p>' : ''}`);
    renderGrid();
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.close !== undefined || t === modal) return close();
    if (t.dataset.cat) { ui.cat = t.dataset.cat; renderGrid(); }
    if (t.dataset.filter) { ui.cat = t.dataset.filter; renderGrid(); }
    if (t.dataset.add) { Store.addToCart(t.dataset.add); renderGrid(); toast('Added to cart'); }
    if (t.dataset.view) showDetail(t.dataset.view);
    if (t.dataset.qty) { Store.bumpQty(t.dataset.qty, Number(t.dataset.d)); showCart(); renderGrid(); }
    if (t.id === 'cartBtn') showCart();
    if (t.id === 'toCheckout') showCheckout();
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'addr') { e.preventDefault(); submitAddr(e.target); }
    if (e.target.id === 'trackForm') {
      e.preventDefault();
      const q = new FormData(e.target).get('q');
      const found = Store.findOrders(q);
      $('#trackResult').innerHTML = found.length ? found.map((o) => `
        <div class="panel"><b>${esc(o.id)}</b> <span class="badge ok">${esc(o.status)}</span>
          <ol class="timeline">${o.timeline.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          ${o.awb ? `<p>Courier: ${esc(o.courier)} · AWB ${esc(o.awb)}</p>` : ''}
          <p>${o.items.map((i) => `${esc(i.title)} × ${i.qty}`).join(', ')}</p>
          <p class="note">Ship to: ${esc(o.address.name)}, ${esc(o.address.city)}, ${esc(o.address.state)} ${esc(o.address.pincode)}</p>
        </div>`).join('') : '<p>No order found for that ID or mobile on this device.</p>';
    }
  });

  document.addEventListener('input', async (e) => {
    if (e.target.id === 'search') { ui.q = e.target.value; renderGrid(); }
    if (e.target.id === 'pin' && e.target.value.length === 6) {
      try {
        const [d] = await fetch('https://api.postalpincode.in/pincode/' + e.target.value).then((r) => r.json());
        if (d.Status === 'Success') {
          const po = d.PostOffice[0];
          e.target.form.city.value = po.District;
          e.target.form.state.value = po.State;
        }
      } catch (_) { /* offline: user fills City and State manually */ }
    }
  });

  renderGrid();
})();
