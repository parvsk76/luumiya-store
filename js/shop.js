/* Storefront page logic. Page chosen via <body data-page="...">. */
(function () {
  const getUI = () => window.UI || (typeof UI !== 'undefined' ? UI : {});
  const getStore = () => window.Store || (typeof Store !== 'undefined' ? Store : {});

  const $ = (sel, root = document) => {
    const u = getUI();
    return typeof u.$ === 'function' ? u.$(sel, root) : (root || document).querySelector(sel);
  };
  const $$ = (sel, root = document) => {
    const u = getUI();
    return typeof u.$$ === 'function' ? u.$$(sel, root) : Array.from((root || document).querySelectorAll(sel));
  };
  const INR = (n) => {
    const u = getUI();
    if (typeof u.INR === 'function') return u.INR(n);
    return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  };
  const esc = (s) => {
    const u = getUI();
    if (typeof u.esc === 'function') return u.esc(s);
    return String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );
  };
  const pct = (p) => {
    const u = getUI();
    if (typeof u.pct === 'function') return u.pct(p);
    const price = Number(p && p.price);
    const mrp = Number(p && p.mrp);
    if (!mrp || mrp <= 0 || !Number.isFinite(price) || !Number.isFinite(mrp) || price >= mrp) return 0;
    return Math.max(0, Math.round((1 - price / mrp) * 100));
  };
  const toast = (msg) => {
    const u = getUI();
    if (typeof u.toast === 'function') return u.toast(msg);
    try {
      console.info(msg);
    } catch (_) {}
  };
  const art = (p, idx = 0) => {
    const u = getUI();
    if (typeof u.art === 'function') return u.art(p, idx);
    const imgs = Array.isArray(p && p.images) ? p.images.filter(Boolean) : [];
    const src = imgs[idx] || imgs[0] || '';
    return src
      ? `<img src="${esc(src)}" alt="${esc((p && p.title) || 'Product')}" loading="lazy" decoding="async">`
      : `<div class="ph">${esc((p && p.title) || 'LUUMIYA')}</div>`;
  };
  const card = (p) => {
    const u = getUI();
    if (typeof u.card === 'function') return u.card(p);
    const out = (Number(p && p.stock) || 0) < 1;
    const off = pct(p);
    const prefix = u.root || '';
    return `<a class="pcard" href="${prefix}product.html?id=${encodeURIComponent(p && p.id ? p.id : '')}">
      <div class="img">${art(p)}${out ? '<span class="tag out">Sold out</span>' : off >= 5 ? `<span class="tag">${off}% off</span>` : ''}</div>
      <div><span class="cat">${esc(p && p.category)}</span><h3>${esc(p && p.title)}</h3></div>
      <div class="price"><b>${INR(p && p.price)}</b>${Number(p && p.mrp) > Number(p && p.price) ? `<s>${INR(p && p.mrp)}</s>` : ''}</div>
    </a>`;
  };

  const getPage = () => (document.body && document.body.dataset ? document.body.dataset.page : '');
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
        const u = getUI();
        if (typeof u.setMeta === 'function') {
          u.setMeta(
            (st.cat === 'All' ? 'Shop' : st.cat) + ' | LUUMIYA',
            st.cat === 'All' ? null : INTRO[st.cat] || null
          );
        }
      };

      refreshCatalogView = render;
      if (qEl && !qEl._bound) {
        qEl._bound = true;
        qEl.value = st.q;
        qEl.addEventListener('input', (e) => {
          st.q = e.target.value;
          render();
        });
      }
      if (sortEl && !sortEl._bound) {
        sortEl._bound = true;
        sortEl.addEventListener('change', (e) => {
          st.sort = e.target.value;
          render();
        });
      }
      if (stockEl && !stockEl._bound) {
        stockEl._bound = true;
        stockEl.addEventListener('change', (e) => {
          st.stock = e.target.checked;
          render();
        });
      }
      if (chipsEl && !chipsEl._bound) {
        chipsEl._bound = true;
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
      if (gridEl && !gridEl._boundReset) {
        gridEl._boundReset = true;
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
    }
  };

  window.addEventListener('store:updated', () => {
    const u = getUI();
    if (typeof u.applySettings === 'function') u.applySettings(getSettingsSafe());
    if (typeof u.refreshBag === 'function') u.refreshBag();
    if (typeof refreshCatalogView === 'function') refreshCatalogView();
  });

  const bootShop = () => {
    const page = getPage();
    const u = getUI();
    const stInit = getStore();
    const initFn = typeof stInit.init === 'function' ? stInit.init : () => Promise.resolve();
    Promise.resolve(initFn())
      .then(() => {
        if (typeof u.applySettings === 'function') u.applySettings(getSettingsSafe());
        if (typeof u.refreshBag === 'function') u.refreshBag();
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
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootShop, { once: true });
  } else {
    bootShop();
  }
})();
