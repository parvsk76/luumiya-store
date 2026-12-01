/* Cloudflare Worker: keeps Razorpay key_secret on the server only.
   Secrets (never commit): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, set with `wrangler secret put` */
export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || 'https://luumiya.com',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
      status, headers: { ...cors, 'Content-Type': 'application/json' }
    });
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

    const url = new URL(request.url);
    const body = await request.json().catch(() => ({}));

    if (url.pathname === '/create-order') {
      const amount = Math.round(Number(body.amount));
      if (!Number.isInteger(amount) || amount < 100) return json({ error: 'Invalid amount' }, 400);
      const auth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, currency: 'INR', receipt: 'lm_' + Date.now() })
      });
      return json(await r.json(), r.status);
    }

    if (url.pathname === '/verify') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return json({ ok: false }, 400);
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.RAZORPAY_KEY_SECRET),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sig = await crypto.subtle.sign('HMAC', key,
        new TextEncoder().encode(`${razorpay_order_id}|${razorpay_payment_id}`));
      const expected = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
      return json({ ok: expected === razorpay_signature });
    }

    return json({ error: 'Not found' }, 404);
  }
};
