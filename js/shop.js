/* Storefront page logic. Page chosen via <body data-page="...">. */
(function () {
  const UI_OBJ = window.UI || {};
  const getStore = () => window.Store || {};

  const $ = UI_OBJ.$ || ((sel, root = document) => (root || document).querySelector(sel));
  const $$ = UI_OBJ.$$ || ((sel, root = document) => Array.from((root || document).querySelectorAll(sel)));
  const INR =
    UI_OBJ.INR ||
    ((n) =>
      '₹' +
      Number(n || 0).toLocaleString('en-IN', {
        maximumFractionDigits: 0
      }));
  const esc =
    UI_OBJ.esc ||
    ((s) =>
      String(s ?? '').replace(/[&<>"']/g, (c) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
      ));
  const pct =
    UI_OBJ.pct ||
    ((p) => {
      const mrp = Number(p && p.mrp);
      const price = Number(p && p.price);
      if (!mrp || !price || mrp <= price) return 0;
      return Math.round(((mrp - price) / mrp) * 100);
    });
  const toast =
    UI_OBJ.toast ||
    ((msg) => {
      try {
        console.info(msg);
      } catch (_) {}
    });
  const art =
    UI_OBJ.art ||
    ((p, idx = 0) => {
      const imgs = Array.isArray(p && p.images) ? p.images.filter(Boolean) : [];
      const src = imgs[idx] || imgs[0] || '';
      return src
        ? `<img src="${esc(src)}" alt="${esc((p && p.title) || 'Product')}" loading="lazy" decoding="async">`
        : `<div class="ph">${esc((p && p.title) || 'LUUMIYA')}</div>`;
    });
  const card =
    UI_OBJ.card ||
    ((p) => {
      const title = esc((p && p.title) || 'Product');
      const cat = esc((p && p.category) || '');
      const off = pct(p);
      return `<article class="card"><a href="/product?id=${encodeURIComponent(p && p.id ? p.id : '')}"><div class="thumb">${art(
        p,
        0
      )}</div><div class="body"><div class="cat">${cat}</div><h3>${title}</h3><div class="price"><b>${INR(
        p && p.price
      )}</b>${
        Number(p && p.mrp) > Number(p && p.price)
          ? `<s>${INR(p && p.mrp)}</s>${off ? `<span class="off">${off}% off</span>` : ''}`
          : ''
      }</div></div></a></article>`;
    });

  const page = document.body && document.body.dataset ? document.body.dataset.page : '';
  const qs = new URLSearchParams(location.search);
  const cfg = () => window.CONFIG || {};

  const INTRO = {
    Cosmetics:
      'Simple skincare built around ingredients you can read on the label. Patch test, use as directed and pair with daily sunscreen.',
    Garments:
      'Everyday clothing in breathable cotton, cut for Indian weather and made to last through repeated washing.',
    Footwear: 'Cushioned, lightweight footwear for long days. Check the size guide before you order.'
  };

  const GICON =
    '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.5 5.8c4.4-4.1 7-10.1 7-17.5z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';

  const signInPanel = (title, text) => `<div class="panel" style="margin:36px auto;max-width:460px">
    <h2 style="margin-top:0">${esc(title)}</h2>
    <p class="muted small">${esc(text)}</p>
    <div style="display:flex;gap:8px;margin:16px 0;flex-wrap:wrap">
      <button class="btn sm" id="tabLogin" type="button" aria-pressed="true">Sign in</button>
      <button class="btn ghost sm" id="tabSignup" type="button" aria-pressed="false">Create account</button>
      <button class="btn ghost sm" id="tabReset" type="button" aria-pressed="false">Forgot password</button>
    </div>
    <form id="authEmailForm" novalidate>
      <div id="nameWrap" style="display:none;margin-bottom:12px">
        <label class="f">Full name<input id="authName" type="text" autocomplete="name" placeholder="Your name"></label>
      </div>
      <div style="margin-bottom:12px">
        <label class="f">Email address<input id="authEmail" type="email" autocomplete="email" placeholder="you@example.com" required></label>
      </div>
      <div id="passWrap" style="margin-bottom:14px">
        <label class="f">Password<input id="authPass" type="password" autocomplete="current-password" placeholder="Enter password" required></label>
      </div>
      <button class="btn gold block" id="authSubmit" type="submit">Sign in</button>
    </form>
    <p class="small" id="authMsg" role="status" style="margin:10px 0 0;color:var(--ok)"></p>
    <p class="err" id="gerr" role="alert" style="margin:8px 0 0"></p>
    <hr style="margin:18px 0;border:0;border-top:1px solid var(--line,#e5e5e5)">
    <button class="btn ghost block" id="gsign" type="button">${GICON} Continue with Google</button>
    ${
      getStore().mode === 'local'
        ? '<p class="small muted" style="margin-top:10px">Demo mode: this simulates sign-in so you can test the flow. Real sign-in turns on after Firebase setup.</p>'
        : ''
    }
  </div>`;

  const getCompatAuth = () =>
    window.firebase && typeof window.firebase.auth === 'function' ? window.firebase.auth() : null;

  const authActions = {
    async googleSignIn() {
      const st = getStore();
      if (st.Auth && typeof st.Auth.signIn === 'function') return st.Auth.signIn();
      const fbAuth = getCompatAuth();
      if (fbAuth && window.firebase.auth.GoogleAuthProvider) {
        return fbAuth.signInWithPopup(new window.firebase.auth.GoogleAuthProvider());
      }
      throw new Error('Google sign-in is not configured.');
    },
    async signOut() {
      const st = getStore();
      if (st.Auth && typeof st.Auth.signOut === 'function') return st.Auth.signOut();
      const fbAuth = getCompatAuth();
      if (fbAuth) return fbAuth.signOut();
    },
    async emailLogin(email, pass) {
      const st = getStore();
      if (st.Auth && typeof st.Auth.signInWithEmail === 'function') return st.Auth.signInWithEmail(email, pass);
      const fbAuth = getCompatAuth();
      if (fbAuth) return fbAuth.signInWithEmailAndPassword(email, pass);
      if (st.Auth && typeof st.Auth.signIn === 'function') return st.Auth.signIn({ email, mode: 'login' });
      throw new Error('Email sign-in is not configured.');
    },
    async emailSignup(name, email, pass) {
      const st = getStore();
      if (st.Auth && typeof st.Auth.signUpWithEmail === 'function') return st.Auth.signUpWithEmail(email, pass, name);
      const fbAuth = getCompatAuth();
      if (fbAuth) {
        const cred = await fbAuth.createUserWithEmailAndPassword(email, pass);
        if (name && cred.user && typeof cred.user.updateProfile === 'function') {
          await cred.user.updateProfile({ displayName: name });
        }
        return cred;
      }
      if (st.Auth && typeof st.Auth.signIn === 'function') return st.Auth.signIn({ name, email, mode: 'signup' });
      throw new Error('Sign up is not configured.');
    },
    async resetPassword(email) {
      const st = getStore();
      if (st.Auth && typeof st.Auth.resetPassword === 'function') return st.Auth.resetPassword(email);
      const fbAuth = getCompatAuth();
      if (fbAuth) return fbAuth.sendPasswordResetEmail(email);
      throw new Error('Password reset is not configured.');
    }
  };

  const bindSignIn = (root) => {
    if (!root) return;
    let mode = 'login';
    const gBtn = root.querySelector('#gsign');
    const gErr = root.querySelector('#gerr');
    const msgEl = root.querySelector('#authMsg');
    const form = root.querySelector('#authEmailForm');
    const nameWrap = root.querySelector('#nameWrap');
    const passWrap = root.querySelector('#passWrap');
    const passInput = root.querySelector('#authPass');
    const submitBtn = root.querySelector('#authSubmit');
    const tabs = {
      login: root.querySelector('#tabLogin'),
      signup: root.querySelector('#tabSignup'),
      reset: root.querySelector('#tabReset')
    };

    const setMode = (next) => {
      mode = next;
      if (gErr) gErr.textContent = '';
      if (msgEl) msgEl.textContent = '';
      Object.entries(tabs).forEach(([k, el]) => {
        if (!el) return;
        const active = k === mode;
        el.setAttribute('aria-pressed', String(active));
        el.className = active ? 'btn sm' : 'btn ghost sm';
      });
      if (nameWrap) nameWrap.style.display = mode === 'signup' ? 'block' : 'none';
      if (passWrap) passWrap.style.display = mode === 'reset' ? 'none' : 'block';
      if (passInput) {
        passInput.required = mode !== 'reset';
        passInput.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
      }
      if (submitBtn) {
        submitBtn.textContent = mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in';
      }
    };

    Object.entries(tabs).forEach(([k, el]) => {
      if (el) el.addEventListener('click', () => setMode(k));
    });

    if (gBtn) {
      gBtn.addEventListener('click', async () => {
        gBtn.disabled = true;
        if (gErr) gErr.textContent = '';
        if (msgEl) msgEl.textContent = '';
        try {
          await authActions.googleSignIn();
        } catch (e) {
          if (gErr) gErr.textContent = (e && e.message) || 'Google sign-in failed.';
          gBtn.disabled = false;
        }
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (gErr) gErr.textContent = '';
        if (msgEl) msgEl.textContent = '';
        const name = (root.querySelector('#authName')?.value || '').trim();
        const email = (root.querySelector('#authEmail')?.value || '').trim();
        const pass = passInput ? passInput.value : '';

        if (!/^\S+@\S+\.\S+$/.test(email)) {
          if (gErr) gErr.textContent = 'Please enter a valid email address.';
          return;
        }
        if (mode !== 'reset' && pass.length < 6) {
          if (gErr) gErr.textContent = 'Password must be at least 6 characters.';
          return;
        }
        if (mode === 'signup' && !name) {
          if (gErr) gErr.textContent = 'Please enter your full name.';
          return;
        }

        if (submitBtn) submitBtn.disabled = true;
        try {
          if (mode === 'login') {
            await authActions.emailLogin(email, pass);
          } else if (mode === 'signup') {
            await authActions.emailSignup(name, email, pass);
          } else {
            await authActions.resetPassword(email);
            if (msgEl)
              msgEl.textContent = 'Password reset link sent to ' + email + '. Check your inbox and spam folder.';
          }
        } catch (err) {
          if (gErr) gErr.textContent = (err && err.message) || 'Authentication failed. Please try again.';
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }
  };

  let refreshCatalogView = null;

  const getProductsSafe = () => {
    const st = getStore();
    return typeof st.products === 'function' ? st.products() : [];
  };
  const getCategoriesSafe = () => {
    const st = getStore();
    return typeof st.categories === 'function' ? st.categories() : ['Cosmetics', 'Garments', 'Footwear'];
  };
  const getSettingsSafe = () => {
    const st = getStore();
    return typeof st.settings === 'function' ? st.settings() : { freeShipAbove: 999, returnDays: 7 };
  };
  const getTotalsSafe = (m) => {
    const st = getStore();
    return typeof st.totals === 'function'
      ? st.totals(m)
      : { subtotal: 0, shipping: 0, codFee: 0, total: 0, count: 0, freeLeft: 999 };
  };

  const routes = {
    home() {
      const renderHome = () => {
        const all = getProductsSafe();
        const feat = all.filter((p) => p && p.featured).slice(0, 4);
        const list = feat.length ? feat : all.slice(0, 4);
        const featEl = $('#featured');
        if (featEl) {
          featEl.innerHTML = list.length
            ? list.map(card).join('')
            : '<div class="empty" style="grid-column:1/-1">Products are on their way. Please check back soon.</div>';
        }
        $$('[data-count]').forEach((el) => {
          const n = all.filter((p) => p && p.category === el.dataset.count).length;
          el.textContent = n + ' ' + (n === 1 ? 'product' : 'products');
        });
      };
      refreshCatalogView = renderHome;
      renderHome();
    },

    shop() {
      const cats = getCategoriesSafe();
      const st = {
        cat: cats.includes(qs.get('cat')) ? qs.get('cat') : 'All',
        q: qs.get('q') || '',
        sort: 'featured',
        stock: false
      };
      const chips = ['All', ...cats];
      const chipsEl = $('#chips');
      const gridEl = $('#grid');
      const titleEl = $('#shopTitle');
      const introEl = $('#shopIntro');
      const countEl = $('#resultCount');
      const qEl = $('#q');
      const sortEl = $('#sort');
      const stockEl = $('#inStock');

      const render = () => {
        const all = getProductsSafe();
        if (chipsEl) {
          chipsEl.innerHTML = chips
            .map(
              (c) =>
                `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${st.cat === c}">${esc(c)}${
                  c === 'All' ? '' : ' (' + all.filter((p) => p && p.category === c).length + ')'
                }</button>`
            )
            .join('');
        }
        const q = st.q.toLowerCase().trim();
        let list = all.filter(
          (p) =>
            p &&
            (st.cat === 'All' || p.category === st.cat) &&
            (!st.stock || Number(p.stock) > 0) &&
            (!q || [p.title, p.category, p.sku, p.desc].filter(Boolean).join(' ').toLowerCase().includes(q))
        );
        const by = {
          'price-asc': (a, b) => Number(a.price) - Number(b.price),
          'price-desc': (a, b) => Number(b.price) - Number(a.price),
          discount: (a, b) => pct(b) - pct(a)
        };
        if (by[st.sort]) list = list.slice().sort(by[st.sort]);
        if (gridEl) {
          gridEl.innerHTML = list.length
            ? list.map(card).join('')
            : `<div class="empty" style="grid-column:1/-1"><h3>No products found</h3><p class="muted">Try another category or clear your search.</p><button class="btn ghost sm" data-reset type="button">Show all products</button></div>`;
        }
        if (titleEl) titleEl.textContent = st.cat === 'All' ? 'All products' : st.cat;
        if (introEl) {
          introEl.textContent =
            st.cat === 'All'
              ? 'Skincare, garments and footwear from LUUMIYA, priced in rupees with GST included.'
              : INTRO[st.cat] || '';
        }
        if (countEl) countEl.textContent = list.length + (list.length === 1 ? ' product' : ' products');
        if (typeof UI_OBJ.setMeta === 'function') {
          UI_OBJ.setMeta(
            (st.cat === 'All' ? 'Shop' : st.cat) + ' | LUUMIYA',
            st.cat === 'All' ? null : INTRO[st.cat] || null
          );
        }
      };

      refreshCatalogView = render;
      if (qEl) {
        qEl.value = st.q;
        qEl.addEventListener('input', (e) => {
          st.q = e.target.value;
          render();
        });
      }
      if (sortEl) {
        sortEl.addEventListener('change', (e) => {
          st.sort = e.target.value;
          render();
        });
      }
      if (stockEl) {
        stockEl.addEventListener('change', (e) => {
          st.stock = e.target.checked;
          render();
        });
      }
      if (chipsEl) {
        chipsEl.addEventListener('click', (e) => {
          const c = e.target.closest('[data-cat]');
          if (!c) return;
          st.cat = c.dataset.cat;
          try {
            history.replaceState(null, '', st.cat === 'All' ? '/shop' : '/shop?cat=' + encodeURIComponent(st.cat));
          } catch (_) {}
          render();
        });
      }
      if (gridEl) {
        gridEl.addEventListener('click', (e) => {
          if (e.target.closest('[data-reset]')) {
            st.cat = 'All';
            st.q = '';
            if (qEl) qEl.value = '';
            try {
              history.replaceState(null, '', '/shop');
            } catch (_) {}
            render();
          }
        });
      }
      render();
    },

    product() {
      const renderProduct = () => {
        const stObj = getStore();
        const p = typeof stObj.product === 'function' ? stObj.product(qs.get('id') || '') : null;
        const box = $('#pdp');
        if (!box) return;
        if (!p) {
          box.innerHTML =
            '<div class="empty" style="margin:48px 0"><h2>This product is not available</h2><p class="muted">It may have been removed or sold out for good.</p><a class="btn" href="/shop">Continue shopping</a></div>';
          if (typeof UI_OBJ.setMeta === 'function') UI_OBJ.setMeta('Product not found | LUUMIYA');
          return;
        }
        const sizes = Array.isArray(p.sizes) ? p.sizes : [];
        const colors = Array.isArray(p.colors) ? p.colors : [];
        const imgs = (Array.isArray(p.images) ? p.images : []).filter(Boolean);
        const left = Number(p.stock) || 0;
        const stockBadge =
          left < 1
            ? '<span class="badge bad">Sold out</span>'
            : left <= 5
              ? `<span class="badge warn">Only ${left} left</span>`
              : '<span class="badge ok">In stock</span>';
        const opt = (name, arr, label) =>
          arr.length
            ? `<fieldset class="opt"><legend>${label}</legend><div class="opts">${arr
                .map(
                  (v) =>
                    `<label><input type="radio" name="${name}" value="${esc(v)}" ${
                      arr.length === 1 ? 'checked' : ''
                    }><span>${esc(v)}</span></label>`
                )
                .join('')}</div></fieldset>`
            : '';
        const settings = getSettingsSafe();
        const retDays = settings.returnDays || 7;
        const siteUrl = String(cfg().SITE_URL || 'https://luumiya.com').replace(/\/+$/, '');
        const prodCleanUrl = siteUrl + '/product?id=' + encodeURIComponent(p.id);

        box.innerHTML = `
          <div class="gallery"><div class="main" id="mainImg">${art(p, 0)}</div>
            ${
              imgs.length > 1
                ? `<div class="thumbs">${imgs
                    .map(
                      (s, i) =>
                        `<button type="button" data-i="${i}" aria-label="View photo ${i + 1}" aria-current="${
                          i === 0
                        }"><img src="${esc(s)}" alt="${esc(p.title)} photo ${i + 1}" loading="lazy" decoding="async"></button>`
                    )
                    .join('')}</div>`
                : ''
            }</div>
          <div>
            <p class="crumbs"><a href="/">Home</a> / <a href="/shop?cat=${encodeURIComponent(
              p.category
            )}">${esc(p.category)}</a></p>
            <h1>${esc(p.title)}</h1>
            <div class="price"><b>${INR(p.price)}</b>${
              Number(p.mrp) > Number(p.price)
                ? `<s>${INR(p.mrp)}</s><span class="off">${pct(p)}% off</span>`
                : ''
            }</div>
            <p class="small muted">MRP inclusive of all taxes (GST ${esc(p.gst)}%). ${stockBadge}</p>
            <p>${esc(p.desc)}</p>
            <form id="buyForm" novalidate>
              ${opt('size', sizes, 'Size')}${opt('color', colors, 'Colour')}
              <div class="opt"><div class="lbl">Quantity</div>
                <div class="qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><input id="qty" type="number" min="1" max="${Math.max(
                  1,
                  left
                )}" value="1" aria-label="Quantity"><button type="button" data-q="1" aria-label="Increase quantity">+</button></div></div>
              <p class="err" id="buyErr" role="alert"></p>
              <div class="buy"><button class="btn gold" type="submit" data-act="add" ${
                left < 1 ? 'disabled' : ''
              }>Add to bag</button><button class="btn" type="submit" data-act="buy" ${
                left < 1 ? 'disabled' : ''
              }>Buy now</button></div>
            </form>
            <div class="assure"><div><b>${
              settings.freeShipAbove ? 'Free shipping' : 'Shipping'
            }</b>above ${INR(settings.freeShipAbove)}</div><div><b>${
              p.returnable ? retDays + '-day returns' : 'Hygiene sealed'
            }</b>${p.returnable ? 'Unused, with tags' : 'See return policy'}</div><div><b>Secure checkout</b>COD available</div></div>
            <details class="acc" open><summary>Details</summary><div><ul>${(Array.isArray(p.specs) ? p.specs : [])
              .map((v) => `<li>${esc(v)}</li>`)
              .join('')}</ul></div></details>
            <details class="acc"><summary>Product information</summary><div><table class="spec"><tbody>
              <tr><th>SKU</th><td>${esc(p.sku)}</td></tr><tr><th>HSN code</th><td>${esc(p.hsn)}</td></tr>
              <tr><th>Country of origin</th><td>${esc(p.origin || 'India')}</td></tr>
              ${p.maker ? `<tr><th>Manufacturer / marketer</th><td>${esc(p.maker)}</td></tr>` : ''}
              ${p.weight ? `<tr><th>Approx. shipping weight</th><td>${esc(p.weight)} g</td></tr>` : ''}</tbody></table></div></details>
            <details class="acc"><summary>Shipping and returns</summary><div><p>Orders are dispatched within 1-3 business days. Delivery usually takes 3-7 business days across India.</p>
              <p>${
                p.returnable
                  ? `You can return or exchange this item within ${retDays} days of delivery if it is unused, unwashed and has its original tags.`
                  : 'For hygiene reasons this item cannot be returned once opened, unless it arrives damaged, defective or incorrect.'
              } Read the full <a href="/pages/refund-policy">Refund and Returns Policy</a>.</p></div></details>
          </div>`;

        if (typeof UI_OBJ.setMeta === 'function') {
          UI_OBJ.setMeta(p.title + ' | LUUMIYA', String(p.desc || '').slice(0, 155));
        }
        try {
          const c = document.querySelector('link[rel="canonical"]');
          if (c) c.href = prodCleanUrl;
          const og = document.querySelector('meta[property="og:url"]');
          if (og) og.content = prodCleanUrl;
        } catch (_) {}

        if (typeof UI_OBJ.jsonLd === 'function') {
          UI_OBJ.jsonLd({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.title,
            description: p.desc,
            sku: p.sku,
            brand: { '@type': 'Brand', name: 'LUUMIYA' },
            ...(imgs.length && !imgs[0].startsWith('data:')
              ? { image: imgs.map((x) => (x.startsWith('/') ? siteUrl + x : x)) }
              : {}),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: p.price,
              availability: left > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: prodCleanUrl,
              itemCondition: 'https://schema.org/NewCondition'
            }
          });
        }

        const rel = getProductsSafe().filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4);
        const relWrap = $('#related');
        const relGrid = $('#relGrid');
        if (rel.length && relWrap && relGrid) {
          relWrap.hidden = false;
          relGrid.innerHTML = rel.map(card).join('');
        }

        if (stObj.Admin && typeof stObj.Admin.isAuthed === 'function') {
          stObj.Admin.isAuthed()
            .then((ok) => {
              if (ok && $('#pdp h1') && !$('#editProdBtn')) {
                $('#pdp h1').insertAdjacentHTML(
                  'afterend',
                  `<p class="small" id="editProdBtn"><a class="btn ghost sm" href="/admin/?edit=${encodeURIComponent(
                    p.id
                  )}">Edit this product</a></p>`
                );
              }
            })
            .catch(() => {});
        }

        const qty = $('#qty');
        const err = $('#buyErr');
        if (!box._bound) {
          box._bound = true;
          box.addEventListener('click', (e) => {
            const q = e.target.closest('[data-q]');
            const curQty = $('#qty');
            if (q && curQty) {
              curQty.value = Math.min(Math.max(1, Number(curQty.value) + Number(q.dataset.q)), Math.max(1, left));
            }
            const t = e.target.closest('.thumbs button');
            if (t) {
              const mainImg = $('#mainImg');
              if (mainImg) mainImg.innerHTML = art(p, Number(t.dataset.i));
              $$('.thumbs button').forEach((b) => b.setAttribute('aria-current', String(b === t)));
            }
          });
        }

        let act = 'add';
        const buyForm = $('#buyForm');
        if (buyForm) {
          $$('#buyForm [data-act]').forEach((b) =>
            b.addEventListener('click', () => {
              act = b.dataset.act;
            })
          );
          buyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (err) err.textContent = '';
            const f = new FormData(e.target);
            const size = f.get('size') || '';
            const color = f.get('color') || '';
            if (sizes.length && !size) {
              if (err) err.textContent = 'Please choose a size.';
              return;
            }
            if (colors.length && !color) {
              if (err) err.textContent = 'Please choose a colour.';
              return;
            }
            const curStore = getStore();
            const r =
              curStore.cart && typeof curStore.cart.add === 'function'
                ? curStore.cart.add(p.id, Math.max(1, Number(qty && qty.value) || 1), size, color)
                : { ok: false, msg: 'Bag unavailable.' };
            if (!r.ok) {
              if (err) err.textContent = r.msg;
              return;
            }
            if (act === 'buy') location.href = '/checkout';
            else toast('Added to your bag');
          });
        }
      };
      refreshCatalogView = renderProduct;
      renderProduct();
    },

    cart() {
      const box = $('#cartBody');
      if (!box) return;
      const getLines = () => {
        const st = getStore();
        return st.cart && typeof st.cart.lines === 'function' ? st.cart.lines() : [];
      };
      const render = () => {
        const lines = getLines();
        const s = getSettingsSafe();
        if (!lines.length) {
          box.innerHTML =
            '<div class="empty" style="margin:40px 0"><h2>Your bag is empty</h2><p class="muted">Add something you like and it will wait for you here.</p><a class="btn" href="/shop">Start shopping</a></div>';
          return;
        }
        const t = getTotalsSafe();
        const freeShip = Number(s.freeShipAbove) || 999;
        const pctBar = Math.min(100, Math.round((t.subtotal / freeShip) * 100));
        box.innerHTML = `<div class="two"><div class="panel">${lines
          .map(
            (l) => `
          <div class="cart-line"><a class="t" href="/product?id=${encodeURIComponent(l.id)}">${art(l.product)}</a>
            <div><h3><a href="/product?id=${encodeURIComponent(l.id)}" style="text-decoration:none;color:inherit">${esc(
              l.product.title
            )}</a></h3>
              <div class="meta">${
                [l.size && 'Size ' + l.size, l.color].filter(Boolean).map(esc).join(' · ') || '&nbsp;'
              }</div>
              <div class="meta">${INR(l.product.price)} each</div>
              <button class="link-btn" data-rm="${esc(l.key)}" type="button">Remove</button></div>
            <div class="end"><div class="qty"><button type="button" data-k="${esc(
              l.key
            )}" data-d="-1" aria-label="Decrease quantity">−</button><input value="${
              l.qty
            }" readonly aria-label="Quantity"><button type="button" data-k="${esc(
              l.key
            )}" data-d="1" aria-label="Increase quantity">+</button></div>
              <div><b>${INR(l.product.price * l.qty)}</b></div></div></div>`
          )
          .join('')}</div>
          <aside class="panel sum"><h2>Order summary</h2>
            ${
              t.freeLeft > 0
                ? `<p class="small">Add ${INR(t.freeLeft)} more for free shipping.</p><div class="ship-bar"><i style="width:${pctBar}%"></i></div>`
                : '<p class="small"><span class="badge ok">Free shipping unlocked</span></p>'
            }
            <dl><div class="r"><dt>Subtotal (${t.count} item${
          t.count > 1 ? 's' : ''
        })</dt><dd style="margin:0">${INR(t.subtotal)}</dd></div>
            <div class="r"><dt>Shipping</dt><dd style="margin:0">${
              t.shipping ? INR(t.shipping) : 'Free'
            }</dd></div>
            <div class="r total"><dt>Total</dt><dd style="margin:0">${INR(t.total)}</dd></div></dl>
            <p class="small muted">All prices include GST. Sign in with Email or Google at checkout. Any cash on delivery fee is shown there.</p>
            <a class="btn gold block" href="/checkout">Proceed to checkout</a></aside></div>`;
      };
      box.addEventListener('click', (e) => {
        const st = getStore();
        const rm = e.target.closest('[data-rm]');
        if (rm && st.cart && typeof st.cart.remove === 'function') {
          st.cart.remove(rm.dataset.rm);
          render();
          return;
        }
        const q = e.target.closest('[data-k]');
        if (q && st.cart && typeof st.cart.setQty === 'function') {
          const l = getLines().find((x) => x.key === q.dataset.k);
          if (!l) {
            render();
            return;
          }
          const n = l.qty + Number(q.dataset.d);
          if (n > l.product.stock) toast('Only ' + l.product.stock + ' in stock');
          else st.cart.setQty(l.key, n);
          render();
        }
      });
      render();
    },

    checkout() {
      let done = false;
      const getLines = () => {
        const st = getStore();
        return st.cart && typeof st.cart.lines === 'function' ? st.cart.lines() : [];
      };
      const render = () => {
        const root = $('#checkoutBody');
        if (!root) return;
        const s = getSettingsSafe();
        const online = !!(cfg().WORKER_URL && cfg().RAZORPAY_KEY_ID);
        let lines = getLines();
        if (!lines.length) {
          root.innerHTML =
            '<div class="empty" style="margin:40px 0"><h2>Nothing to check out</h2><p class="muted">Your bag is empty.</p><a class="btn" href="/shop">Continue shopping</a></div>';
          return;
        }
        const codOk = () => s.codEnabled && getTotalsSafe('COD').subtotal <= Number(s.codMax || 1e9);
        if (!online && !codOk()) {
          root.innerHTML =
            '<div class="empty" style="margin:40px 0"><h2>Checkout is unavailable right now</h2><p class="muted">No payment method is enabled for this order value. Please contact support.</p><a class="btn" href="/pages/contact">Contact support</a></div>';
          return;
        }
        const stObj = getStore();
        const user = stObj.Auth && typeof stObj.Auth.user === 'function' ? stObj.Auth.user() : null;
        if (!user) {
          root.innerHTML = signInPanel(
            'Sign in to place your order',
            'Sign in with Email or Google so your orders, invoices and tracking stay linked to your account.'
          );
          bindSignIn(root);
          return;
        }
        const defMode = online ? 'ONLINE' : 'COD';
        const ferrHtml = (k) =>
          `<small class="err" data-ferr="${k}" role="alert" style="display:block;min-height:18px;margin-top:4px"></small>`;
        const states = Array.isArray(UI_OBJ.STATES) ? UI_OBJ.STATES : [];

        root.innerHTML = `<form id="co" class="two" novalidate>
          <div>
            <div class="panel" style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><span class="small">Signed in as <b>${esc(
              user.name || user.email
            )}</b> (${esc(
              user.email
            )})</span><button class="link-btn" id="so" type="button" style="color:var(--plum-2)">Use a different account</button></div>
            <div class="panel"><h2>Delivery address</h2><div class="form-grid">
              <label class="f">Full name<input name="name" autocomplete="name" required>${ferrHtml('name')}</label>
              <label class="f">Mobile number<input name="mobile" inputmode="numeric" autocomplete="tel-national" maxlength="10" placeholder="10-digit number" required>${ferrHtml(
                'mobile'
              )}</label>
              <label class="f">Email<input name="email" type="email" autocomplete="email" required>${ferrHtml('email')}</label>
              <label class="f">Pincode<input name="pincode" id="pin" inputmode="numeric" maxlength="6" autocomplete="postal-code" required>${ferrHtml(
                'pincode'
              )}</label>
              <label class="f">City or district<input name="city" autocomplete="address-level2" required>${ferrHtml('city')}</label>
              <label class="f">State<select name="state" autocomplete="address-level1" required><option value="">Select state</option>${states
                .map((x) => `<option>${esc(x)}</option>`)
                .join('')}</select>${ferrHtml('state')}</label>
              <label class="f full">House, flat or building<input name="house" autocomplete="address-line1" required>${ferrHtml(
                'house'
              )}</label>
              <label class="f full">Street, colony or locality<input name="street" autocomplete="address-line2" required>${ferrHtml(
                'street'
              )}</label>
              <label class="f">Landmark (optional)<input name="landmark">${ferrHtml('landmark')}</label>
              <label class="f">GSTIN for business invoice (optional)<input name="gstin" maxlength="15" style="text-transform:uppercase">${ferrHtml(
                'gstin'
              )}</label>
            </div><p class="err" id="coErr" role="alert"></p></div>
            <div class="panel"><h2>Payment</h2>
              ${
                online
                  ? `<label class="pay-opt"><input type="radio" name="pay" value="ONLINE" ${
                      defMode === 'ONLINE' ? 'checked' : ''
                    }><span><b>Pay online</b><span class="small muted">UPI, cards, netbanking and wallets via Razorpay</span></span></label>`
                  : ''
              }
              ${
                codOk()
                  ? `<label class="pay-opt"><input type="radio" name="pay" value="COD" ${
                      defMode === 'COD' ? 'checked' : ''
                    }><span><b>Cash on delivery</b><span class="small muted">${
                      Number(s.codFee) ? 'A cash handling fee of ' + INR(s.codFee) + ' applies. ' : ''
                    }Pay when your order arrives.</span></span></label>`
                  : ''
              }
              ${
                !online
                  ? '<p class="small muted" style="margin:0">Online payment is not enabled yet. Cash on delivery is available.</p>'
                  : ''
              }
            </div>
          </div>
          <aside class="panel sum"><h2>Your order</h2><div id="sumBody"></div>
            <label class="small" style="display:flex;gap:8px;margin:14px 0"><input type="checkbox" id="agree" style="width:auto;margin-top:4px"><span>I agree to the <a href="/pages/terms" target="_blank" rel="noopener">Terms</a>, <a href="/pages/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="/pages/refund-policy" target="_blank" rel="noopener">Refund Policy</a>.</span></label>
            ${ferrHtml('agree')}
            <button class="btn gold block" id="placeBtn" type="submit">Place order</button></aside></form>`;

        const form = $('#co');
        if (!form) return;
        form.name.value = user.name || '';
        form.email.value = user.email || '';
        form.email.readOnly = true;
        const soBtn = $('#so');
        if (soBtn) soBtn.addEventListener('click', () => authActions.signOut());

        const clearFieldErrors = () => {
          $$('[data-ferr]', form).forEach((el) => {
            el.textContent = '';
          });
          const coErr = $('#coErr');
          if (coErr) coErr.textContent = '';
        };

        const setFieldError = (key, msg) => {
          clearFieldErrors();
          const slot = form.querySelector(`[data-ferr="${key}"]`);
          const input = key === 'agree' ? $('#agree') : form[key];
          if (slot) {
            slot.textContent = msg;
            slot.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else {
            const coErr = $('#coErr');
            if (coErr) {
              coErr.textContent = msg;
              coErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
          if (input && typeof input.focus === 'function') {
            input.focus({ preventScroll: true });
          }
        };

        form.addEventListener('input', (e) => {
          const name = e.target.name || e.target.id;
          const slot = name && form.querySelector(`[data-ferr="${name}"]`);
          if (slot && slot.textContent) slot.textContent = '';
          const coErr = $('#coErr');
          if (coErr && coErr.textContent) coErr.textContent = '';
        });

        const mode = () => (form.pay ? form.pay.value : 'COD');
        const sum = () => {
          lines = getLines();
          const t = getTotalsSafe(mode() === 'COD' ? 'COD' : 'ONLINE');
          const sumBody = $('#sumBody');
          if (!sumBody) return;
          sumBody.innerHTML =
            lines
              .map(
                (l) =>
                  `<div class="r small"><span>${esc(l.product.title)}${
                    l.size || l.color
                      ? ' (' + [l.size, l.color].filter(Boolean).map(esc).join(', ') + ')'
                      : ''
                  } × ${l.qty}</span><span>${INR(l.product.price * l.qty)}</span></div>`
              )
              .join('') +
            `<div class="r"><span>Shipping</span><span>${t.shipping ? INR(t.shipping) : 'Free'}</span></div>${
              t.codFee ? `<div class="r"><span>Cash handling fee</span><span>${INR(t.codFee)}</span></div>` : ''
            }<div class="r total"><span>Total</span><span>${INR(t.total)}</span></div><p class="small muted">Includes GST.</p>`;
        };
        sum();

        form.addEventListener('change', (e) => {
          if (e.target.name === 'pay') sum();
          if (e.target.id === 'agree') {
            const slot = form.querySelector('[data-ferr="agree"]');
            if (slot) slot.textContent = '';
          }
        });

        const pinEl = $('#pin');
        if (pinEl) {
          pinEl.addEventListener('input', async (e) => {
            if (!/^[1-9]\d{5}$/.test(e.target.value)) return;
            try {
              const [d] = await fetch(
                'https://api.postalpincode.in/pincode/' + encodeURIComponent(e.target.value)
              ).then((r) => r.json());
              const po = d && d.Status === 'Success' && d.PostOffice && d.PostOffice[0];
              if (po) {
                form.city.value = po.District || '';
                const st = states.find((x) => x.toLowerCase() === String(po.State || '').toLowerCase());
                if (st) form.state.value = st;
              }
            } catch (_) {}
          });
        }

        const fail = (m) => {
          const coErr = $('#coErr');
          if (coErr) {
            coErr.textContent = m;
            coErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        };

        const workerBase = String(cfg().WORKER_URL || '').trim().replace(/\/+$/, '');

        async function payOnline(addr, total) {
          if (!workerBase || !cfg().RAZORPAY_KEY_ID) {
            throw new Error('Online payment configuration is missing (WORKER_URL or RAZORPAY_KEY_ID).');
          }

          const amountPaise = Math.round(Number(total) * 100);
          if (!Number.isFinite(amountPaise) || amountPaise < 100) {
            throw new Error('Invalid order amount for online payment.');
          }

          const post = async (path, body) => {
            let res;
            try {
              res = await fetch(workerBase + path, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
              });
            } catch (_) {
              throw new Error(
                'Cannot reach payment server (' + workerBase + path + '). Check Worker deployment or CORS.'
              );
            }

            const rawText = await res.text();
            let data = {};
            try {
              data = rawText ? JSON.parse(rawText) : {};
            } catch (_) {
              data = { message: rawText.slice(0, 180) };
            }

            if (!res.ok) {
              throw new Error(
                data.error ||
                  data.message ||
                  data.detail ||
                  'Payment server error (' + res.status + ' on ' + path + ')'
              );
            }
            return data;
          };

          if (!window.Razorpay) {
            await new Promise((res, rej) => {
              const sc = document.createElement('script');
              sc.src = 'https://checkout.razorpay.com/v1/checkout.js';
              sc.onload = res;
              sc.onerror = () => rej(new Error('Could not load Razorpay checkout script'));
              document.head.appendChild(sc);
            });
          }

          const order = await post('/create-order', {
            amount: amountPaise,
            currency: 'INR',
            receipt: 'LM' + Date.now()
          });

          if (!order || !order.id) {
            throw new Error((order && (order.error || order.message)) || 'Could not create Razorpay order');
          }

          return new Promise((resolve, reject) => {
            let settled = false;
            const doneResolve = (val) => {
              if (!settled) {
                settled = true;
                resolve(val);
              }
            };
            const doneReject = (err) => {
              if (!settled) {
                settled = true;
                reject(err);
              }
            };

            const rzp = new window.Razorpay({
              key: cfg().RAZORPAY_KEY_ID,
              order_id: order.id,
              amount: Number(order.amount) || amountPaise,
              currency: order.currency || 'INR',
              name: cfg().BRAND || 'LUUMIYA',
              description: 'Order payment',
              prefill: { name: addr.name, contact: addr.mobile, email: addr.email },
              theme: { color: '#2A1634' },
              handler: async (res) => {
                try {
                  const v = await post('/verify', res);
                  if (v && v.ok) {
                    doneResolve(res.razorpay_payment_id);
                  } else {
                    doneReject(new Error((v && (v.error || v.message)) || 'Payment verification failed'));
                  }
                } catch (err) {
                  doneReject(err);
                }
              },
              modal: { ondismiss: () => doneResolve(null) }
            });

            rzp.on('payment.failed', (resp) => {
              const errObj = resp && resp.error;
              const desc = errObj && (errObj.description || errObj.reason || errObj.code);
              doneReject(new Error(desc || 'Payment failed'));
            });

            rzp.open();
          });
        }

        let submitting = false;
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (submitting) return;
          clearFieldErrors();
          const raw = Object.fromEntries(new FormData(form));
          const pay = raw.pay || 'COD';
          delete raw.pay;

          const f = {
            ...raw,
            name: String(raw.name || '').trim(),
            mobile: String(raw.mobile || '').replace(/\D/g, ''),
            email: String(raw.email || '').trim(),
            pincode: String(raw.pincode || '').replace(/\D/g, ''),
            city: String(raw.city || '').trim(),
            state: String(raw.state || '').trim(),
            house: String(raw.house || '').trim(),
            street: String(raw.street || '').trim(),
            landmark: String(raw.landmark || '').trim(),
            gstin: String(raw.gstin || '').trim().toUpperCase()
          };

          form.mobile.value = f.mobile;
          form.pincode.value = f.pincode;
          if (form.gstin) form.gstin.value = f.gstin;

          if (!f.name) return setFieldError('name', 'Please enter your full name.');
          if (!f.mobile) return setFieldError('mobile', 'Please enter your mobile number.');
          if (!/^[6-9]\d{9}$/.test(f.mobile)) return setFieldError('mobile', 'Enter a valid 10-digit mobile number.');
          if (!f.email || !/^\S+@\S+\.\S+$/.test(f.email)) return setFieldError('email', 'Enter a valid email address.');
          if (!f.pincode || !/^[1-9]\d{5}$/.test(f.pincode))
            return setFieldError('pincode', 'Enter a valid 6-digit pincode.');
          if (!f.city) return setFieldError('city', 'Please enter your city or district.');
          if (!f.state) return setFieldError('state', 'Please select your state.');
          if (!f.house) return setFieldError('house', 'Please enter house, flat or building.');
          if (!f.street) return setFieldError('street', 'Please enter street, colony or locality.');
          if (f.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(f.gstin)) {
            return setFieldError('gstin', 'That GSTIN does not look valid. Clear it or correct it.');
          }
          const agreeEl = $('#agree');
          if (!agreeEl || !agreeEl.checked) return setFieldError('agree', 'Please accept the terms to continue.');

          submitting = true;
          const btn = $('#placeBtn');
          if (btn) {
            btn.disabled = true;
            btn.textContent = 'Placing order…';
          }
          try {
            let ref;
            if (pay === 'ONLINE') {
              ref = await payOnline(f, getTotalsSafe('ONLINE').total);
              if (!ref) {
                toast('Payment was not completed');
                submitting = false;
                if (btn) {
                  btn.disabled = false;
                  btn.textContent = 'Place order';
                }
                return;
              }
            } else {
              ref = 'COD';
            }
            const curStore = getStore();
            if (typeof curStore.placeOrder !== 'function') {
              throw new Error('Order service is not ready.');
            }
            const o = await curStore.placeOrder(f, pay === 'ONLINE' ? 'ONLINE' : 'COD', ref);
            root.innerHTML = `<div class="success"><div class="tick" aria-hidden="true">✓</div><h1 style="font-size:2.2rem">Thank you, ${esc(
              f.name.split(' ')[0]
            )}</h1>
              <p>Your order is confirmed. Save your order ID to track delivery.</p><div class="oid">${esc(o.id)}</div>
              <p class="muted">${
                o.paymentMode === 'COD'
                  ? 'Please keep ' + INR(o.total) + ' ready for cash on delivery.'
                  : 'Payment received: ' + INR(o.total) + ' (ref ' + esc(o.paymentRef) + ').'
              }</p>
              <p class="muted small">Track it anytime with this order ID and your mobile number.</p>
              <div class="cta" style="justify-content:center;margin:20px 0 0"><a class="btn" href="/track?id=${encodeURIComponent(
                o.id
              )}">Track order</a><a class="btn ghost" href="/shop">Continue shopping</a></div></div>`;
            done = true;
            window.scrollTo(0, 0);
          } catch (err) {
            console.error('Checkout error:', err);
            submitting = false;
            if (btn) {
              btn.disabled = false;
              btn.textContent = 'Place order';
            }
            fail((err && err.message) || 'Could not start payment. Please try again.');
          }
        });
      };
      render();
      window.addEventListener('auth:change', () => {
        if (!done) render();
      });
    },

    account() {
      const root = $('#accountBody');
      if (!root) return;
      const render = async () => {
        const stObj = getStore();
        const u = stObj.Auth && typeof stObj.Auth.user === 'function' ? stObj.Auth.user() : null;
        if (!u) {
          root.innerHTML = signInPanel(
            'Sign in to your account',
            'Sign in with Email or Google to see your orders, track deliveries and check out faster.'
          );
          bindSignIn(root);
          return;
        }
        root.innerHTML = '<p class="muted">Loading your orders…</p>';
        let list = [];
        try {
          if (typeof stObj.listMyOrders === 'function') list = await stObj.listMyOrders();
        } catch (e) {
          console.error(e);
        }
        root.innerHTML = `<div class="panel" style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">
          <div style="display:flex;gap:14px;align-items:center">${
            u.photo
              ? `<img src="${esc(u.photo)}" alt="" width="52" height="52" style="border-radius:50%" referrerpolicy="no-referrer">`
              : '<span class="tick" style="width:52px;height:52px;margin:0;font-size:1.2rem">' +
                esc(((u.name || u.email || 'U')[0] || 'U').toUpperCase()) +
                '</span>'
          }<div><b>${esc(u.name || 'Your account')}</b><br><span class="small muted">${esc(u.email)}</span></div></div>
          <button class="btn ghost sm" id="out" type="button">Sign out</button></div>
          <h2 style="margin-top:28px">Your orders</h2>
          ${
            list.length
              ? list
                  .map(
                    (o) =>
                      `<div class="panel" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><b>${esc(
                        o.id
                      )}</b><div class="small muted">${new Date(o.date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}</div></div><span class="badge ${
                        o.status === 'Delivered' ? 'ok' : o.status === 'Cancelled' ? 'bad' : 'warn'
                      }">${esc(o.status)}</span></div>
            <p class="small" style="margin:10px 0">${(Array.isArray(o.items) ? o.items : [])
              .map(
                (i) =>
                  esc(i.title) +
                  (i.size || i.color ? ' (' + [i.size, i.color].filter(Boolean).map(esc).join(', ') + ')' : '') +
                  ' × ' +
                  i.qty
              )
              .join('<br>')}</p>
            ${o.awb ? `<p class="small"><b>${esc(o.courier)}</b> · ${esc(o.awb)}</p>` : ''}<p style="margin:0"><b>${INR(
                        o.total
                      )}</b> · <a href="/track?id=${encodeURIComponent(
                        o.id
                      )}">Track order</a> · <a href="/pages/contact?order=${encodeURIComponent(
                        o.id
                      )}">Need help?</a></p></div>`
                  )
                  .join('')
              : '<div class="empty"><h3>No orders yet</h3><p class="muted">Orders you place while signed in will show up here.</p><a class="btn" href="/shop">Start shopping</a></div>'
          }`;
        const outBtn = root.querySelector('#out');
        if (outBtn) outBtn.addEventListener('click', () => authActions.signOut());
      };
      render();
      window.addEventListener('auth:change', render);
    },

    track() {
      const out = $('#trackResult');
      const form = $('#trackForm');
      if (!form || !out) return;
      if (qs.get('id') && $('#tid')) $('#tid').value = qs.get('id');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const oid = String(f.get('id') || '').trim();
        const mob = String(f.get('mobile') || '').replace(/\D/g, '');
        if (!oid || !mob) {
          out.innerHTML = '<div class="notice">Please enter both your order ID and mobile number.</div>';
          return;
        }
        out.innerHTML = '<p class="muted">Looking up your order…</p>';
        try {
          const stObj = getStore();
          const o = typeof stObj.track === 'function' ? await stObj.track(oid, mob) : null;
          out.innerHTML = o
            ? `<div class="panel"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><h2 style="margin:0">Order ${esc(
                o.id
              )}</h2><span class="badge ok">${esc(o.status)}</span></div>
              <ol class="timeline">${(o.timeline || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
              ${
                o.awb
                  ? `<p><b>Courier:</b> ${esc(o.courier)} &nbsp; <b>Tracking number:</b> ${esc(o.awb)}</p>`
                  : '<p class="small muted">Tracking number will appear here once your order is shipped.</p>'
              }
              <p class="small">${(Array.isArray(o.items) ? o.items : [])
                .map(
                  (i) =>
                    esc(i.title) +
                    (i.size || i.color ? ' (' + [i.size, i.color].filter(Boolean).map(esc).join(', ') + ')' : '') +
                    ' × ' +
                    i.qty
                )
                .join('<br>')}</p>
              <p><b>${INR(o.total)}</b> · Delivering to ${esc(o.city)}, ${esc(o.state)}</p></div>`
            : '<div class="notice">No order matches that order ID and mobile number. Check both and try again.</div>';
        } catch (_) {
          out.innerHTML = '<div class="notice">Could not look up your order right now. Please try again.</div>';
        }
      });
    },

    contact() {
      const f = $('#contactForm');
      const msg = $('#contactMsg');
      if (!f || !msg) return;
      if (qs.get('order') && f.orderId) f.orderId.value = qs.get('order');
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        msg.className = 'err';
        msg.style.background = '';
        msg.style.color = '';
        msg.textContent = '';
        const d = Object.fromEntries(new FormData(f));
        if (d.website) return; // honeypot
        if (String(d.message || '').trim().length < 10) {
          msg.textContent = 'Please write a little more so we can help.';
          return;
        }
        const b = f.querySelector('button[type="submit"]') || f.querySelector('button');
        if (b) b.disabled = true;
        try {
          const stObj = getStore();
          if (typeof stObj.sendMessage !== 'function') throw new Error('Unavailable');
          await stObj.sendMessage(d);
          f.reset();
          msg.className = 'notice';
          msg.style.background = 'var(--ok-bg)';
          msg.style.color = 'var(--ok)';
          msg.textContent = 'Message sent. We reply within 1-2 business days.';
        } catch (_) {
          msg.textContent = 'Could not send your message. Please email us directly.';
        } finally {
          if (b) b.disabled = false;
        }
      });
    }
  };

  window.addEventListener('store:updated', () => {
    if (typeof UI_OBJ.applySettings === 'function') UI_OBJ.applySettings(getSettingsSafe());
    if (typeof UI_OBJ.refreshBag === 'function') UI_OBJ.refreshBag();
    if (typeof refreshCatalogView === 'function') refreshCatalogView();
  });

  const stInit = getStore();
  const initFn = typeof stInit.init === 'function' ? stInit.init : () => Promise.resolve();
  initFn()
    .then(() => {
      if (typeof UI_OBJ.applySettings === 'function') UI_OBJ.applySettings(getSettingsSafe());
      if (typeof UI_OBJ.refreshBag === 'function') UI_OBJ.refreshBag();
      if (routes[page]) routes[page]();
    })
    .catch((e) => {
      console.error(e);
      const m = document.querySelector('main');
      if (m) {
        m.insertAdjacentHTML(
          'afterbegin',
          '<div class="notice" style="margin:20px">We could not load the store right now. Please refresh the page.</div>'
        );
      }
    });
})();
