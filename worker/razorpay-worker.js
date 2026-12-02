/* LUUMIYA — Razorpay Cloudflare Worker (free plan chalega).
   Endpoints:  POST /create-order  { amount (paise), receipt }  ->  { id, amount, currency }
               POST /verify        { razorpay_order_id, razorpay_payment_id, razorpay_signature } -> { ok }
   Secrets (Cloudflare dashboard > Worker > Settings > Variables, "Encrypt" karein):
     RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
   Optional variable: ALLOWED_ORIGIN (comma-separated allowed origins, default https://luumiya.com)  */
export default {
  async fetch(req, env) {
    const allowedOrigins = (env.ALLOWED_ORIGIN || 'https://luumiya.com')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const reqOrigin = req.headers.get('Origin') || '';
    const corsOrigin = allowedOrigins.includes(reqOrigin) ? reqOrigin : (allowedOrigins[0] || 'https://luumiya.com');

    const cors = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json' }
      });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!reqOrigin || !allowedOrigins.includes(reqOrigin)) return json({ error: 'Forbidden' }, 403);

    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      return json({ error: 'Payment gateway not configured' }, 500);
    }

    const url = new URL(req.url);
    let body;
    try {
      body = await req.json();
    } catch (_) {
      return json({ error: 'Bad JSON' }, 400);
    }

    if (url.pathname === '/create-order') {
      const amount = Number(body.amount);
      if (!Number.isInteger(amount) || amount < 100 || amount > 50000000) {
        return json({ error: 'Invalid amount' }, 400);
      }
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Basic ' + btoa(env.RAZORPAY_KEY_ID + ':' + env.RAZORPAY_KEY_SECRET)
        },
        body: JSON.stringify({
          amount,
          currency: 'INR',
          receipt: String(body.receipt || 'LM' + Date.now()).slice(0, 40)
        })
      });
      const d = await r.json();
      return r.ok
        ? json({ id: d.id, amount: d.amount, currency: d.currency })
        : json({ error: 'Razorpay error' }, 502);
    }

    if (url.pathname === '/verify') {
      const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = body;
      if (!o || !p || !s) return json({ ok: false }, 400);
      const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(env.RAZORPAY_KEY_SECRET),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(o + '|' + p));
      const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
      return json({ ok: hex === s });
    }

    return json({ error: 'Not found' }, 404);
  }
};
