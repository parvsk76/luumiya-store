(function () {
  // Change these demo credentials before production deployment
  const ADMIN_USER = 'admin';
  const ADMIN_PASS = 'luumiya2026';

  const $ = (s) => document.querySelector(s);
  const INR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const modal = $('#modal');
  let draftImages = ['', '', '', ''];

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2200);
  }

  function open(html) {
    modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <button class="x" data-close aria-label="Close">×</button>${html}</div>`;
    modal.hidden = false;
  }
  function close() { modal.hidden = true; }

  // Auth Gate
  function checkAuth() {
    const ok = sessionStorage.getItem('luumiya_admin_auth') === '1';
    $('#loginGate').hidden = ok;
    $('#adminApp').hidden = !ok;
    $('#logoutBtn').hidden = !ok;
    if (ok) renderAll();
  }

  $('#loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get('user') === ADMIN_USER && f.get('pass') === ADMIN_PASS) {
      sessionStorage.setItem('luumiya_admin_auth', '1');
      checkAuth();
    } else {
      toast('Invalid admin credentials');
    }
  });

  $('#logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('luumiya_admin_auth');
    checkAuth();
  });

  // Compress uploaded image to keep localStorage lightweight
  function compressImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const max = 600;
          let w = img.width, h = img.height;
          if (w > max || h > max) {
            if (w > h) { h = Math.round(h * max / w); w = max; }
            else { w = Math.round(w * max / h); h = max; }
          }
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderStats() {
    const prods = Store.products();
    const orders = Store.orders();
    const sales = orders.filter((o) => o.status !== 'Cancelled' && !o.isReturn)
      .reduce((a, o) => a + Number(o.total || 0), 0);
    const pending = orders.filter((o) => o.status === 'Order Placed' || o.status === 'Packed').length;
    const returns = orders.filter((o) => o.isReturn || o.status === 'Returned').length;
    $('#statsBar').innerHTML = `
      <div class="stat-card"><small>Total Products</small><strong>${prods.length}</strong></div>
      <div class="stat-card"><small>Total Orders</small><strong>${orders.length}</strong></div>
      <div class="stat-card"><small>Pending Dispatch</small><strong>${pending}</strong></div>
      <div class="stat-card"><small>Net Sales Value</small><strong>${INR(sales)}</strong></div>
      <div class="stat-card"><small>Sales Returns</small><strong>${returns}</strong></div>
    `;
  }

  function renderProducts() {
    $('#prodTable').innerHTML = Store.products().map((p) => `
      <tr>
        <td>${p.images && p.images[0]
          ? `<img src="${esc(p.images[0])}" style="width:48px;height:48px;object-fit:cover;border-radius:8px">`
          : `<span class="badge">${esc(p.category)}</span>`}
          <div class="note">${(p.images || []).filter(Boolean).length}/4 pics</div>
        </td>
        <td><b>${esc(p.title)}</b><div class="note">SKU: ${esc(p.sku)}</div></td>
        <td>${esc(p.category)}</td>
        <td>HSN ${esc(p.hsn)}<div class="note">GST ${p.gst}%</div></td>
        <td><s>${INR(p.mrp)}</s> <b>${INR(p.price)}</b></td>
        <td>${p.shipping ? INR(p.shipping) : 'Free'}</td>
        <td><span class="badge ${p.stock > 5 ? 'ok' : 'warn'}">${p.stock} left</span></td>
        <td>
          <button class="btn ghost sm" data-edit="${esc(p.id)}" type="button">Edit</button>
          <button class="btn danger sm" data-del="${esc(p.id)}" type="button">Delete</button>
        </td>
      </tr>`).join('');
  }

  function openProductForm(existing) {
    const p = existing || {
      id: '', title: '', category: 'Cosmetics', sku: '', hsn: '3304', gst: 18,
      mrp: '', price: '', shipping: 0, stock: 20, weight: 200, desc: '',
      variants: ['Pack Size: Standard'], images: []
    };
    draftImages = [p.images?.[0] || '', p.images?.[1] || '', p.images?.[2] || '', p.images?.[3] || ''];

    open(`<h2>${existing ? 'Edit Product' : 'Add New Product'}</h2>
      <form id="prodForm" class="form">
        <input type="hidden" name="id" value="${esc(p.id)}">
        <label class="full">Product Title<input name="title" value="${esc(p.title)}" required></label>
        <label>Category
          <select name="category">
            ${['Cosmetics', 'Garments', 'Footwear'].map((c) =>
              `<option ${p.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </label>
        <label>SKU Code<input name="sku" value="${esc(p.sku)}" placeholder="LM-COS-004" required></label>
        <label>HSN Code<input name="hsn" value="${esc(p.hsn)}" placeholder="3304 / 6204 / 6404" required></label>
        <label>GST Slab (%)
          <select name="gst">
            ${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${Number(p.gst) === r ? 'selected' : ''}>${r}%</option>`).join('')}
          </select>
        </label>
        <label>MRP (₹)<input name="mrp" type="number" min="1" value="${esc(p.mrp)}" required></label>
        <label>Selling Price (₹, GST incl.)<input name="price" type="number" min="1" value="${esc(p.price)}" required></label>
        <label>Shipping Charge (₹, 0 = Free)<input name="shipping" type="number" min="0" value="${esc(p.shipping)}"></label>
        <label>Stock Quantity<input name="stock" type="number" min="0" value="${esc(p.stock)}" required></label>
        <label>Net Weight (grams)<input name="weight" type="number" min="10" value="${esc(p.weight || 200)}"></label>
        <label class="full">Product Description<textarea name="desc" required>${esc(p.desc)}</textarea></label>
        <label class="full">Specifications / Variants (one per line)
          <textarea name="variants">${esc((p.variants || []).join('\n'))}</textarea>
        </label>
        <div class="full">
          <div style="font-size:13px;font-weight:600;color:var(--muted);margin-bottom:6px">Product Photos (Up to 4 Images)</div>
          <div class="img-slots" id="imgSlots"></div>
        </div>
        <button class="btn gold" type="submit">${existing ? 'Update Product' : 'Save & Publish Product'}</button>
      </form>`);
    renderImgSlots();
  }

  function renderImgSlots() {
    const wrap = $('#imgSlots');
    if (!wrap) return;
    wrap.innerHTML = draftImages.map((src, i) => `
      <div class="img-slot">
        ${src ? `<img src="${esc(src)}" alt="Slot ${i + 1}">` : `<div style="height:72px;display:flex;align-items:center;justify-content:center;color:var(--muted)">Photo ${i + 1}</div>`}
        <input type="file" accept="image/*" data-img-idx="${i}" style="font-size:11px;padding:4px">
        ${src ? `<button type="button" class="btn danger sm" data-clear-img="${i}" style="margin-top:4px;width:100%">Remove</button>` : ''}
      </div>`).join('');
  }

  function renderOrders() {
    const filter = $('#orderStatusFilter').value;
    const list = Store.orders().filter((o) => filter === 'ALL' || o.status === filter);
    $('#orderTable').innerHTML = list.length ? list.map((o) => `
      <tr>
        <td><b>${esc(o.id)}</b><div class="note">${new Date(o.date).toLocaleDateString('en-IN')}</div></td>
        <td>
          <b>${esc(o.address.name)}</b> (${esc(o.address.mobile)})
          <div class="note">${esc(o.address.house)}, ${esc(o.address.street)}, ${esc(o.address.city)}, ${esc(o.address.state)} - ${esc(o.address.pincode)}</div>
        </td>
        <td>${o.items.map((i) => `${esc(i.title)} × ${i.qty}`).join('<br>')}</td>
        <td><b>${INR(o.total)}</b><div class="note">${esc(o.paymentMode)}</div></td>
        <td>
          <span class="badge ${o.status === 'Delivered' ? 'ok' : (o.isReturn ? 'danger' : 'warn')}">${esc(o.status)}</span>
          ${o.awb ? `<div class="note">${esc(o.courier)}: ${esc(o.awb)}</div>` : ''}
        </td>
        <td>
          <div class="row">
            <button class="btn gold sm" data-label="${esc(o.id)}" type="button">Shipping Label</button>
            <button class="btn ghost sm" data-manage-order="${esc(o.id)}" type="button">Update</button>
          </div>
        </td>
      </tr>`).join('') : '<tr><td colspan="6" class="note">No orders found in this status.</td></tr>';
  }

  function openOrderModal(id) {
    const o = Store.orders().find((x) => x.id === id);
    if (!o) return;
    open(`<h2>Update Order #${esc(o.id)}</h2>
      <form id="orderUpdateForm" class="form">
        <input type="hidden" name="id" value="${esc(o.id)}">
        <label>Order Status
          <select name="status">
            ${['Order Placed', 'Packed', 'Shipped', 'Delivered', 'Return Requested', 'Returned', 'Cancelled'].map((s) =>
              `<option ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </label>
        <label>Courier Partner<input name="courier" value="${esc(o.courier || '')}" placeholder="Delhivery / Shiprocket / India Post"></label>
        <label class="full">AWB / Tracking Number<input name="awb" value="${esc(o.awb || '')}" placeholder="AWB123456789"></label>
        <button class="btn gold" type="submit">Save Order Status</button>
      </form>`);
  }

  function downloadShippingLabel(id) {
    const o = Store.orders().find((x) => x.id === id);
    if (!o) return;
    const win = window.open('', '_blank', 'width=480,height=680');
    const itemsHtml = o.items.map((i) =>
      `<tr><td>${esc(i.title)}</td><td>${esc(i.sku)}</td><td>${i.qty}</td><td>₹${(i.unitPrice * i.qty).toFixed(2)}</td></tr>`).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>Label-${esc(o.id)}</title>
      <style>
        body{font-family:Arial,sans-serif;margin:12px;color:#111}
        .box{border:2px solid #000;padding:12px;max-width:400px;margin:auto}
        .hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #000;padding-bottom:8px}
        .badge{border:2px solid #000;padding:4px 8px;font-weight:bold;font-size:14px}
        .sec{border-bottom:1px solid #000;padding:8px 0;font-size:13px}
        table{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}
        th,td{border:1px solid #000;padding:4px;text-align:left}
        .barcode{font-family:monospace;font-size:18px;letter-spacing:3px;text-align:center;padding:8px;border:1px dashed #000;margin-top:8px}
        @media print{.no-print{display:none}}
      </style></head><body>
      <div class="box">
        <div class="hdr">
          <div><strong style="font-size:18px">LUUMIYA</strong><br><small>${esc(CONFIG.SELLER_NAME)}</small></div>
          <div class="badge">${o.paymentMode === 'COD' ? 'COD: ₹' + o.total : 'PREPAID'}</div>
        </div>
        <div class="sec">
          <strong>DELIVER TO:</strong><br>
          <strong style="font-size:15px">${esc(o.address.name)}</strong><br>
          ${esc(o.address.house)}, ${esc(o.address.street)}<br>
          ${o.address.landmark ? 'Landmark: ' + esc(o.address.landmark) + '<br>' : ''}
          ${esc(o.address.city)}, ${esc(o.address.state)} - <strong>${esc(o.address.pincode)}</strong><br>
          Phone: <strong>${esc(o.address.mobile)}</strong>
        </div>
        <div class="sec">
          <strong>Order ID:</strong> ${esc(o.id)} &nbsp;|&nbsp; <strong>Date:</strong> ${new Date(o.date).toLocaleDateString('en-IN')}<br>
          ${o.courier ? `<strong>Courier:</strong> ${esc(o.courier)} | <strong>AWB:</strong> ${esc(o.awb)}<br>` : ''}
          <strong>Invoice Total (incl. GST &amp; Shipping ₹${o.shipping}):</strong> ₹${Number(o.total).toFixed(2)}
        </div>
        <table><thead><tr><th>Item</th><th>SKU</th><th>Qty</th><th>Total</th></tr></thead><tbody>${itemsHtml}</tbody></table>
        <div class="barcode">*${esc(o.id)}*</div>
        <div style="font-size:11px;margin-top:8px">
          <strong>If undelivered, return to:</strong> ${esc(CONFIG.SELLER_NAME)}, ${esc(CONFIG.SELLER_ADDRESS)} | GSTIN: ${esc(CONFIG.SELLER_GSTIN)}
        </div>
      </div>
      <div class="no-print" style="text-align:center;margin-top:12px">
        <button onclick="window.print()" style="padding:8px 16px;font-weight:bold;cursor:pointer">Print / Save as PDF</button>
      </div>
    </body></html>`);
    win.document.close();
  }

  function getFilteredGstRows() {
    const month = $('#gstMonth').value;
    const from = $('#gstFrom').value;
    const to = $('#gstTo').value;
    const typeFilter = $('#gstType').value;
    const rows = [];

    Store.orders().forEach((o) => {
      if (o.status === 'Cancelled') return;
      const isRet = Boolean(o.isReturn || o.status === 'Returned');
      if (typeFilter === 'SALES' && isRet) return;
      if (typeFilter === 'RETURNS' && !isRet) return;

      const dStr = (isRet && o.returnDate ? o.returnDate : o.date).slice(0, 10);
      if (month && !dStr.startsWith(month)) return;
      if (from && dStr < from) return;
      if (to && dStr > to) return;

      const sign = isRet ? -1 : 1;
      o.items.forEach((item, idx) => {
        const shipShare = idx === 0 ? Number(o.shipping || 0) : 0;
        const shipTaxable = Math.round((shipShare / (1 + item.gstRate / 100)) * 100) / 100;
        const shipGst = Math.round((shipShare - shipTaxable) * 100) / 100;
        const shipCgst = o.interstate ? 0 : Math.round((shipGst / 2) * 100) / 100;
        const shipSgst = o.interstate ? 0 : Math.round((shipGst / 2) * 100) / 100;
        const shipIgst = o.interstate ? shipGst : 0;

        const totTaxable = Math.round((item.taxable + shipTaxable) * 100) / 100;
        const totCgst = Math.round((item.cgst + shipCgst) * 100) / 100;
        const totSgst = Math.round((item.sgst + shipSgst) * 100) / 100;
        const totIgst = Math.round((item.igst + shipIgst) * 100) / 100;
        const invoiceVal = Math.round((item.unitPrice * item.qty + shipShare) * 100) / 100;

        rows.push({
          'Invoice / CN No.': (isRet ? 'CN-' : 'INV-') + o.id,
          'Order ID': o.id,
          'Date': dStr,
          'Transaction Type': isRet ? 'Sales Return' : 'Sale',
          'Customer Name': o.address.name,
          'Place of Supply (State)': o.address.state,
          'Customer GSTIN': o.address.gstin || 'URP',
          'Product Title': item.title,
          'SKU': item.sku,
          'HSN Code': item.hsn,
          'Qty': sign * item.qty,
          'Product Taxable Value (₹)': sign * item.taxable,
          'Shipping Charge (₹)': sign * shipShare,
          'Total Taxable Value (₹)': sign * totTaxable,
          'GST Rate (%)': item.gstRate,
          'CGST (₹)': sign * totCgst,
          'SGST (₹)': sign * totSgst,
          'IGST (₹)': sign * totIgst,
          'Total Invoice Value (₹)': sign * invoiceVal,
          'Payment Mode': o.paymentMode,
          'Payment Ref': o.paymentRef
        });
      });
    });
    return rows;
  }

  function renderGstPreview() {
    $('#sellerStateLbl').textContent = CONFIG.SELLER_STATE;
    const rows = getFilteredGstRows();
    if (!rows.length) {
      $('#gstPreview').innerHTML = '<p class="note">No orders match the selected period/filter. Place a test order on the store to preview GST rows.</p>';
      return;
    }
    const netTotal = rows.reduce((a, r) => a + r['Total Invoice Value (₹)'], 0);
    const netGst = rows.reduce((a, r) => a + r['CGST (₹)'] + r['SGST (₹)'] + r['IGST (₹)'], 0);
    $('#gstPreview').innerHTML = `
      <p><b>${rows.length}</b> line items matched · Net Invoice Value: <b>${INR(netTotal)}</b> · Net GST: <b>${INR(netGst)}</b></p>
      <div class="tbl-wrap"><table><thead><tr>
        <th>Invoice</th><th>Date</th><th>Type</th><th>State</th><th>HSN</th><th>Taxable</th><th>Shipping</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total</th>
      </tr></thead><tbody>${rows.map((r) => `<tr>
        <td>${esc(r['Invoice / CN No.'])}</td><td>${esc(r['Date'])}</td><td>${esc(r['Transaction Type'])}</td>
        <td>${esc(r['Place of Supply (State)'])}</td><td>${esc(r['HSN Code'])}</td>
        <td>${r['Product Taxable Value (₹)']}</td><td>${r['Shipping Charge (₹)']}</td>
        <td>${r['CGST (₹)']}</td><td>${r['SGST (₹)']}</td><td>${r['IGST (₹)']}</td><td><b>${r['Total Invoice Value (₹)']}</b></td>
      </tr>`).join('')}</tbody></table></div>`;
  }

  function exportGstExcel() {
    const rows = getFilteredGstRows();
    if (!rows.length) return toast('No records in selected date range');
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'GST_Report');

    const summary = [{
      'Seller': CONFIG.SELLER_NAME,
      'Seller GSTIN': CONFIG.SELLER_GSTIN,
      'Seller State': CONFIG.SELLER_STATE,
      'Total Line Items': rows.length,
      'Total Taxable Value (₹)': rows.reduce((a, r) => a + r['Total Taxable Value (₹)'], 0).toFixed(2),
      'Total Shipping Charges (₹)': rows.reduce((a, r) => a + r['Shipping Charge (₹)'], 0).toFixed(2),
      'Total CGST (₹)': rows.reduce((a, r) => a + r['CGST (₹)'], 0).toFixed(2),
      'Total SGST (₹)': rows.reduce((a, r) => a + r['SGST (₹)'], 0).toFixed(2),
      'Total IGST (₹)': rows.reduce((a, r) => a + r['IGST (₹)'], 0).toFixed(2),
      'Net Invoice Value (₹)': rows.reduce((a, r) => a + r['Total Invoice Value (₹)'], 0).toFixed(2)
    }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'Summary');
    const tag = $('#gstMonth').value || ($('#gstFrom').value ? `${$('#gstFrom').value}_to_${$('#gstTo').value || 'now'}` : 'All_Period');
    XLSX.writeFile(wb, `LUUMIYA_GST_Report_${tag}.xlsx`);
    toast('GST Excel downloaded');
  }

  function renderAll() {
    renderStats();
    renderProducts();
    renderOrders();
    renderGstPreview();
  }

  // Events
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.dataset.close !== undefined || t === modal) return close();
    if (t.dataset.tab) {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      t.classList.add('active');
      ['products', 'orders', 'gst'].forEach((k) => { $('#tab-' + k).hidden = k !== t.dataset.tab; });
      if (t.dataset.tab === 'gst') renderGstPreview();
    }
    if (t.id === 'newProdBtn') openProductForm(null);
    if (t.id === 'resetDemoBtn' && confirm('Reset demo catalogue and orders?')) Store.reset();
    if (t.dataset.edit) openProductForm(Store.product(t.dataset.edit));
    if (t.dataset.del && confirm('Delete this product listing?')) {
      Store.deleteProduct(t.dataset.del); renderAll(); toast('Product deleted');
    }
    if (t.dataset.clearImg !== undefined) {
      draftImages[Number(t.dataset.clearImg)] = ''; renderImgSlots();
    }
    if (t.dataset.manageOrder) openOrderModal(t.dataset.manageOrder);
    if (t.dataset.label) downloadShippingLabel(t.dataset.label);
    if (t.id === 'exportGstBtn') exportGstExcel();
  });

  document.addEventListener('change', async (e) => {
    if (e.target.dataset.imgIdx !== undefined && e.target.files[0]) {
      const idx = Number(e.target.dataset.imgIdx);
      draftImages[idx] = await compressImage(e.target.files[0]);
      renderImgSlots();
    }
    if (e.target.id === 'orderStatusFilter') renderOrders();
    if (['gstMonth', 'gstFrom', 'gstTo', 'gstType'].includes(e.target.id)) renderGstPreview();
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'prodForm') {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const payload = {
        title: f.title.trim(),
        category: f.category,
        sku: f.sku.trim(),
        hsn: f.hsn.trim(),
        gst: Number(f.gst),
        mrp: Number(f.mrp),
        price: Number(f.price),
        shipping: Number(f.shipping || 0),
        stock: Number(f.stock || 0),
        weight: Number(f.weight || 200),
        desc: f.desc.trim(),
        variants: f.variants.split('\n').map((s) => s.trim()).filter(Boolean),
        images: draftImages.filter(Boolean)
      };
      if (f.id) {
        Store.updateProduct(f.id, payload);
        toast('Product updated');
      } else {
        Store.addProduct(payload);
        toast('Product added');
      }
      close();
      renderAll();
    }
    if (e.target.id === 'orderUpdateForm') {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      Store.updateOrder(f.id, { status: f.status, courier: f.courier.trim(), awb: f.awb.trim() });
      close();
      renderAll();
      toast('Order updated');
    }
  });

  checkAuth();
})();
