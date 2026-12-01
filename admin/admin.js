(() => {
  const $ = (s) => document.querySelector(s);
  const INR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const round2 = (n) => Math.round(n * 100) / 100;
  const pad = (n) => String(n).padStart(2, '0');
  const localDay = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const DEMO = { user: 'admin', pass: 'change-me-now' }; // DEMO ONLY: replace before production
  const SHIP_GST = 18;
  const STATUSES = ['Order Placed', 'Packed', 'Shipped', 'Delivered', 'Return Requested', 'Returned', 'Cancelled'];
  let imgs = [];
  let editId = null;

  // ---------- Login ----------
  $('#loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get('u') === DEMO.user && f.get('p') === DEMO.pass) {
      sessionStorage.setItem('lm_admin', '1'); boot();
    } else alert('Invalid username or password');
  });
  $('#logout').addEventListener('click', () => { sessionStorage.removeItem('lm_admin'); location.reload(); });

  function boot() {
    $('#login').hidden = true; $('#app').hidden = false;
    $('#oFilter').innerHTML = '<option value="">All statuses</option>' + STATUSES.map((s) => `<option>${s}</option>`).join('');
    $('#gMonth').value = localDay(new Date().toISOString()).slice(0, 7);
    renderProducts(); renderOrders();
  }
  if (sessionStorage.getItem('lm_admin')) boot();

  // ---------- Tabs ----------
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.tab').forEach((t) => { t.hidden = t.id !== 'tab-' + b.dataset.tab; });
  }));

  // ---------- Products ----------
  const pf = $('#pForm');

  function resetForm() {
    pf.reset(); imgs = []; editId = null;
    $('#pFormTitle').textContent = 'Add product'; $('#pSubmit').textContent = 'Save product';
    renderImgs();
  }

  function fillForm(p) {
    editId = p.id;
    ['title', 'category', 'sku', 'hsn', 'gst', 'mrp', 'price', 'shipping', 'stock', 'desc', 'details', 'weight', 'dimensions']
      .forEach((k) => { pf.elements[k].value = p[k] ?? ''; });
    pf.elements.variants.value = (p.variants || []).join('\n');
    imgs = [...(p.images || [])]; renderImgs();
    $('#pFormTitle').textContent = 'Edit product'; $('#pSubmit').textContent = 'Update product';
    pf.scrollIntoView({ behavior: 'smooth' });
  }

  async function shrink(file) {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url;
    });
    URL.revokeObjectURL(url);
    const s = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  }

  pf.elements.images.addEventListener('change', async (e) => {
    const files = [...e.target.files];
    if (imgs.length + files.length > 4) {
      alert('Maximum 4 images per product'); e.target.value = ''; return;
    }
    for (const f of files) imgs.push(await shrink(f));
    e.target.value = ''; renderImgs();
  });

  function renderImgs() {
    $('#imgList').innerHTML = imgs.map((src, i) => `<div class="ti">
      <img src="${src}" alt="Product image ${i + 1}">
      <div>
        <button type="button" data-mv="${i}" data-d="-1">◀</button>
        <button type="button" data-mv="${i}" data-d="1">▶</button>
        <button type="button" data-rm="${i}">✕</button>
      </div></div>`).join('');
  }

  $('#imgList').addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.rm !== undefined) imgs.splice(+t.dataset.rm, 1);
    else if (t.dataset.mv !== undefined) {
      const i = +t.dataset.mv, j = i + Number(t.dataset.d);
      if (j >= 0 && j < imgs.length) [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    } else return;
    renderImgs();
  });

  pf.addEventListener('submit', (e) => {
    e.preventDefault();
    const g = (k) => pf.elements[k].value.trim();
    const data = {
      title: g('title'), category: g('category'), sku: g('sku').toUpperCase(), hsn: g('hsn'),
      gst: Number(g('gst')), mrp: Number(g('mrp')), price: Number(g('price')),
      shipping: Number(g('shipping') || 0), stock: Number(g('stock') || 0),
      desc: g('desc'), details: g('details'),
      variants: g('variants').split('\n').map((s) => s.trim()).filter(Boolean),
      weight: g('weight'), dimensions: g('dimensions'), images: [...imgs]
    };
    if (data.price > data.mrp) return alert('Selling price cannot be higher than MRP');
    if (Store.products().some((p) => p.sku === data.sku && p.id !== editId)) return alert('This SKU already exists');
    if (editId) Store.updateProduct(editId, data); else Store.addProduct(data);
    resetForm(); renderProducts(); alert('Product saved');
  });
  $('#pReset').addEventListener('click', resetForm);

  function renderProducts() {
    const rows = Store.products().map((p) => `<tr>
      <td>${p.images && p.images[0] ? `<img class="mini" src="${p.images[0]}" alt="">` : '—'}</td>
      <td>${esc(p.title)}<br><small>${esc(p.sku)} · ${esc(p.category)}</small></td>
      <td>${INR(p.price)} <s>${INR(p.mrp)}</s><br><small>GST ${p.gst}% · HSN ${esc(p.hsn)}</small></td>
      <td>${p.stock}</td>
      <td><button type="button" data-edit="${esc(p.id)}">Edit</button>
          <button type="button" class="danger" data-del="${esc(p.id)}">Delete</button></td>
    </tr>`).join('');
    $('#pTable tbody').innerHTML = rows || '<tr><td colspan="5">No products yet</td></tr>';
  }

  $('#pTable').addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.edit) fillForm(Store.product(t.dataset.edit));
    if (t.dataset.del && confirm('Delete this product? This cannot be undone.')) {
      Store.deleteProduct(t.dataset.del); if (editId === t.dataset.del) resetForm(); renderProducts();
    }
  });

  // ---------- Orders ----------
  function renderOrders() {
    const f = $('#oFilter').value;
    const list = Store.orders().filter((o) => !f || o.status === f);
    $('#oTable tbody').innerHTML = list.length ? list.map((o) => `<tr>
      <td><b>${esc(o.id)}</b><br><small>${new Date(o.date).toLocaleString('en-IN')}</small></td>
      <td>${esc(o.address.name)}<br><small>${esc(o.address.mobile)} · ${esc(o.address.city)}, ${esc(o.address.state)} ${esc(o.address.pincode)}</small></td>
      <td>${INR(o.total)}<br><small>${esc(o.paymentMode)}</small></td>
      <td><select data-st="${esc(o.id)}">${STATUSES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
      <td><input data-cr="${esc(o.id)}" placeholder="Courier" value="${esc(o.courier)}"><br>
          <input data-awb="${esc(o.id)}" placeholder="AWB / Tracking" value="${esc(o.awb)}"></td>
      <td><button type="button" data-save="${esc(o.id)}">Save</button>
          <button type="button" data-label="${esc(o.id)}">Label</button></td>
    </tr>`).join('') : '<tr><td colspan="6">No orders</td></tr>';
  }
  $('#oFilter').addEventListener('change', renderOrders);

  $('#oTable').addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.label) return printLabel(t.dataset.label);
    if (!t.dataset.save) return;
    const id = t.dataset.save;
    const o = Store.orders().find((x) => x.id === id);
    const status = document.querySelector(`[data-st="${id}"]`).value;
    const patch = {
      status,
      courier: document.querySelector(`[data-cr="${id}"]`).value.trim(),
      awb: document.querySelector(`[data-awb="${id}"]`).value.trim()
    };
    if (status === 'Returned' && o.status !== 'Returned') {
      patch.returnDate = new Date().toISOString();
      o.items.forEach((i) => {                       // restock returned goods once
        const p = Store.products().find((x) => x.sku === i.sku);
        if (p) Store.updateProduct(p.id, { stock: p.stock + i.qty });
      });
    }
    Store.setOrder(id, patch);
    renderOrders(); renderProducts();
    alert('Order updated');
  });

  function printLabel(id) {
    const o = Store.orders().find((x) => x.id === id);
    const a = o.address;
    const cod = o.paymentMode === 'COD';
    const rows = o.items.map((i) => `<tr><td>${esc(i.title)}</td><td>${esc(i.sku)}</td><td>${i.qty}</td></tr>`).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Label ${esc(o.id)}</title>
<style>body{font-family:Arial,sans-serif;margin:0;padding:12px}.lbl{width:100mm;border:2px solid #000;padding:8px}
h2{margin:0 0 6px;font-size:16px}table{width:100%;border-collapse:collapse;font-size:12px}
td,th{border-bottom:1px solid #999;padding:3px;text-align:left}.big{font-size:16px;font-weight:bold}
.box{border:1px dashed #000;padding:4px;margin:6px 0;font-size:12px}</style></head><body>
<div class="lbl">
  <h2>LUUMIYA · Vaani Trading</h2>
  <div class="box"><b>SHIP TO</b><br><span class="big">${esc(a.name)}</span><br>
    ${esc(a.house)}, ${esc(a.street)}${a.landmark ? ', ' + esc(a.landmark) : ''}<br>
    ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}<br>Mobile: ${esc(a.mobile)}</div>
  <div class="box"><b>Order:</b> ${esc(o.id)} &nbsp; <b>Date:</b> ${new Date(o.date).toLocaleDateString('en-IN')}<br>
    <b>Payment:</b> ${esc(o.paymentMode)} ${cod ? '(COLLECT ' + INR(o.total) + ')' : '(PAID)'}<br>
    <b>Courier:</b> ${esc(o.courier || '-')} &nbsp; <b>AWB:</b> ${esc(o.awb || '-')}</div>
  <table><tr><th>Item</th><th>SKU</th><th>Qty</th></tr>${rows}</table>
  <div class="box"><b>Shipping charge:</b> ${INR(o.shipping)}<br>
    <b>Return to:</b> Vaani Trading (LUUMIYA), [Registered address], [Phone]</div>
</div>
<script>onload = () => print();<\/script></body></html>`;
    const w = window.open('', '_blank');
    w.document.write(html); w.document.close();
  }

  // ---------- GST export ----------
  function buildGst(from, to, withReturns) {
    const rows = [];
    const add = (o, date, sign, type) => {
      const inter = o.items.length > 0 && o.items[0].igst > 0;
      o.items.forEach((i, idx) => {
        const ship = idx === 0 ? o.shipping : 0;   // order shipping booked on first line
        const shipTaxable = round2(ship / (1 + SHIP_GST / 100));
        const shipGst = round2(ship - shipTaxable);
        const sCG = inter ? 0 : round2(shipGst / 2);
        const sSG = inter ? 0 : round2(shipGst - sCG);
        const sIG = inter ? shipGst : 0;
        rows.push({
          Invoice: o.id, Date: date, Type: type, Customer: o.address.name, 'Customer State': o.address.state,
          Product: i.title, SKU: i.sku, HSN: i.hsn, Qty: sign * i.qty, 'GST %': i.gstRate,
          'Taxable Product Value': sign * i.taxable, 'Product GST': sign * i.gst,
          'Shipping Charge (incl. GST)': sign * ship, 'Shipping Taxable Value': sign * shipTaxable,
          'Shipping GST': sign * shipGst,
          CGST: sign * round2(i.cgst + sCG), SGST: sign * round2(i.sgst + sSG), IGST: sign * round2(i.igst + sIG),
          'Total Amount': sign * round2(i.taxable + i.gst + ship)
        });
      });
    };
    Store.orders().forEach((o) => {
      const sd = localDay(o.date);
      if (o.status !== 'Cancelled' && sd >= from && sd <= to) add(o, sd, 1, 'Sale');
      if (withReturns && o.status === 'Returned' && o.returnDate) {
        const rd = localDay(o.returnDate);
        if (rd >= from && rd <= to) add(o, rd, -1, 'Sales Return');
      }
    });
    return rows;
  }

  function summarize(rows) {
    const s = (k, type) => round2(rows.filter((r) => !type || r.Type === type)
      .reduce((a, r) => a + (r[k] || 0), 0));
    return [
      ['Sale lines', rows.filter((r) => r.Type === 'Sale').length],
      ['Gross sales incl. GST', s('Total Amount', 'Sale')],
      ['Sales returns incl. GST', s('Total Amount', 'Sales Return')],
      ['Net sales incl. GST', s('Total Amount')],
      ['Taxable product value (net)', s('Taxable Product Value')],
      ['Shipping charges incl. GST (net)', s('Shipping Charge (incl. GST)')],
      ['Shipping taxable value (net)', s('Shipping Taxable Value')],
      ['CGST (net)', s('CGST')],
      ['SGST (net)', s('SGST')],
      ['IGST (net)', s('IGST')],
      ['Net GST payable (after returns)', round2(s('CGST') + s('SGST') + s('IGST'))]
    ];
  }

  $('#gstExport').addEventListener('click', () => {
    const mode = document.querySelector('input[name="gm"]:checked').value;
    let from, to;
    if (mode === 'month') {
      const m = $('#gMonth').value;
      if (!m) return alert('Select a month');
      const [y, mo] = m.split('-').map(Number);
      from = `${m}-01`; to = `${m}-${pad(new Date(y, mo, 0).getDate())}`;
    } else {
      from = $('#gFrom').value; to = $('#gTo').value;
      if (!from || !to || from > to) return alert('Select a valid date range');
    }
    const rows = buildGst(from, to, $('#gReturns').checked);
    $('#gstPreview').textContent =
      `${rows.filter((r) => r.Type === 'Sale').length} sale lines and ` +
      `${rows.filter((r) => r.Type === 'Sales Return').length} return lines for ${from} to ${to}.`;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,
      XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: 'No transactions in this period' }]), 'GST Details');
    XLSX.utils.book_append_sheet(wb,
      XLSX.utils.aoa_to_sheet([['Particulars', 'Amount'], ...summarize(rows)]), 'Summary');
    XLSX.writeFile(wb, `LUUMIYA_GST_${from}_to_${to}.xlsx`);
  });
})();
