(function () {
  const { $, $$, INR, esc, toast, art } = UI;
  const A = Store.Admin;
  const STATUSES = ['Order Placed', 'Packed', 'Shipped', 'Delivered', 'Return Requested', 'Returned', 'Cancelled'];
  const r2 = (n) => Math.round(n * 100) / 100;
  const dkey = (iso) => new Date(iso).toLocaleDateString('en-CA');
  const fdate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const state = { view: 'dashboard', products: [], orders: [], messages: [], sel: new Set(), ofilter: { status: 'ALL', q: '' }, pfilter: { cat: 'ALL', q: '' } };
  let draftImages = ['', '', '', ''];
  const TITLES = { dashboard: 'Dashboard', products: 'Products', orders: 'Orders', messages: 'Messages', gst: 'GST reports', settings: 'Settings' };

  /* ---------------- auth ---------------- */
  async function gate() {
    $('#modeTag').textContent = A.mode === 'firebase' ? 'Live database' : 'Demo mode';
    $('#modeTag').classList.toggle('live', A.mode === 'firebase');
    $('#demoBanner').hidden = A.mode === 'firebase';
    const authed = await A.isAuthed();
    $('#loginGate').hidden = authed; $('#app').hidden = !authed;
    if (authed) { await loadAll(); show(state.view); const ed = new URLSearchParams(location.search).get('edit'); if (ed && state.products.find((p) => p.id === ed)) { show('products'); productForm(state.products.find((p) => p.id === ed)); } return; }
    const first = A.mode === 'local' && !(await A.hasLocalPassword());
    $('#emailRow').hidden = A.mode !== 'firebase'; $('#confirmRow').hidden = !first; $('#googleAdmin').hidden = A.mode !== 'firebase';
    $('#gateTitle').textContent = first ? 'Create admin password' : 'Seller admin';
    $('#gateHint').textContent = first ? 'First time here. Choose a password of at least 8 characters. It is stored only in this browser.' : (A.mode === 'firebase' ? 'Sign in with the admin email you created in Firebase, or use Google if the admin email is a Google account.' : 'Enter your admin password.');
    $('#loginBtn').textContent = first ? 'Create password and continue' : 'Sign in';
    $('#loginForm').dataset.first = first ? '1' : '';
  }
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), err = $('#loginErr'); err.textContent = '';
    try {
      if (e.target.dataset.first) {
        if (f.pass.length < 8) return (err.textContent = 'Use at least 8 characters.');
        if (f.pass !== f.pass2) return (err.textContent = 'Passwords do not match.');
        await A.setLocalPassword(f.pass);
      } else if (A.mode === 'firebase') await A.login(f.email, f.pass);
      else await A.login(f.pass);
      e.target.reset(); gate();
    } catch (x) { err.textContent = A.mode === 'firebase' ? (/not the store admin/.test(x.message) ? x.message : 'Could not sign in. Check your email and password.') : 'Wrong password.'; }
  });
  $('#googleAdmin').addEventListener('click', async () => { try { await A.login('google'); gate(); } catch (x) { $('#loginErr').textContent = x.message; } });
  $('#logoutBtn').addEventListener('click', async () => { await A.logout(); gate(); });

  async function loadAll() {
    const [p, o, m] = await Promise.all([A.allProducts(), A.listOrders(), A.listMessages().catch(() => [])]);
    state.products = p; state.orders = o; state.messages = m; pills();
  }
  function pills() {
    const pend = state.orders.filter((o) => o.status === 'Order Placed').length, unread = state.messages.filter((m) => !m.read).length;
    $('#pendPill').hidden = !pend; $('#pendPill').textContent = pend; $('#msgPill').hidden = !unread; $('#msgPill').textContent = unread;
  }

  /* ---------------- modal ---------------- */
  const modal = $('#modal');
  const open = (html, wide) => { modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" ${wide ? 'style="max-width:900px"' : ''}><button class="x" data-close aria-label="Close" type="button">×</button>${html}</div>`; modal.hidden = false; };
  const close = () => { modal.hidden = true; modal.innerHTML = ''; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });

  /* ---------------- navigation ---------------- */
  function show(v) {
    state.view = v; $$('.side nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    $('#viewTitle').textContent = TITLES[v]; $('#side').classList.remove('open');
    ({ dashboard, products, orders, messages, gst, settings })[v](); $('#view').focus({ preventScroll: true });
  }
  $('.side nav').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
  $('#sideBtn').addEventListener('click', () => $('#side').classList.toggle('open'));

  /* ---------------- dashboard ---------------- */
  function dashboard() {
    const live = state.orders.filter((o) => o.status !== 'Cancelled');
    const today = dkey(new Date().toISOString()), days = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(dkey(d.toISOString())); }
    const byDay = Object.fromEntries(days.map((d) => [d, 0]));
    live.forEach((o) => { const k = dkey(o.date); if (k in byDay) byDay[k] += o.total; });
    const net30 = live.filter((o) => !o.isReturn && Date.now() - new Date(o.date) < 30 * 864e5);
    const rev30 = net30.reduce((a, o) => a + o.total, 0);
    const todayOrders = live.filter((o) => dkey(o.date) === today).length;
    const pend = state.orders.filter((o) => o.status === 'Order Placed' || o.status === 'Packed').length;
    const low = state.products.filter((p) => p.active !== false && p.stock <= 5).sort((a, b) => a.stock - b.stock);
    const max = Math.max(1, ...Object.values(byDay)), W = 640, H = 200, bw = W / 14;
    const bars = days.map((d, i) => { const h = Math.round((byDay[d] / max) * (H - 40)); return `<g><rect class="bar-rect ${d === today ? 'today' : ''}" x="${i * bw + 8}" y="${H - 22 - h}" width="${bw - 16}" height="${h}" rx="3"><title>${d}: ${INR(byDay[d])}</title></rect><text x="${i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${d.slice(8)}</text></g>`; }).join('');
    $('#view').innerHTML = `
      <div class="kpis"><div class="kpi"><small>Sales, last 30 days</small><strong>${INR(rev30)}</strong><span>${net30.length} orders, excl. returns</span></div>
        <div class="kpi"><small>Orders today</small><strong>${todayOrders}</strong><span>${state.orders.length} in total</span></div>
        <div class="kpi"><small>To dispatch</small><strong>${pend}</strong><span>Placed or packed</span></div>
        <div class="kpi"><small>Low stock items</small><strong>${low.length}</strong><span>5 or fewer left</span></div></div>
      <div class="cols"><div class="card"><h2>Sales, last 14 days</h2><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily sales for the last 14 days. Highest day ${INR(max)}">${bars}</svg></div>
        <div class="card"><h2>Low stock</h2>${low.length ? low.slice(0, 7).map((p) => `<p style="display:flex;justify-content:space-between;gap:10px;margin:0 0 8px"><span>${esc(p.title)}</span><span class="badge ${p.stock ? 'warn' : 'bad'}">${p.stock ? p.stock + ' left' : 'Sold out'}</span></p>`).join('') : '<p class="hint">All products are well stocked.</p>'}</div></div>
      <div class="card"><h2>Recent orders</h2>${state.orders.length ? `<div class="tbl" style="border:0"><table class="t"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>${state.orders.slice(0, 6).map((o) => `<tr><td><b>${esc(o.id)}</b><div class="sub">${fdate(o.date)}</div></td><td>${esc(o.address.name)}<div class="sub">${esc(o.address.city)}, ${esc(o.address.state)}</div></td><td>${INR(o.total)}</td><td>${statusBadge(o)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">No orders yet. When a customer places one, it appears here.</p>'}</div>`;
  }
  const statusBadge = (o) => `<span class="badge ${o.status === 'Delivered' ? 'ok' : (o.status === 'Cancelled' || o.isReturn) ? 'bad' : 'warn'}">${esc(o.status)}</span>`;

  /* ---------------- products ---------------- */
  function products() {
    const f = state.pfilter, q = f.q.toLowerCase();
    const list = state.products.filter((p) => (f.cat === 'ALL' || p.category === f.cat) && (!q || (p.title + p.sku).toLowerCase().includes(q)));
    $('#view').innerHTML = `<div class="toolrow"><input id="pq" type="search" placeholder="Search title or SKU" value="${esc(f.q)}" class="grow" aria-label="Search products">
      <select id="pc" aria-label="Category"><option value="ALL">All categories</option>${Store.categories().map((c) => `<option ${f.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <button class="btn gold" id="newProd" type="button">Add product</button></div>
      <div class="tbl"><table class="t"><thead><tr><th></th><th>Product</th><th>Category</th><th>HSN / GST</th><th class="num">MRP / Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.length ? list.map((p) => `<tr><td><span class="thumb">${art(p)}</span></td><td><b>${esc(p.title)}</b><div class="sub">SKU ${esc(p.sku)} · ${(p.images || []).filter(Boolean).length}/4 photos</div></td><td>${esc(p.category)}</td><td>${esc(p.hsn)}<div class="sub">${p.gst}%</div></td><td class="num"><s class="sub">${INR(p.mrp)}</s><br><b>${INR(p.price)}</b></td>
      <td><span class="badge ${p.stock > 5 ? 'ok' : p.stock ? 'warn' : 'bad'}">${p.stock}</span></td><td>${p.active === false ? '<span class="badge">Hidden</span>' : '<span class="badge ok">Live</span>'}${p.featured ? ' <span class="badge">Featured</span>' : ''}</td>
      <td><div class="acts"><button class="btn ghost sm" data-edit="${esc(p.id)}" type="button">Edit</button><button class="btn ghost sm" data-dup="${esc(p.id)}" type="button">Duplicate</button><button class="btn ghost sm" data-tog="${esc(p.id)}" type="button">${p.active === false ? 'Show' : 'Hide'}</button><button class="btn danger sm" data-del="${esc(p.id)}" type="button">Delete</button></div></td></tr>`).join('') : `<tr><td colspan="8" class="hint" style="padding:30px;text-align:center">${state.products.length ? 'No products match your search.' : 'Your catalogue is empty. Add your first product, or <button class="btn ghost sm" data-seed type="button">load 7 sample products</button>.'}</td></tr>`}</tbody></table></div>`;
    $('#pq').addEventListener('input', (e) => { f.q = e.target.value; products(); const i = $('#pq'); i.focus(); i.setSelectionRange(f.q.length, f.q.length); });
    $('#pc').addEventListener('change', (e) => { f.cat = e.target.value; products(); });
  }

  const GST_HINT = { Cosmetics: 'Skincare HSN 3304, GST usually 18%.', Garments: 'Apparel up to ₹2,500 per piece is usually 5%, above that 18%. Confirm HSN with your CA.', Footwear: 'Footwear up to ₹2,500 per pair is usually 5%, above that 18%. Confirm HSN with your CA.' };
  function productForm(ex, asNew) {
    const p = ex || { id: '', title: '', category: 'Cosmetics', sku: '', hsn: '3304', gst: 18, mrp: '', price: '', stock: 20, weight: 200, featured: false, active: true, desc: '', specs: [], sizes: [], colors: [], origin: 'India', maker: 'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable: false, images: [] };
    draftImages = [0, 1, 2, 3].map((i) => (p.images || [])[i] || '');
    open(`<h2>${ex && !asNew ? 'Edit product' : 'Add product'}</h2><form id="pform" class="fg" novalidate>
      <input type="hidden" name="pid" value="${esc(p.id)}">
      <label class="f full">Product title<input name="title" value="${esc(p.title)}" required></label>
      <label class="f">Category<select name="category" id="pcat">${Store.categories().map((c) => `<option ${p.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="f">SKU<input name="sku" value="${esc(p.sku)}" placeholder="LM-COS-004" required></label>
      <label class="f">HSN code<input name="hsn" value="${esc(p.hsn)}" required></label>
      <label class="f">GST rate<select name="gst">${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${Number(p.gst) === r ? 'selected' : ''}>${r}%</option>`).join('')}</select></label>
      <p class="hint full" id="gstHint" style="margin:-6px 0 0">${GST_HINT[p.category]}</p>
      <label class="f">MRP (₹)<input name="mrp" type="number" min="1" step="0.01" value="${esc(p.mrp)}" required></label>
      <label class="f">Selling price (₹, GST included)<input name="price" type="number" min="1" step="0.01" value="${esc(p.price)}" required></label>
      <label class="f">Stock quantity<input name="stock" type="number" min="0" value="${esc(p.stock)}" required></label>
      <label class="f">Weight (grams)<input name="weight" type="number" min="1" value="${esc(p.weight || 200)}"></label>
      <label class="f full">Description<textarea name="desc" required>${esc(p.desc)}</textarea></label>
      <label class="f full">Details, one per line<small>Material, key ingredients, net quantity, shelf life, wash care…</small><textarea name="specs">${esc((p.specs || []).join('\n'))}</textarea></label>
      <label class="f">Sizes<small>Comma separated, e.g. S, M, L, XL. Leave empty if none.</small><input name="sizes" value="${esc((p.sizes || []).join(', '))}"></label>
      <label class="f">Colours<small>Comma separated. Leave empty if none.</small><input name="colors" value="${esc((p.colors || []).join(', '))}"></label>
      <label class="f">Country of origin<input name="origin" value="${esc(p.origin || 'India')}" required></label>
      <label class="f">Manufacturer, packer or marketer<input name="maker" value="${esc(p.maker || '')}"></label>
      <div class="full" style="display:flex;gap:22px;flex-wrap:wrap">
        <label class="chk"><input type="checkbox" name="active" ${p.active !== false ? 'checked' : ''}> Visible in store</label>
        <label class="chk"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> Feature on homepage</label>
        <label class="chk"><input type="checkbox" name="returnable" ${p.returnable ? 'checked' : ''}> Returnable</label></div>
      <div class="full"><div class="lbl" style="font-weight:700;font-size:.9rem;margin-bottom:6px">Photos (up to 4, first is the cover)</div><div class="slots" id="slots"></div></div>
      <p class="err full" id="perr" role="alert"></p>
      <div class="full"><button class="btn gold" type="submit">${ex && !asNew ? 'Save changes' : 'Publish product'}</button></div></form>`);
    slots();
  }
  const slots = () => { const w = $('#slots'); if (!w) return; w.innerHTML = draftImages.map((s, i) => `<div class="slot">${s ? `<img src="${esc(s)}" alt="Photo ${i + 1}">` : `<div class="ph">Photo ${i + 1}</div>`}<input type="file" accept="image/*" data-img="${i}" aria-label="Upload photo ${i + 1}">${s ? `<button type="button" class="btn danger sm block" data-rmimg="${i}" style="margin-top:6px">Remove</button>` : ''}</div>`).join(''); };
  const compress = (file) => new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
      const max = 900; let w = im.width, h = im.height; if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); res(c.toDataURL('image/jpeg', 0.8)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
  const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

  async function saveProduct(form) {
    const f = Object.fromEntries(new FormData(form)), err = $('#perr'); err.textContent = '';
    const mrp = Number(f.mrp), price = Number(f.price);
    if (!f.title.trim() || !f.sku.trim() || !f.desc.trim()) return (err.textContent = 'Title, SKU and description are required.');
    if (!(price > 0) || !(mrp > 0)) return (err.textContent = 'Enter a valid MRP and selling price.');
    if (price > mrp) return (err.textContent = 'Selling price cannot be higher than MRP.');
    if (!/^\d{4,8}$/.test(f.hsn.trim())) return (err.textContent = 'HSN code should be 4 to 8 digits.');
    if (state.products.some((x) => x.sku === f.sku.trim() && x.id !== f.pid)) return (err.textContent = 'Another product already uses this SKU.');
    const old = state.products.find((x) => x.id === f.pid) || {};
    const p = { ...old, id: f.pid, title: f.title.trim(), category: f.category, sku: f.sku.trim(), hsn: f.hsn.trim(), gst: Number(f.gst), mrp, price, stock: Math.max(0, parseInt(f.stock, 10) || 0), weight: Number(f.weight) || 200,
      desc: f.desc.trim(), specs: f.specs.split('\n').map((s) => s.trim()).filter(Boolean), sizes: list(f.sizes), colors: list(f.colors), origin: f.origin.trim() || 'India', maker: f.maker.trim(),
      active: form.active.checked, featured: form.featured.checked, returnable: form.returnable.checked, images: draftImages.filter(Boolean) };
    try { await A.saveProduct(p); await loadAll(); close(); toast(f.pid ? 'Product saved' : 'Product published'); products(); } catch (x) { err.textContent = x.message; }
  }

  /* ---------------- orders ---------------- */
  function orders() {
    const f = state.ofilter, q = f.q.toLowerCase();
    const list = state.orders.filter((o) => (f.status === 'ALL' || o.status === f.status) && (!q || (o.id + o.address.name + o.address.mobile).toLowerCase().includes(q)));
    $('#view').innerHTML = `<div class="toolrow"><input id="oq" type="search" class="grow" placeholder="Search order ID, name or mobile" value="${esc(f.q)}" aria-label="Search orders">
      <select id="os" aria-label="Status"><option value="ALL">All statuses</option>${STATUSES.map((s) => `<option ${f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button class="btn ghost" id="selPend" type="button">Select to dispatch</button>
      <button class="btn gold" id="printSel" type="button" ${state.sel.size ? '' : 'disabled'}>Print ${state.sel.size || ''} label${state.sel.size === 1 ? '' : 's'}</button></div>
      <div class="tbl"><table class="t"><thead><tr><th></th><th>Order</th><th>Customer</th><th>Items</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.length ? list.map((o) => `<tr><td><input type="checkbox" data-sel="${esc(o.id)}" ${state.sel.has(o.id) ? 'checked' : ''} aria-label="Select ${esc(o.id)}" style="width:auto"></td>
      <td><b>${esc(o.id)}</b><div class="sub">${fdate(o.date)}</div></td>
      <td><b>${esc(o.address.name)}</b><div class="sub">${esc(o.address.mobile)}<br>${esc(o.address.city)}, ${esc(o.address.state)} ${esc(o.address.pincode)}</div></td>
      <td>${o.items.map((i) => esc(i.title) + (i.size || i.color ? ` <span class="sub">(${[i.size, i.color].filter(Boolean).map(esc).join(', ')})</span>` : '') + ' × ' + i.qty).join('<br>')}</td>
      <td class="num"><b>${INR(o.total)}</b><div class="sub">${o.paymentMode === 'COD' ? 'COD' : 'Prepaid'}</div></td>
      <td>${statusBadge(o)}${o.awb ? `<div class="sub">${esc(o.courier)}<br>${esc(o.awb)}</div>` : ''}</td>
      <td><div class="acts"><button class="btn ghost sm" data-view-o="${esc(o.id)}" type="button">Manage</button><button class="btn ghost sm" data-label="${esc(o.id)}" type="button">Label</button><button class="btn ghost sm" data-inv="${esc(o.id)}" type="button">Invoice</button></div></td></tr>`).join('') : '<tr><td colspan="7" class="hint" style="padding:30px;text-align:center">No orders found.</td></tr>'}</tbody></table></div>`;
    $('#oq').addEventListener('input', (e) => { f.q = e.target.value; orders(); const i = $('#oq'); i.focus(); i.setSelectionRange(f.q.length, f.q.length); });
    $('#os').addEventListener('change', (e) => { f.status = e.target.value; orders(); });
  }
  const getOrder = (id) => state.orders.find((o) => o.id === id);

  function orderModal(id) {
    const o = getOrder(id); if (!o) return; const a = o.address;
    open(`<h2>Order ${esc(o.id)}</h2><div class="det"><div><h3 style="font-size:1rem">Ship to</h3><p class="small">${esc(a.name)}<br>${esc(a.house)}, ${esc(a.street)}${a.landmark ? '<br>Landmark: ' + esc(a.landmark) : ''}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}<br>Mobile ${esc(a.mobile)}${a.alt ? ', ' + esc(a.alt) : ''}<br>${esc(a.email || '')}${a.gstin ? '<br>GSTIN ' + esc(a.gstin) : ''}</p>
      <p class="small"><a href="https://wa.me/91${esc(a.mobile)}" target="_blank" rel="noopener">Message on WhatsApp</a>${a.email ? ` · <a href="mailto:${esc(a.email)}?subject=${encodeURIComponent('Your LUUMIYA order ' + o.id)}">Email</a>` : ''}</p></div>
      <div><dl class="kv"><div><dt>Placed</dt><dd>${fdate(o.date)}</dd></div><div><dt>Payment</dt><dd>${o.paymentMode === 'COD' ? 'Cash on delivery' : 'Prepaid'}</dd></div>${o.paymentMode !== 'COD' ? `<div><dt>Payment ref</dt><dd>${esc(o.paymentRef)}</dd></div>` : ''}
      <div><dt>Subtotal</dt><dd>${INR(o.subtotal ?? o.total)}</dd></div><div><dt>Shipping</dt><dd>${INR(o.shipping)}</dd></div>${o.codFee ? `<div><dt>COD fee</dt><dd>${INR(o.codFee)}</dd></div>` : ''}<div><dt><b>Total</b></dt><dd><b>${INR(o.total)}</b></dd></div><div><dt>Tax type</dt><dd>${o.interstate ? 'IGST' : 'CGST + SGST'}</dd></div></dl></div></div>
      <form id="oform" class="fg" style="margin-top:18px"><input type="hidden" name="oid" value="${esc(o.id)}">
      <label class="f">Status<select name="status">${STATUSES.map((s) => `<option ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label class="f">Courier<input name="courier" value="${esc(o.courier || '')}" placeholder="Delhivery, India Post, Shiprocket…"></label>
      <label class="f full">Tracking / AWB number<input name="awb" value="${esc(o.awb || '')}"></label>
      <p class="hint full" style="margin:0">Cancelled and Returned orders put their items back into stock. Returned orders create a credit note in the GST report.</p>
      <p class="err full" id="oerr" role="alert"></p><div class="full"><button class="btn gold" type="submit">Save order</button></div></form>
      <h3 style="font-size:1rem;margin-top:20px">History</h3><ol class="timeline">${(o.timeline || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`);
  }

  /* ---- printable documents ---- */
  const win = (title, css, html) => {
    const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print documents');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0}${css}.bar{text-align:center;padding:10px}@media print{.bar{display:none}}</style></head><body><div class="bar"><button onclick="print()" style="padding:9px 20px;font-weight:700;cursor:pointer">Print or save as PDF</button></div>${html}</body></html>`); w.document.close();
  };
  const addrLines = (o) => { const a = o.address; return `${esc(a.house)}, ${esc(a.street)}${a.landmark ? ', ' + esc(a.landmark) : ''}<br>${esc(a.city)}, ${esc(a.state)} - <b>${esc(a.pincode)}</b>`; };
  const labelHtml = (o) => `<div class="lb"><div class="h"><div><b style="font-size:20px;letter-spacing:3px">LUUMIYA</b><br><small>${esc(CONFIG.LEGAL_NAME)}</small></div><div class="pay">${o.paymentMode === 'COD' ? 'COD<br>' + INR(o.total) : 'PREPAID'}</div></div>
    <div class="s"><small>DELIVER TO</small><br><b style="font-size:17px">${esc(o.address.name)}</b><br>${addrLines(o)}<br>Phone: <b>${esc(o.address.mobile)}</b></div>
    <div class="s"><b>Order:</b> ${esc(o.id)} &nbsp; <b>Date:</b> ${fdate(o.date)}${o.courier ? `<br><b>${esc(o.courier)}</b> AWB ${esc(o.awb)}` : ''}<br><b>Weight:</b> ${o.items.reduce((a, i) => a + (Store.product(i.id)?.weight || state.products.find((p) => p.id === i.id)?.weight || 0) * i.qty, 0)} g</div>
    <table><tr><th>Item</th><th>SKU</th><th>Qty</th></tr>${o.items.map((i) => `<tr><td>${esc(i.title)}${i.size || i.color ? ' (' + [i.size, i.color].filter(Boolean).map(esc).join(', ') + ')' : ''}</td><td>${esc(i.sku)}</td><td>${i.qty}</td></tr>`).join('')}</table>
    <div class="code">${esc(o.id)}</div>
    <div class="s" style="border:0;font-size:10px"><b>Return address:</b> ${esc(CONFIG.LEGAL_NAME)}, ${esc(CONFIG.SELLER_ADDRESS)}${CONFIG.SELLER_PHONE ? ' · ' + esc(CONFIG.SELLER_PHONE) : ''}${CONFIG.SELLER_GSTIN ? ' · GSTIN ' + esc(CONFIG.SELLER_GSTIN) : ''}</div></div>`;
  const labelCss = '@page{size:4in 6in;margin:0}.lb{width:4in;height:6in;border:2px solid #000;padding:.14in;page-break-after:always;font-size:12px;display:flex;flex-direction:column;gap:6px;overflow:hidden}.h{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #000;padding-bottom:6px}.pay{border:2px solid #000;padding:5px 9px;font-weight:700;text-align:center;font-size:14px}.s{border-bottom:1px solid #000;padding-bottom:6px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #000;padding:3px;text-align:left}.code{font:700 22px monospace;letter-spacing:4px;text-align:center;border:1px dashed #000;padding:8px}';
  const printLabels = (ids) => { const os = ids.map(getOrder).filter(Boolean); if (os.length) win('Labels', labelCss, os.map(labelHtml).join('')); };

  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'], TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
  const three = (n) => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + two(n % 100) : '') : two(n));
  function words(n) {
    n = Math.round(n * 100); let rs = Math.floor(n / 100); const ps = n % 100; if (!rs && !ps) return 'Zero Rupees Only';
    const parts = []; [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']].forEach(([d, l]) => { if (rs >= d) { parts.push(three(Math.floor(rs / d)) + ' ' + l); rs %= d; } });
    if (rs) parts.push(three(rs));
    return 'Rupees ' + parts.join(' ') + (ps ? ' and ' + two(ps) + ' Paise' : '') + ' Only';
  }
  function invoice(id) {
    const o = getOrder(id); if (!o) return; const a = o.address, tax = o.interstate;
    const rows = o.items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.title)}${i.size || i.color ? '<br><small>' + [i.size, i.color].filter(Boolean).map(esc).join(', ') + '</small>' : ''}</td><td>${esc(i.hsn)}</td><td class="r">${i.qty}</td><td class="r">${(i.unitPrice / (1 + i.gstRate / 100)).toFixed(2)}</td><td class="r">${i.taxable.toFixed(2)}</td><td class="r">${i.gstRate}%</td><td class="r">${tax ? i.igst.toFixed(2) : (i.cgst + i.sgst).toFixed(2)}</td><td class="r">${(i.unitPrice * i.qty).toFixed(2)}</td></tr>`).join('');
    const chg = r2((o.shipping || 0) + (o.codFee || 0));
    const shipRow = chg ? `<tr><td></td><td>Shipping and handling</td><td></td><td class="r">1</td><td class="r">${o.shipTaxable.toFixed(2)}</td><td class="r">${o.shipTaxable.toFixed(2)}</td><td class="r">${o.shipRate}%</td><td class="r">${o.shipGst.toFixed(2)}</td><td class="r">${chg.toFixed(2)}</td></tr>` : '';
    const taxable = r2(o.items.reduce((s, i) => s + i.taxable, 0) + (o.shipTaxable || 0)), cg = r2(o.items.reduce((s, i) => s + i.cgst, 0) + (o.shipCgst || 0)), sg = r2(o.items.reduce((s, i) => s + i.sgst, 0) + (o.shipSgst || 0)), ig = r2(o.items.reduce((s, i) => s + i.igst, 0) + (o.shipIgst || 0));
    const gstin = CONFIG.SELLER_GSTIN;
    win('Invoice ' + o.id, '@page{size:A4;margin:12mm}.inv{max-width:190mm;margin:auto;padding:8mm;font-size:12px}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #444;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee}.r{text-align:right}.two{display:flex;gap:16px}.two>div{flex:1;border:1px solid #444;padding:8px}.tot td{font-weight:700}small{color:#444}',
      `<div class="inv"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><h1>${gstin ? 'TAX INVOICE' : 'INVOICE'}</h1><b style="font-size:16px">${esc(CONFIG.LEGAL_NAME)}</b> (LUUMIYA)<br>${esc(CONFIG.SELLER_ADDRESS)}<br>${gstin ? 'GSTIN: <b>' + esc(gstin) + '</b><br>' : ''}${CONFIG.SELLER_PHONE ? esc(CONFIG.SELLER_PHONE) + ' · ' : ''}${esc(CONFIG.SUPPORT_EMAIL)}</div>
      <div style="text-align:right"><b>Invoice no:</b> INV-${esc(o.id)}<br><b>Date:</b> ${fdate(o.date)}<br><b>Order ID:</b> ${esc(o.id)}<br><b>Payment:</b> ${o.paymentMode === 'COD' ? 'Cash on delivery' : 'Prepaid (' + esc(o.paymentRef) + ')'}</div></div>
      <div class="two" style="margin-top:12px"><div><b>Bill to / Ship to</b><br>${esc(a.name)}<br>${addrLines(o)}<br>Mobile: ${esc(a.mobile)}${a.gstin ? '<br>GSTIN: ' + esc(a.gstin) : ''}</div><div><b>Place of supply:</b> ${esc(a.state)}<br><b>Supply type:</b> ${tax ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'}<br><b>Reverse charge:</b> No</div></div>
      <table><thead><tr><th>#</th><th>Description</th><th>HSN</th><th class="r">Qty</th><th class="r">Rate (₹)</th><th class="r">Taxable (₹)</th><th class="r">GST</th><th class="r">Tax (₹)</th><th class="r">Amount (₹)</th></tr></thead><tbody>${rows}${shipRow}</tbody>
      <tfoot><tr class="tot"><td colspan="5" class="r">Total</td><td class="r">${taxable.toFixed(2)}</td><td></td><td class="r">${r2(cg + sg + ig).toFixed(2)}</td><td class="r">${o.total.toFixed(2)}</td></tr></tfoot></table>
      <p style="margin-top:10px">${tax ? 'IGST: ₹' + ig.toFixed(2) : 'CGST: ₹' + cg.toFixed(2) + ' · SGST: ₹' + sg.toFixed(2)}</p><p><b>Amount in words:</b> ${words(o.total)}</p>
      <p><small>Unit rate and amounts include GST. This is a computer generated invoice and does not require a signature. Goods once sold can be returned only as per the return policy at ${esc(CONFIG.SITE_URL)}/pages/refund-policy.html. Subject to Kolkata jurisdiction.</small></p></div>`);
  }

  /* ---------------- messages ---------------- */
  function messages() {
    $('#view').innerHTML = state.messages.length ? state.messages.map((m) => `<div class="card" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(m.name)}</b> ${m.read ? '' : '<span class="badge warn">New</span>'}<div class="sub small muted">${fdate(m.date)} · <a href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: your message to LUUMIYA')}">${esc(m.email)}</a>${m.phone ? ' · ' + esc(m.phone) : ''}${m.orderId ? ' · Order ' + esc(m.orderId) : ''}</div></div>
      <div class="acts"><button class="btn ghost sm" data-mread="${esc(m.id)}" type="button">${m.read ? 'Mark unread' : 'Mark read'}</button><button class="btn danger sm" data-mdel="${esc(m.id)}" type="button">Delete</button></div></div><p style="margin:12px 0 0;white-space:pre-wrap">${esc(m.message)}</p></div>`).join('')
      : '<div class="empty"><h3>No messages yet</h3><p class="muted">Messages from your contact page will appear here.</p></div>';
  }

  /* ---------------- GST ---------------- */
  function gstRows() {
    const month = $('#gm')?.value || '', from = $('#gf')?.value || '', to = $('#gt')?.value || '', type = $('#gtype')?.value || 'ALL', rows = [];
    const inRange = (d) => !((month && !d.startsWith(month)) || (from && d < from) || (to && d > to));
    state.orders.forEach((o) => {
      if (o.status === 'Cancelled') return;
      const emit = (sign, dStr, kind) => {
        if (!inRange(dStr)) return;
        const base = { 'Invoice / CN No.': (sign < 0 ? 'CN-' : 'INV-') + o.id, 'Order ID': o.id, 'Date': dStr, 'Type': kind, 'Customer': o.address.name, 'Place of supply': o.address.state, 'Customer GSTIN': o.address.gstin || 'URP', 'Payment': o.paymentMode };
        o.items.forEach((i) => rows.push({ ...base, 'Item': i.title, 'SKU': i.sku, 'HSN': i.hsn, 'Qty': sign * i.qty, 'Taxable (₹)': sign * i.taxable, 'GST rate %': i.gstRate, 'CGST (₹)': sign * i.cgst, 'SGST (₹)': sign * i.sgst, 'IGST (₹)': sign * i.igst, 'Invoice value (₹)': sign * r2(i.unitPrice * i.qty) }));
        const chg = r2((o.shipping || 0) + (o.codFee || 0));
        if (chg) rows.push({ ...base, 'Item': 'Shipping and handling', 'SKU': '', 'HSN': '', 'Qty': 0, 'Taxable (₹)': sign * o.shipTaxable, 'GST rate %': o.shipRate, 'CGST (₹)': sign * o.shipCgst, 'SGST (₹)': sign * o.shipSgst, 'IGST (₹)': sign * o.shipIgst, 'Invoice value (₹)': sign * chg });
      };
      if (type !== 'RETURNS') emit(1, dkey(o.date), 'Sale');
      if (o.isReturn && type !== 'SALES') emit(-1, dkey(o.returnDate || o.date), 'Credit note (return)');
    });
    return rows;
  }
  const sum = (rows, k) => r2(rows.reduce((a, r) => a + r[k], 0));
  function gst() {
    $('#view').innerHTML = `<div class="card"><h2>Sales, returns and GST</h2><p class="hint">Sales appear in the month of the order. Returned orders also create a negative credit note in the month of return. Cancelled orders are excluded. Seller state: <b>${esc(CONFIG.SELLER_STATE)}</b>. Same-state orders split into CGST + SGST, other states use IGST.</p>
      <div class="fg" style="margin-top:12px"><label class="f">Month<input type="month" id="gm"></label><label class="f">Include<select id="gtype"><option value="ALL">Sales and credit notes</option><option value="SALES">Sales only</option><option value="RETURNS">Credit notes only</option></select></label>
      <label class="f">From date<input type="date" id="gf"></label><label class="f">To date<input type="date" id="gt"></label>
      <div class="full"><button class="btn gold" id="gx" type="button">Download Excel report</button></div></div><div id="gp" style="margin-top:18px"></div></div>`;
    gstPreview();
  }
  function gstPreview() {
    const rows = gstRows(), box = $('#gp'); if (!box) return;
    if (!rows.length) { box.innerHTML = '<p class="hint">No transactions match these filters.</p>'; return; }
    box.innerHTML = `<p><b>${rows.length}</b> lines · Taxable <b>${INR(sum(rows, 'Taxable (₹)'))}</b> · GST <b>${INR(r2(sum(rows, 'CGST (₹)') + sum(rows, 'SGST (₹)') + sum(rows, 'IGST (₹)')))}</b> · Net value <b>${INR(sum(rows, 'Invoice value (₹)'))}</b></p>
      <div class="tbl"><table class="t"><thead><tr><th>Document</th><th>Date</th><th>Item</th><th>HSN</th><th class="num">Taxable</th><th class="num">CGST</th><th class="num">SGST</th><th class="num">IGST</th><th class="num">Total</th></tr></thead><tbody>${rows.slice(0, 200).map((r) => `<tr><td>${esc(r['Invoice / CN No.'])}</td><td>${r.Date}</td><td>${esc(r.Item)}</td><td>${esc(r.HSN)}</td><td class="num">${r['Taxable (₹)']}</td><td class="num">${r['CGST (₹)']}</td><td class="num">${r['SGST (₹)']}</td><td class="num">${r['IGST (₹)']}</td><td class="num"><b>${r['Invoice value (₹)']}</b></td></tr>`).join('')}</tbody></table></div>${rows.length > 200 ? '<p class="hint">Showing first 200 lines. The Excel file has all of them.</p>' : ''}`;
  }
  function gstExport() {
    const rows = gstRows(); if (!rows.length) return toast('No records in this period');
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Sales_Register');
    const g = {}; rows.filter((r) => r.HSN).forEach((r) => { const k = r.HSN + '|' + r['GST rate %']; const x = g[k] ||= { HSN: r.HSN, 'GST rate %': r['GST rate %'], Qty: 0, 'Taxable (₹)': 0, 'CGST (₹)': 0, 'SGST (₹)': 0, 'IGST (₹)': 0, 'Value (₹)': 0 }; x.Qty += r.Qty; x['Taxable (₹)'] += r['Taxable (₹)']; x['CGST (₹)'] += r['CGST (₹)']; x['SGST (₹)'] += r['SGST (₹)']; x['IGST (₹)'] += r['IGST (₹)']; x['Value (₹)'] += r['Invoice value (₹)']; });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(Object.values(g).map((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v])))), 'HSN_Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Seller: CONFIG.LEGAL_NAME, GSTIN: CONFIG.SELLER_GSTIN || 'Not set', State: CONFIG.SELLER_STATE, Lines: rows.length, 'Taxable (₹)': sum(rows, 'Taxable (₹)'), 'CGST (₹)': sum(rows, 'CGST (₹)'), 'SGST (₹)': sum(rows, 'SGST (₹)'), 'IGST (₹)': sum(rows, 'IGST (₹)'), 'Net value (₹)': sum(rows, 'Invoice value (₹)') }]), 'Summary');
    const tag = $('#gm').value || ($('#gf').value ? $('#gf').value + '_to_' + ($('#gt').value || 'now') : 'All');
    XLSX.writeFile(wb, 'LUUMIYA_GST_' + tag + '.xlsx'); toast('Excel downloaded');
  }

  /* ---------------- settings ---------------- */
  function settings() {
    const s = Store.settings();
    $('#view').innerHTML = `<div class="setgrid"><div>
      <form class="card" id="sform"><h2>Store rules</h2><div class="fg">
        <label class="f">Shipping fee (₹)<input name="shippingFee" type="number" min="0" value="${esc(s.shippingFee)}"></label>
        <label class="f">Free shipping above (₹)<input name="freeShipAbove" type="number" min="0" value="${esc(s.freeShipAbove)}"></label>
        <label class="chk full"><input type="checkbox" name="codEnabled" ${s.codEnabled ? 'checked' : ''}> Accept cash on delivery</label>
        <label class="f">COD handling fee (₹)<input name="codFee" type="number" min="0" value="${esc(s.codFee)}"></label>
        <label class="f">Max COD order value (₹)<input name="codMax" type="number" min="0" value="${esc(s.codMax)}"></label>
        <label class="f">Return window (days)<input name="returnDays" type="number" min="0" value="${esc(s.returnDays)}"></label>
        <label class="f full">Announcement bar text<small>Leave empty to hide the bar.</small><input name="announcement" value="${esc(s.announcement)}" maxlength="140"></label>
        <p class="hint full" style="margin:0">If you change shipping or return rules, also update the Shipping Policy and Refund Policy pages so that they match.</p>
        <div class="full"><button class="btn gold" type="submit">Save settings</button></div></div></form></div>
      <div><div class="card" style="margin-bottom:18px"><h2>Business details</h2><dl class="kv"><div><dt>Seller</dt><dd>${esc(CONFIG.LEGAL_NAME)}</dd></div><div><dt>State</dt><dd>${esc(CONFIG.SELLER_STATE)}</dd></div><div><dt>GSTIN</dt><dd>${esc(CONFIG.SELLER_GSTIN || 'Not set')}</dd></div><div><dt>Phone</dt><dd>${esc(CONFIG.SELLER_PHONE || 'Not set')}</dd></div><div><dt>Email</dt><dd>${esc(CONFIG.SUPPORT_EMAIL)}</dd></div><div><dt>Online payments</dt><dd>${CONFIG.WORKER_URL && CONFIG.RAZORPAY_KEY_ID ? 'Razorpay on' : 'Off (COD only)'}</dd></div><div><dt>AdSense</dt><dd>${CONFIG.ADSENSE_CLIENT ? 'Connected' : 'Not connected'}</dd></div></dl>
        <p class="hint" style="margin-top:12px">These are shared with the footer, policies and invoices, so they live in <code>js/config.js</code>. Edit that file and upload it to GitHub.</p></div>
      ${A.mode === 'local' ? `<div class="card"><h2>Backup (demo mode)</h2><p class="hint">Your data lives in this browser only. Download a backup regularly.</p><div class="acts"><button class="btn ghost" id="bk" type="button">Download backup</button><label class="btn ghost" style="cursor:pointer">Restore backup<input type="file" id="rs" accept=".json" hidden></label><button class="btn danger" id="rst" type="button">Reset demo data</button></div></div>` : `<div class="card"><h2>Live database</h2><p class="hint">Connected to Firebase project <b>${esc(CONFIG.FIREBASE.projectId)}</b>. Orders from every customer device appear in the Orders tab.</p></div>`}</div></div>`;
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.dataset.close !== undefined || t === modal) return close();
    if (t.id === 'newProd') return productForm(null);
    const ed = t.closest('[data-edit]'); if (ed) return productForm(state.products.find((p) => p.id === ed.dataset.edit));
    const dp = t.closest('[data-dup]');
    if (dp) { const o = state.products.find((p) => p.id === dp.dataset.dup); return productForm({ ...JSON.parse(JSON.stringify(o)), id: '', title: o.title + ' (copy)', sku: o.sku + '-COPY', active: false, featured: false }, true); }
    const tg = t.closest('[data-tog]');
    if (tg) { const o = state.products.find((p) => p.id === tg.dataset.tog); await A.saveProduct({ ...o, active: o.active === false }); await loadAll(); products(); return toast(o.active === false ? 'Product is now live' : 'Product hidden from store'); }
    if (t.closest('[data-seed]')) { for (const sp of SEED_PRODUCTS) await A.saveProduct(JSON.parse(JSON.stringify(sp))); await loadAll(); products(); return toast('Sample products added'); }
    const dl = t.closest('[data-del]');
    if (dl && confirm('Delete this product permanently? Hide it instead if you may sell it again.')) { await A.deleteProduct(dl.dataset.del); await loadAll(); products(); toast('Product deleted'); }
    const ri = t.closest('[data-rmimg]'); if (ri) { draftImages[Number(ri.dataset.rmimg)] = ''; slots(); }
    const vo = t.closest('[data-view-o]'); if (vo) orderModal(vo.dataset.viewO);
    const lb = t.closest('[data-label]'); if (lb) printLabels([lb.dataset.label]);
    const iv = t.closest('[data-inv]'); if (iv) invoice(iv.dataset.inv);
    if (t.id === 'selPend') { state.orders.filter((o) => o.status === 'Order Placed' || o.status === 'Packed').forEach((o) => state.sel.add(o.id)); orders(); }
    if (t.id === 'printSel') printLabels([...state.sel]);
    const mr = t.closest('[data-mread]'); if (mr) { const m = state.messages.find((x) => x.id === mr.dataset.mread); await A.setMessageRead(m.id, !m.read); m.read = !m.read; pills(); messages(); }
    const md = t.closest('[data-mdel]'); if (md && confirm('Delete this message?')) { await A.deleteMessage(md.dataset.mdel); state.messages = state.messages.filter((x) => x.id !== md.dataset.mdel); pills(); messages(); }
    if (t.id === 'gx') gstExport();
    if (t.id === 'bk') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([A.exportData()], { type: 'application/json' })); a.download = 'luumiya-backup-' + dkey(new Date().toISOString()) + '.json'; a.click(); }
    if (t.id === 'rst' && confirm('Delete ALL demo products, orders and messages in this browser?')) A.resetLocal();
  });
  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.img !== undefined && t.files[0]) { try { draftImages[Number(t.dataset.img)] = await compress(t.files[0]); slots(); } catch (_) { toast('Could not read that image'); } }
    if (t.dataset.sel) { t.checked ? state.sel.add(t.dataset.sel) : state.sel.delete(t.dataset.sel); const b = $('#printSel'); b.disabled = !state.sel.size; b.textContent = 'Print ' + (state.sel.size || '') + ' label' + (state.sel.size === 1 ? '' : 's'); }
    if (t.id === 'pcat') { $('#gstHint').textContent = GST_HINT[t.value]; const f = t.form; if (!f.pid.value) { f.hsn.value = { Cosmetics: '3304', Garments: '6109', Footwear: '6404' }[t.value]; f.gst.value = t.value === 'Cosmetics' ? 18 : 5; } }
    if (['gm', 'gtype', 'gf', 'gt'].includes(t.id)) gstPreview();
    if (t.id === 'rs' && t.files[0]) { try { A.importData(await t.files[0].text()); } catch (x) { toast(x.message); } }
  });
  document.addEventListener('submit', async (e) => {
    const t = e.target;
    if (t.id === 'pform') { e.preventDefault(); saveProduct(t); }
    if (t.id === 'oform') {
      e.preventDefault(); const f = Object.fromEntries(new FormData(t)), o = getOrder(f.oid);
      if (f.status === 'Shipped' && !f.awb.trim() && !confirm('No tracking number entered. Mark as shipped anyway?')) return;
      try { const n = await A.updateOrder(o, { status: f.status, courier: f.courier.trim(), awb: f.awb.trim() }); state.orders[state.orders.findIndex((x) => x.id === n.id)] = n; await loadAll(); close(); show(state.view); toast('Order updated'); }
      catch (x) { $('#oerr').textContent = 'Could not save: ' + x.message; }
    }
    if (t.id === 'sform') {
      e.preventDefault(); const f = new FormData(t), n = (k) => Math.max(0, Number(f.get(k)) || 0);
      try { await A.saveSettings({ shippingFee: n('shippingFee'), freeShipAbove: n('freeShipAbove'), codEnabled: t.codEnabled.checked, codFee: n('codFee'), codMax: n('codMax'), returnDays: n('returnDays'), announcement: String(f.get('announcement')).trim() }); toast('Settings saved'); }
      catch (x) { toast('Could not save: ' + x.message); }
    }
  });

  Store.init().then(gate).catch((e) => { console.error(e); document.body.insertAdjacentHTML('afterbegin', '<p style="padding:20px;color:#a31f2b">Could not connect to the database. Check your Firebase config in js/config.js.</p>'); });
})();
