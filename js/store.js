/* LUUMIYA data layer.
   Mode 'local'    : browser localStorage (Demo).
   Mode 'firebase' : Firestore + Firebase Auth (when CONFIG.FIREBASE is set). */
const Store = (() => {
  const cfg = () =>
    typeof window !== 'undefined' && window.CONFIG && typeof window.CONFIG === 'object'
      ? window.CONFIG
      : {};
  const hasFirebaseCfg = !!(cfg().FIREBASE && cfg().FIREBASE.projectId);
  const MODE = hasFirebaseCfg ? 'firebase' : 'local';

  const BASE_SETTINGS =
    typeof DEFAULT_SETTINGS === 'object' && DEFAULT_SETTINGS
      ? DEFAULT_SETTINGS
      : {
          freeShipAbove: 999,
          shippingFee: 79,
          codEnabled: true,
          codFee: 49,
          codMax: 5000,
          returnDays: 7,
          announcement: ''
        };

  const LKEY = 'luumiya_v2';
  const CKEY = 'luumiya_cart_v2';
  const AKEY = 'luumiya_admin_hash';
  const SKEY = 'luumiya_admin_session';
  const DKEY = 'luumiya_demo_user';

  const clone = (o) => {
    if (o == null || typeof o !== 'object') return o;
    if (typeof structuredClone === 'function') {
      try {
        return structuredClone(o);
      } catch (_) {}
    }
    return JSON.parse(JSON.stringify(o));
  };

  const clean = (o) => {
    if (o == null || typeof o !== 'object') return o;
    if (Array.isArray(o)) return o.map(clean);
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (v !== undefined) out[k] = clean(v);
    }
    return out;
  };

  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const numOr = (v, fb = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };

  const isLiveDoc = (p) => {
    if (!p || typeof p !== 'object') return false;
    if (p.deleted === true || p.active === false || p.isActive === false) return false;
    const st = String(p.status || '').trim().toLowerCase();
    return !['draft', 'archived', 'inactive', 'hidden', 'deleted'].includes(st);
  };

  const hasSeed = Array.isArray(window.SEED_PRODUCTS) && window.SEED_PRODUCTS.length > 0;

  const cache = {
    products: hasSeed ? clone(window.SEED_PRODUCTS).filter(isLiveDoc) : [],
    settings: clone(BASE_SETTINGS)
  };

  let ldb = null;
  let fb = null;
  let ready = null;
  let authReady = null;
  let syncInFlight = null;
  const loadedScripts = new Set();

  /* ---------- helpers ---------- */
  async function sha256(s) {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
      return Array.from(new Uint8Array(b))
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('');
    } catch (_) {
      let h = 5381;
      for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
      return 'x' + Math.abs(h).toString(16);
    }
  }

  const loadScript = (src) => {
    if (loadedScripts.has(src)) return Promise.resolve();
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      loadedScripts.add(src);
      return Promise.resolve();
    }
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => {
        loadedScripts.add(src);
        res();
      };
      s.onerror = () => rej(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  };

  const withTimeout = (promise, ms, label = 'Operation') => {
    let timer;
    const timeout = new Promise((_, rej) => {
      timer = setTimeout(() => rej(new Error(label + ' timed out')), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  };

  const runIdle = (fn, delayMs = 2000) => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => fn(), { timeout: delayMs });
    } else {
      setTimeout(fn, delayMs);
    }
  };

  function localLoad() {
    try {
      const raw = JSON.parse(localStorage.getItem(LKEY) || 'null');
      if (raw && Array.isArray(raw.products)) {
        raw.orders ||= [];
        raw.messages ||= [];
        raw.settings ||= {};
        return raw;
      }
    } catch (_) {}
    return {
      products: hasSeed ? clone(window.SEED_PRODUCTS) : [],
      orders: [],
      messages: [],
      settings: {}
    };
  }

  function localSave() {
    try {
      localStorage.setItem(LKEY, JSON.stringify(ldb));
    } catch (_) {
      throw new Error('Browser storage full. Remove some product photos or export a backup.');
    }
  }

  const newOrderId = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return (
      'LM' +
      String(d.getFullYear()).slice(2) +
      p(d.getMonth() + 1) +
      p(d.getDate()) +
      '-' +
      (1000 + Math.floor(Math.random() * 9000))
    );
  };

  const authErrorText = (e) => {
    const code = (e && e.code) || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found')
      return 'Incorrect email or password.';
    if (code === 'auth/email-already-in-use')
      return 'An account with this email already exists. Try signing in.';
    if (code === 'auth/weak-password') return 'Password should be at least 6 characters.';
    if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a minute and try again.';
    if (code === 'auth/operation-not-allowed') return 'Email/password sign-in is not enabled in Firebase.';
    return (e && e.message) || 'Authentication failed. Please try again.';
  };

  function attachAuthListener() {
    if (!fb || !fb.auth || fb._listenerAttached || typeof fb.auth.onAuthStateChanged !== 'function') return;
    fb._listenerAttached = true;
    fb.auth.onAuthStateChanged((u) => {
      fb.user = u || null;
      window.dispatchEvent(new Event('auth:change'));
    });
  }

  function waitFirstAuthUser(authInstance, timeoutMs = 5000) {
    return withTimeout(
      new Promise((res) => {
        let settled = false;
        const off = authInstance.onAuthStateChanged((u) => {
          if (settled) return;
          settled = true;
          try {
            off();
          } catch (_) {}
          res(u || null);
        });
      }),
      timeoutMs,
      'Auth state'
    ).catch(() => authInstance.currentUser || null);
  }

  /* ---------- lazy auth loader ---------- */
  async function ensureAuth() {
    if (MODE === 'local') return;
    await init({ blockingSync: true });
    if (authReady) return authReady;
    authReady = (async () => {
      try {
        const v = '10.12.2';
        const base = 'https://www.gstatic.com/firebasejs/' + v + '/';
        if (!window.firebase || !window.firebase.auth) {
          await loadScript(base + 'firebase-auth-compat.js');
        }
        if (!fb) {
          fb = { db: window.firebase.firestore(), auth: null, user: null, _listenerAttached: false };
        }
        fb.auth = window.firebase.auth();
        fb.user = await waitFirstAuthUser(fb.auth, 5000);
        attachAuthListener();
      } catch (e) {
        authReady = null;
        throw e;
      }
    })();
    return authReady;
  }

  /* ---------- fetch active/live products from Firestore ---------- */
  async function fetchRemoteProducts(db) {
    const col = db.collection('products');
    try {
      const activeSnap = await col.where('active', '==', true).get();
      if (!activeSnap.empty) {
        return {
          empty: false,
          items: activeSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(isLiveDoc)
        };
      }
    } catch (_) {}

    const allSnap = await col.get();
    if (allSnap.empty) return { empty: true, items: [] };
    return {
      empty: false,
      items: allSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(isLiveDoc)
    };
  }

  async function syncRemote() {
    if (MODE !== 'firebase' || !fb || !fb.db || typeof fb.db.collection !== 'function') return;
    if (syncInFlight) return syncInFlight;
    syncInFlight = (async () => {
      try {
        const [remoteRes, ss] = await withTimeout(
          Promise.all([fetchRemoteProducts(fb.db), fb.db.collection('settings').doc('main').get()]),
          7000,
          'Firestore sync'
        );
        let changed = false;
        if (remoteRes && Array.isArray(remoteRes.items) && remoteRes.items.length > 0) {
          cache.products = remoteRes.items;
          changed = true;
        } else if (remoteRes && remoteRes.empty && !hasSeed) {
          cache.products = [];
          changed = true;
        }
        if (ss && ss.exists) {
          cache.settings = { ...clone(BASE_SETTINGS), ...ss.data() };
          changed = true;
        }
        if (changed) {
          window.dispatchEvent(new Event('store:updated'));
        }
      } catch (_) {
        // Keep seed/cached state smoothly without noisy errors on slow networks
      } finally {
        syncInFlight = null;
      }
    })();
    return syncInFlight;
  }

  /* ---------- init ---------- */
  function init(opts = {}) {
    if (ready) return ready;
    ready = (async () => {
      try {
        if (MODE === 'local') {
          ldb = localLoad();
          cache.products = (ldb.products || []).filter(isLiveDoc);
          cache.settings = { ...clone(BASE_SETTINGS), ...(ldb.settings || {}) };
          return;
        }

        const v = '10.12.2';
        const base = 'https://www.gstatic.com/firebasejs/' + v + '/';
        const page = (document.body && document.body.dataset && document.body.dataset.page) || '';
        const isHome = page === 'home' || location.pathname === '/' || location.pathname === '/index.html';
        const needsAuthNow =
          ['account', 'cart', 'checkout', 'admin'].includes(page) ||
          /account|cart|checkout|admin/i.test(location.pathname);

        await loadScript(base + 'firebase-app-compat.js');
        if (!window.firebase.apps.length) window.firebase.initializeApp(cfg().FIREBASE);
        await loadScript(base + 'firebase-firestore-compat.js');
        if (needsAuthNow) await loadScript(base + 'firebase-auth-compat.js');

        const db = window.firebase.firestore();
        try {
          db.settings({
            experimentalForceLongPolling: true,
            ignoreUndefinedProperties: true
          });
        } catch (_) {}

        fb = { db, auth: null, user: null, _listenerAttached: false };

        if (needsAuthNow) {
          fb.auth = window.firebase.auth();
          authReady = (async () => {
            fb.user = await waitFirstAuthUser(fb.auth, 5000);
            attachAuthListener();
          })();
          await authReady;
        }

        if (!opts.blockingSync && isHome && hasSeed && cache.products.length > 0) {
          const scheduleSync = () => runIdle(() => { syncRemote(); }, 2500);
          if (document.readyState === 'complete') scheduleSync();
          else window.addEventListener('load', scheduleSync, { once: true });
        } else {
          await syncRemote();
        }
      } catch (err) {
        ready = null;
        throw err;
      }
    })();
    return ready;
  }

  /* ---------- catalogue ---------- */
  const products = () => (Array.isArray(cache.products) ? cache.products.filter(isLiveDoc) : []);
  const product = (id) => products().find((p) => String(p.id) === String(id));
  const settings = () => cache.settings;
  const categories = () => ['Cosmetics', 'Garments', 'Footwear'];

  /* ---------- cart (always local) ---------- */
  const readCart = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CKEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  };
  const writeCart = (c) => {
    try {
      localStorage.setItem(CKEY, JSON.stringify(c));
    } catch (_) {}
    window.dispatchEvent(new Event('cart:change'));
  };
  const lineKey = (id, size, color) => [String(id), size || '', color || ''].join('|');

  const cart = {
    add(id, qty = 1, size = '', color = '') {
      const p = product(id);
      if (!p) return { ok: false, msg: 'This product is no longer available.' };
      const c = readCart();
      const k = lineKey(id, size, color);
      const l = c.find((x) => x.key === k);
      const stepQty = Math.max(1, Math.floor(numOr(qty, 1)));
      const want = (l ? Math.max(0, Math.floor(numOr(l.qty, 0))) : 0) + stepQty;
      const maxStock = Math.max(0, Math.floor(numOr(p.stock, 0)));
      if (maxStock < 1 || want > maxStock) {
        return { ok: false, msg: maxStock > 0 ? 'Only ' + maxStock + ' left in stock.' : 'Out of stock.' };
      }
      if (l) l.qty = want;
      else c.push({ key: k, id: String(id), size, color, qty: want });
      writeCart(c);
      return { ok: true };
    },
    setQty(key, qty) {
      const c = readCart();
      const idx = c.findIndex((x) => x.key === key);
      if (idx === -1) return;
      const l = c[idx];
      const p = product(l.id);
      const nextQty = Math.floor(numOr(qty, 0));
      if (nextQty <= 0) {
        c.splice(idx, 1);
      } else {
        const cap = p ? Math.max(0, Math.floor(numOr(p.stock, nextQty))) : nextQty;
        if (cap < 1) c.splice(idx, 1);
        else l.qty = Math.min(nextQty, cap);
      }
      writeCart(c);
    },
    remove(key) {
      writeCart(readCart().filter((x) => x.key !== key));
    },
    clear() {
      writeCart([]);
    },
    count: () => readCart().reduce((a, b) => a + Math.max(0, numOr(b && b.qty, 0)), 0),
    lines() {
      return readCart()
        .map((l) => ({ ...l, product: product(l.id) }))
        .filter((l) => l.product);
    }
  };

  function totals(payMode) {
    const s = settings();
    const lines = cart.lines();
    const subtotal = r2(lines.reduce((a, l) => a + numOr(l.product.price, 0) * numOr(l.qty, 0), 0));
    let shipping = 0;
    const freeThreshold = numOr(s.freeShipAbove, 999);
    if (lines.length) {
      const defaultFee = subtotal >= freeThreshold ? 0 : numOr(s.shippingFee, 0);
      const customLines = lines.filter((l) => numOr(l.product.customShipping, 0) > 0);
      const standardLines = lines.filter((l) => !(numOr(l.product.customShipping, 0) > 0));
      const customShip = customLines.reduce((a, l) => a + numOr(l.product.customShipping, 0) * numOr(l.qty, 0), 0);
      const standardShip = standardLines.length ? defaultFee : 0;
      shipping = r2(customShip + standardShip);
    }
    const codFee = payMode === 'COD' && lines.length ? numOr(s.codFee, 0) : 0;
    return {
      subtotal,
      shipping,
      codFee,
      total: r2(subtotal + shipping + codFee),
      count: lines.reduce((a, l) => a + numOr(l.qty, 0), 0),
      freeLeft: Math.max(0, r2(freeThreshold - subtotal))
    };
  }

  /* ---------- customer sign-in ---------- */
  const Auth = {
    user() {
      if (MODE === 'firebase') {
        const u = (fb && fb.user) || (fb && fb.auth && fb.auth.currentUser) || null;
        return u
          ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '' }
          : null;
      }
      try {
        return JSON.parse(localStorage.getItem(DKEY) || 'null');
      } catch (_) {
        return null;
      }
    },
    async signInWithEmail(email, password) {
      await ensureAuth();
      const em = String(email || '').trim();
      if (MODE === 'firebase') {
        try {
          const cred = await fb.auth.signInWithEmailAndPassword(em, password);
          fb.user = cred.user;
          window.dispatchEvent(new Event('auth:change'));
          return;
        } catch (e) {
          throw new Error(authErrorText(e));
        }
      }
      localStorage.setItem(
        DKEY,
        JSON.stringify({ uid: 'demo-' + em.toLowerCase(), name: em.split('@')[0], email: em, photo: '' })
      );
      window.dispatchEvent(new Event('auth:change'));
    },
    async signUpWithEmail(email, password, name) {
      await ensureAuth();
      const em = String(email || '').trim();
      const nm = String(name || '').trim() || em.split('@')[0];
      if (MODE === 'firebase') {
        try {
          const cred = await fb.auth.createUserWithEmailAndPassword(em, password);
          if (cred.user && typeof cred.user.updateProfile === 'function') {
            await cred.user.updateProfile({ displayName: nm });
          }
          fb.user = fb.auth.currentUser || cred.user;
          window.dispatchEvent(new Event('auth:change'));
          return;
        } catch (e) {
          throw new Error(authErrorText(e));
        }
      }
      localStorage.setItem(
        DKEY,
        JSON.stringify({ uid: 'demo-' + em.toLowerCase(), name: nm, email: em, photo: '' })
      );
      window.dispatchEvent(new Event('auth:change'));
    },
    async resetPassword(email) {
      await ensureAuth();
      const em = String(email || '').trim();
      if (MODE === 'firebase') {
        try {
          await fb.auth.sendPasswordResetEmail(em);
        } catch (e) {
          throw new Error(authErrorText(e));
        }
      }
    },
    async signIn() {
      await ensureAuth();
      if (MODE === 'firebase') {
        const provider = new window.firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try {
          const cred = await fb.auth.signInWithPopup(provider);
          if (cred && cred.user) {
            fb.user = cred.user;
            window.dispatchEvent(new Event('auth:change'));
          }
        } catch (e) {
          if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
            return fb.auth.signInWithRedirect(provider);
          }
          if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') {
            throw new Error('Sign-in was cancelled.');
          }
          throw new Error('Google sign-in failed. Please try again.');
        }
        return;
      }
      const email = prompt('DEMO SIGN-IN (real Google sign-in works after Firebase setup).\nEnter an email address:');
      if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Sign-in was cancelled.');
      const name = prompt('Your name:') || email.split('@')[0];
      localStorage.setItem(
        DKEY,
        JSON.stringify({ uid: 'demo-' + email.trim().toLowerCase(), name: name.trim(), email: email.trim(), photo: '' })
      );
      window.dispatchEvent(new Event('auth:change'));
    },
    async signOut() {
      await ensureAuth();
      if (MODE === 'firebase' && fb && fb.auth) {
        await fb.auth.signOut();
        fb.user = null;
        window.dispatchEvent(new Event('auth:change'));
      } else {
        localStorage.removeItem(DKEY);
        window.dispatchEvent(new Event('auth:change'));
      }
    }
  };

  async function listMyOrders() {
    await ensureAuth();
    const u = Auth.user();
    if (!u) return [];
    if (MODE === 'local') return (ldb.orders || []).filter((o) => o.uid === u.uid);
    const s = await fb.db.collection('orders').where('uid', '==', u.uid).get();
    return s.docs.map((d) => d.data()).sort((a, b) => (a.date < b.date ? 1 : -1));
  }

  /* ---------- orders (customer side) ---------- */
  async function placeOrder(address, paymentMode, paymentRef) {
    await ensureAuth();
    const lines = cart.lines();
    const user = Auth.user();
    if (!user) throw new Error('Please sign in to place your order.');
    if (!lines.length) throw new Error('Your bag is empty.');
    for (const l of lines) {
      if (numOr(l.qty, 0) > numOr(l.product.stock, 0)) {
        throw new Error(l.product.title + ' has only ' + numOr(l.product.stock, 0) + ' left.');
      }
    }
    const normalizedMode = paymentMode === 'COD' ? 'COD' : 'ONLINE';
    const t = totals(normalizedMode);
    const sellerState = String(cfg().SELLER_STATE || 'Haryana').trim().toLowerCase();
    const inter = String((address && address.state) || '').trim().toLowerCase() !== sellerState;

    const items = lines.map((l) => {
      const p = l.product;
      const qty = Math.max(1, numOr(l.qty, 1));
      const unitPrice = numOr(p.price, 0);
      const lineTotal = r2(unitPrice * qty);
      const rate = numOr(p.gst, 0);
      const taxable = r2(lineTotal / (1 + rate / 100));
      const gst = r2(lineTotal - taxable);
      return {
        id: p.id,
        sku: p.sku || '',
        hsn: p.hsn || '',
        title: p.title || '',
        size: l.size || '',
        color: l.color || '',
        qty,
        unitPrice,
        customShipping: numOr(p.customShipping, 0),
        gstRate: rate,
        taxable,
        gst,
        cgst: inter ? 0 : r2(gst / 2),
        sgst: inter ? 0 : r2(gst / 2),
        igst: inter ? gst : 0
      };
    });

    const sRate = items.length ? Math.max(0, ...items.map((i) => i.gstRate)) : 0;
    const chg = r2(t.shipping + t.codFee);
    const chgTaxable = r2(chg / (1 + sRate / 100));
    const chgGst = r2(chg - chgTaxable);
    const now = new Date().toISOString();

    const order = {
      id: '',
      uid: user.uid,
      email: user.email,
      date: now,
      status: 'Order Placed',
      timeline: ['Order Placed (' + new Date().toLocaleDateString('en-IN') + ')'],
      address: clean(address || {}),
      paymentMode: normalizedMode,
      paymentRef: paymentRef || '',
      items,
      subtotal: t.subtotal,
      shipping: t.shipping,
      codFee: t.codFee,
      total: t.total,
      shipRate: sRate,
      shipTaxable: chgTaxable,
      shipGst: chgGst,
      shipCgst: inter ? 0 : r2(chgGst / 2),
      shipSgst: inter ? 0 : r2(chgGst / 2),
      shipIgst: inter ? chgGst : 0,
      interstate: inter,
      courier: 'Blue Dart',
      awb: '',
      isReturn: false,
      returnDate: '',
      stockDeducted: true,
      restocked: false
    };

    const mobileDigits = String((address && address.mobile) || '').replace(/\D/g, '');
    const mobileHash = await sha256(mobileDigits);
    const trackDoc = (o) => ({
      id: o.id,
      mobileHash,
      status: o.status,
      timeline: o.timeline,
      courier: o.courier,
      awb: o.awb,
      items: o.items.map((i) => ({ title: i.title, size: i.size, color: i.color, qty: i.qty })),
      total: o.total,
      city: (address && address.city) || '',
      state: (address && address.state) || '',
      date: o.date
    });

    if (MODE === 'local') {
      order.id = newOrderId();
      order.mobileHash = mobileHash;
      lines.forEach((l) => {
        const p = cache.products.find((x) => String(x.id) === String(l.id));
        if (p) p.stock = Math.max(0, numOr(p.stock, 0) - numOr(l.qty, 0));
      });
      ldb.orders.unshift(order);
      localSave();
    } else {
      let lastErr;
      for (let i = 0; i < 3; i++) {
        order.id = newOrderId();
        try {
          const b = fb.db.batch();
          b.set(fb.db.collection('orders').doc(order.id), clean(order));
          b.set(fb.db.collection('tracking').doc(order.id), clean(trackDoc(order)));
          lines.forEach((l) => {
            const pRef = fb.db.collection('products').doc(String(l.id));
            const nextStock = Math.max(0, numOr(l.product.stock, 0) - numOr(l.qty, 0));
            b.set(pRef, { stock: nextStock }, { merge: true });
          });
          await b.commit();
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          if (!/exists|already/i.test(String(e && e.message))) break;
        }
      }
      if (lastErr) {
        throw new Error('Could not save your order. Please try again or contact support.');
      }
      lines.forEach((l) => {
        const p = cache.products.find((x) => String(x.id) === String(l.id));
        if (p) p.stock = Math.max(0, numOr(p.stock, 0) - numOr(l.qty, 0));
      });
    }
    cart.clear();
    return order;
  }

  async function liveBlueDartPull(doc) {
    const workerUrl = cfg().WORKER_URL;
    if (!doc || !doc.awb || !workerUrl) return doc;
    if (['Delivered', 'Returned', 'Cancelled'].includes(doc.status)) return doc;
    try {
      const r = await withTimeout(
        fetch(String(workerUrl).replace(/\/+$/, '') + '/bluedart-track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ awbs: [doc.awb] })
        }),
        6000,
        'Courier tracking'
      );
      const d = await r.json().catch(() => null);
      const tr = d && d.results && d.results[doc.awb];
      if (!tr || !tr.status) return doc;
      const nextTimeline = [...(doc.timeline || [])];
      if (tr.status !== doc.status) {
        nextTimeline.push(tr.status + ' (' + new Date().toLocaleDateString('en-IN') + ')');
      }
      if (tr.scanNote && !nextTimeline.includes(tr.scanNote)) {
        nextTimeline.push(tr.scanNote);
      }
      const updated = { ...doc, status: tr.status, timeline: nextTimeline, courier: doc.courier || 'Blue Dart' };
      if (
        MODE === 'firebase' &&
        fb &&
        fb.db &&
        (tr.status !== doc.status || nextTimeline.length !== (doc.timeline || []).length)
      ) {
        fb.db
          .collection('tracking')
          .doc(doc.id)
          .update(clean({ status: updated.status, timeline: updated.timeline }))
          .catch(() => {});
      }
      return updated;
    } catch (_) {
      return doc;
    }
  }

  async function track(orderId, mobile) {
    await init({ blockingSync: true });
    const id = String(orderId || '').trim().toUpperCase();
    const digits = String(mobile || '').replace(/\D/g, '');
    if (!id || !digits) return null;
    const mh = await sha256(digits);
    if (MODE === 'local') {
      const o = (ldb.orders || []).find((x) => String(x.id || '').toUpperCase() === id && x.mobileHash === mh);
      if (!o) return null;
      return liveBlueDartPull({
        id: o.id,
        status: o.status,
        timeline: o.timeline,
        courier: o.courier,
        awb: o.awb,
        items: o.items,
        total: o.total,
        city: o.address && o.address.city,
        state: o.address && o.address.state,
        date: o.date
      });
    }
    try {
      const d = await fb.db.collection('tracking').doc(id).get();
      if (!d.exists || d.data().mobileHash !== mh) return null;
      return liveBlueDartPull(d.data());
    } catch (_) {
      return null;
    }
  }

  async function sendMessage(m) {
    await init({ blockingSync: true });
    const doc = {
      name: String((m && m.name) || '').trim(),
      email: String((m && m.email) || '').trim(),
      phone: String((m && m.phone) || '').trim(),
      orderId: String((m && m.orderId) || '').trim(),
      message: String((m && m.message) || '').trim(),
      date: new Date().toISOString(),
      read: false
    };
    if (MODE === 'local') {
      doc.id = 'MSG' + Date.now();
      ldb.messages.unshift(doc);
      localSave();
    } else {
      await fb.db.collection('messages').add(doc);
    }
  }

  /* ---------- admin ---------- */
  const Admin = {
    mode: MODE,
    async hasLocalPassword() {
      return !!localStorage.getItem(AKEY);
    },
    async setLocalPassword(pw) {
      localStorage.setItem(AKEY, await sha256(pw));
      sessionStorage.setItem(SKEY, '1');
    },
    async login(a, b) {
      await ensureAuth();
      if (MODE === 'firebase') {
        if (a === 'google') await Auth.signIn();
        else await fb.auth.signInWithEmailAndPassword(a, b);
        if (!(await Admin.isAuthed())) {
          await fb.auth.signOut();
          throw new Error('This account is not the store admin.');
        }
        return true;
      }
      if ((await sha256(a)) === localStorage.getItem(AKEY)) {
        sessionStorage.setItem(SKEY, '1');
        return true;
      }
      throw new Error('Wrong password');
    },
    async logout() {
      sessionStorage.removeItem(SKEY);
      if (fb && fb.auth && typeof fb.auth.signOut === 'function') await fb.auth.signOut();
      if (fb) fb.user = null;
    },
    async isAuthed() {
      await ensureAuth();
      if (MODE === 'firebase') {
        const u = fb && fb.user;
        const adminEmail = String(cfg().ADMIN_EMAIL || '').trim().toLowerCase();
        return !!u && !!adminEmail && String(u.email || '').toLowerCase() === adminEmail;
      }
      return sessionStorage.getItem(SKEY) === '1';
    },
    async allProducts() {
      await init({ blockingSync: true });
      if (MODE === 'local') return ldb.products;
      const s = await fb.db.collection('products').get();
      cache.products = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      return cache.products;
    },
    async saveProduct(rawProd) {
      await init({ blockingSync: true });
      const p = clone(rawProd || {});
      p.id = String(p.id || 'LM-' + Date.now().toString(36).toUpperCase());
      p.price = numOr(p.price, 0);
      p.mrp = numOr(p.mrp, p.price);
      p.gst = numOr(p.gst, 0);
      p.stock = Math.max(0, numOr(p.stock, 0));
      p.customShipping = numOr(p.customShipping, 0);
      if (typeof p.active !== 'boolean') p.active = true;
      p.images = (Array.isArray(p.images) ? p.images : []).filter(Boolean).slice(0, 4);
      p.createdAt ||= new Date().toISOString();
      if (MODE === 'local') {
        const i = ldb.products.findIndex((x) => String(x.id) === String(p.id));
        if (i > -1) ldb.products[i] = p;
        else ldb.products.unshift(p);
        cache.products = ldb.products.filter(isLiveDoc);
        localSave();
      } else {
        await fb.db.collection('products').doc(p.id).set(clean(p));
        const i = cache.products.findIndex((x) => String(x.id) === String(p.id));
        if (isLiveDoc(p)) {
          if (i > -1) cache.products[i] = p;
          else cache.products.unshift(p);
        } else if (i > -1) {
          cache.products.splice(i, 1);
        }
      }
      return p;
    },
    async deleteProduct(id) {
      await init({ blockingSync: true });
      const targetId = String(id);
      if (MODE === 'local') {
        ldb.products = ldb.products.filter((p) => String(p.id) !== targetId);
        cache.products = ldb.products.filter(isLiveDoc);
        localSave();
      } else {
        await fb.db.collection('products').doc(targetId).delete();
        cache.products = cache.products.filter((p) => String(p.id) !== targetId);
      }
    },
    async saveSettings(s) {
      await init({ blockingSync: true });
      cache.settings = { ...cache.settings, ...(s || {}) };
      if (MODE === 'local') {
        ldb.settings = cache.settings;
        localSave();
      } else {
        await fb.db.collection('settings').doc('main').set(clean(cache.settings));
      }
    },
    async listOrders() {
      await init({ blockingSync: true });
      if (MODE === 'local') return ldb.orders;
      const s = await fb.db.collection('orders').orderBy('date', 'desc').limit(1000).get();
      return s.docs.map((d) => d.data());
    },
    async updateOrder(order, patch = {}, extraNote = '') {
      await init({ blockingSync: true });
      const o = clone(order || {});
      const pPatch = patch && typeof patch === 'object' ? patch : {};
      o.timeline = [...(o.timeline || [])];
      if (pPatch.status && pPatch.status !== o.status) {
        o.timeline.push(pPatch.status + ' (' + new Date().toLocaleDateString('en-IN') + ')');
        if (pPatch.status === 'Returned' && !o.isReturn) {
          o.isReturn = true;
          o.returnDate = new Date().toISOString();
        }
      }
      if (extraNote && !o.timeline.includes(extraNote)) {
        o.timeline.push(extraNote);
      }
      const prevStatus = o.status;
      Object.assign(o, pPatch);
      const becameReturnOrCancel =
        (o.status === 'Cancelled' || o.status === 'Returned') &&
        (prevStatus !== o.status || !o.restocked);
      const restock = becameReturnOrCancel && o.stockDeducted && !o.restocked;
      if (restock) o.restocked = true;

      if (MODE === 'local') {
        const i = ldb.orders.findIndex((x) => x.id === o.id);
        if (i > -1) ldb.orders[i] = o;
        else ldb.orders.unshift(o);
        if (restock) {
          (o.items || []).forEach((it) => {
            const p = ldb.products.find((x) => String(x.id) === String(it.id));
            if (p) p.stock = numOr(p.stock, 0) + numOr(it.qty, 0);
          });
        }
        localSave();
      } else {
        const b = fb.db.batch();
        b.set(fb.db.collection('orders').doc(o.id), clean(o));
        b.set(
          fb.db.collection('tracking').doc(o.id),
          clean({
            status: o.status,
            timeline: o.timeline,
            courier: o.courier,
            awb: o.awb
          }),
          { merge: true }
        );
        if (restock) {
          (o.items || []).forEach((it) => {
            const pRef = fb.db.collection('products').doc(String(it.id));
            b.set(
              pRef,
              { stock: window.firebase.firestore.FieldValue.increment(numOr(it.qty, 0)) },
              { merge: true }
            );
          });
        }
        await b.commit();
      }
      return o;
    },
    async listMessages() {
      await init({ blockingSync: true });
      if (MODE === 'local') return ldb.messages;
      const s = await fb.db.collection('messages').orderBy('date', 'desc').limit(300).get();
      return s.docs.map((d) => ({ ...d.data(), id: d.id }));
    },
    async setMessageRead(id, read) {
      await init({ blockingSync: true });
      if (MODE === 'local') {
        const m = ldb.messages.find((x) => String(x.id) === String(id));
        if (m) {
          m.read = read;
          localSave();
        }
      } else {
        await fb.db.collection('messages').doc(String(id)).update({ read });
      }
    },
    async deleteMessage(id) {
      await init({ blockingSync: true });
      if (MODE === 'local') {
        ldb.messages = ldb.messages.filter((x) => String(x.id) !== String(id));
        localSave();
      } else {
        await fb.db.collection('messages').doc(String(id)).delete();
      }
    },
    exportData: () => JSON.stringify(ldb || localLoad(), null, 1),
    importData(txt) {
      const o = JSON.parse(txt);
      if (!o || !Array.isArray(o.products)) throw new Error('Invalid backup file');
      ldb = {
        products: o.products,
        orders: o.orders || [],
        messages: o.messages || [],
        settings: o.settings || {}
      };
      cache.products = ldb.products.filter(isLiveDoc);
      cache.settings = { ...clone(BASE_SETTINGS), ...ldb.settings };
      localSave();
      location.reload();
    },
    resetLocal() {
      localStorage.removeItem(LKEY);
      localStorage.removeItem(DKEY);
      sessionStorage.removeItem(SKEY);
      location.reload();
    }
  };

  const storeApi = {
    mode: MODE,
    init,
    products,
    product,
    settings,
    categories,
    cart,
    totals,
    placeOrder,
    track,
    sendMessage,
    listMyOrders,
    Auth,
    Admin,
    sha256
  };

  if (typeof window !== 'undefined') {
    window.Store = storeApi;
  }

  return storeApi;
})();
