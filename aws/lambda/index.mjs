/* ============================================================================
   Laarish — Razorpay backend on AWS Lambda (single function, zero deps)
   ----------------------------------------------------------------------------
   One Lambda handles all three routes via its Function URL:

     POST  /createOrder     → creates a Razorpay order
     POST  /verifyPayment   → verifies the payment signature (HMAC SHA256)
     POST  /razorpayWebhook → verifies + processes Razorpay webhooks

   No npm packages required — uses Node 20's built-in fetch + crypto only.
   Paste this straight into the Lambda console code editor.

   Environment variables (Lambda → Configuration → Environment variables):
     RAZORPAY_KEY_ID         = rzp_test_So2wp6WecUip8S   (or live key)
     RAZORPAY_KEY_SECRET     = xOCopTuJWkJJlAgk8wS19LRQ  (or live secret)
     RAZORPAY_WEBHOOK_SECRET = (the string you set in the Razorpay dashboard)

   Runtime: Node.js 20.x   Handler: index.handler
============================================================================ */

import crypto from 'node:crypto';

// Server-trusted catalogue. Browser-sent amounts are ignored.
const PRODUCTS = {
  'agriculturist':      { name: 'I Am An Agriculturist',        amount:  87500 },
  'agriculturist-gift': { name: 'I Am An Agriculturist (Gift)', amount:  87500 }
};

const KEY_ID         = process.env.RAZORPAY_KEY_ID || '';
const KEY_SECRET     = process.env.RAZORPAY_KEY_SECRET || '';
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';

// ---- helpers --------------------------------------------------------------
function json(statusCode, obj) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(obj)
  };
}
function str(v, max) { return (typeof v === 'string' ? v : '').trim().slice(0, max || 200); }

function getRawBody(event) {
  if (!event.body) return '';
  return event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
}

function validateCustomer(c) {
  if (!c || typeof c !== 'object') return 'customer required';
  if (!c.name || c.name.length < 2)  return 'name invalid';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email || '')) return 'email invalid';
  if (!/[0-9 +()-]{10,}/.test(c.phone || '')) return 'phone invalid';
  return null;
}
function validateShipping(s) {
  if (!s || typeof s !== 'object') return 'shipping required';
  if (!s.line1 || s.line1.length < 3) return 'address line 1 invalid';
  if (!s.city)  return 'city invalid';
  if (!s.state) return 'state invalid';
  if (!/^[1-9][0-9]{5}$/.test(s.pin || '')) return 'pin invalid';
  return null;
}

// ---- POST /createOrder ----------------------------------------------------
async function createOrder(body) {
  if (body.honeypot) return json(400, { error: 'rejected' });

  const productId = str(body.productId, 64);
  const product = PRODUCTS[productId];
  if (!product) return json(400, { error: 'unknown product' });

  const customer = {
    name:  str(body.customer && body.customer.name, 120),
    email: str(body.customer && body.customer.email, 200).toLowerCase(),
    phone: str(body.customer && body.customer.phone, 32)
  };
  const cErr = validateCustomer(customer);
  if (cErr) return json(400, { error: cErr });

  const shipping = {
    line1:   str(body.shipping && body.shipping.line1, 200),
    line2:   str(body.shipping && body.shipping.line2, 200),
    city:    str(body.shipping && body.shipping.city, 80),
    state:   str(body.shipping && body.shipping.state, 80),
    pin:     str(body.shipping && body.shipping.pin, 10),
    country: str((body.shipping && body.shipping.country) || 'India', 80)
  };
  const sErr = validateShipping(shipping);
  if (sErr) return json(400, { error: sErr });

  if (!KEY_ID || !KEY_SECRET) return json(500, { error: 'payments not configured' });

  const amount = product.amount;          // server-trusted, in paise
  const receipt = 'rcpt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);

  // Razorpay Orders API — Basic auth with key_id:key_secret
  const auth = Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64');
  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount,
      currency: 'INR',
      receipt,
      notes: {
        productId,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        // Shipping captured in the order notes — visible in the Razorpay dashboard
        shipping: [shipping.line1, shipping.line2, shipping.city,
                   shipping.state, shipping.pin, shipping.country].filter(Boolean).join(', ')
      }
    })
  });

  const data = await resp.json();
  if (!resp.ok) {
    console.error('razorpay createOrder error', data);
    return json(resp.status === 401 ? 401 : 500,
      { error: (data.error && data.error.description) || 'could not create order' });
  }

  return json(200, { id: data.id, amount: data.amount, currency: data.currency, keyId: KEY_ID });
}

// ---- POST /verifyPayment --------------------------------------------------
function verifyPayment(body) {
  const { orderId, paymentId, signature } = body || {};
  if (!orderId || !paymentId || !signature) return json(400, { error: 'orderId, paymentId, signature required' });
  if (!KEY_SECRET) return json(500, { error: 'payments not configured' });

  const expected = crypto.createHmac('sha256', KEY_SECRET)
    .update(orderId + '|' + paymentId).digest('hex');

  if (expected !== signature) {
    console.warn('verifyPayment: bad signature', orderId, paymentId);
    return json(400, { error: 'invalid signature' });
  }
  // TODO (optional): persist paid order to DynamoDB here.
  return json(200, { ok: true, orderId, paymentId });
}

// ---- POST /razorpayWebhook ------------------------------------------------
function razorpayWebhook(rawBody, headers) {
  if (!WEBHOOK_SECRET) return json(500, { error: 'webhook not configured' });

  const sig = headers['x-razorpay-signature'] || headers['X-Razorpay-Signature'];
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  if (sig !== expected) {
    console.warn('webhook: bad signature');
    return json(400, { error: 'invalid signature' });
  }

  let event;
  try { event = JSON.parse(rawBody); } catch { return json(400, { error: 'bad json' }); }

  // Idempotent handling — log/act on the event. (Add DynamoDB writes if needed.)
  console.log('webhook event:', event.event);
  // event.payload.payment.entity / event.payload.order.entity available here.

  return json(200, { ok: true });
}

// ---- Lambda entry point ---------------------------------------------------
export const handler = async (event) => {
  const method = event.requestContext?.http?.method || event.httpMethod || 'GET';
  const path = (event.rawPath || event.requestContext?.http?.path || '').toLowerCase();
  const headers = event.headers || {};

  if (method === 'OPTIONS') return { statusCode: 204, body: '' };   // CORS handled by Function URL config
  if (method !== 'POST') return json(405, { error: 'POST only' });

  const rawBody = getRawBody(event);

  try {
    if (path.endsWith('/razorpaywebhook')) {
      return razorpayWebhook(rawBody, headers);
    }

    let body = {};
    try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { return json(400, { error: 'invalid JSON' }); }

    if (path.endsWith('/createorder'))   return await createOrder(body);
    if (path.endsWith('/verifypayment')) return verifyPayment(body);

    return json(404, { error: 'unknown route' });
  } catch (err) {
    console.error('handler error', err);
    return json(500, { error: 'server error' });
  }
};
