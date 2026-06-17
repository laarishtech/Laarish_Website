#!/usr/bin/env node
/* Local development server — Razorpay test mode WITHOUT Firebase Functions.
   ============================================================================
   Serves the static site from public_html/ AND handles the two Razorpay
   endpoints (/api/createOrder, /api/verifyPayment) locally, so you can run
   the full payment flow on http://localhost:8000 without deploying anything.

   - Reads RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET from functions/.secret.local
     (same file the Firebase Emulator uses).
   - Uses the razorpay SDK that was installed by `npm install` in functions/.
   - Does NOT persist orders. For test-mode end-to-end UI/payment validation
     only. Use Firebase Functions for production.

   Run:   node dev-server.js
   Open:  http://localhost:8000/shop
============================================================================ */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

// ---- Load Razorpay credentials from functions/.secret.local ---------------
function loadSecrets() {
  const file = path.join(__dirname, 'functions', '.secret.local');
  const env = {};
  if (fs.existsSync(file)) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line) => {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2];
    });
  }
  return env;
}
const SECRETS = loadSecrets();
const RAZORPAY_KEY_ID     = SECRETS.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = SECRETS.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET || '';

if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  console.error('\n[dev-server] Missing Razorpay credentials.');
  console.error('             Add them to functions/.secret.local (KEY=value lines).\n');
}

// ---- Load Razorpay SDK from functions/node_modules ------------------------
let Razorpay;
try {
  Razorpay = require(path.join(__dirname, 'functions', 'node_modules', 'razorpay'));
} catch (err) {
  console.error('\n[dev-server] Could not load razorpay SDK.');
  console.error('             Run:  cd functions && npm install\n');
  process.exit(1);
}
const rzp = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });

// ---- Static catalog — must match functions/index.js + payments-config -----
const PRODUCTS = {
  'agriculturist':      { name: 'I Am An Agriculturist',        amount:  87500 },
  'agriculturist-gift': { name: 'I Am An Agriculturist (Gift)', amount:  87500 },
  'architect':          { name: 'I Am An Architect',            amount: 149900 },
  'architect-gift':     { name: 'I Am An Architect (Gift)',     amount: 149900 },
  'doctor':             { name: 'I Am A Doctor',                amount: 149900 },
  'doctor-gift':        { name: 'I Am A Doctor (Gift)',         amount: 149900 }
};

// ---- Static file serving (cleanUrls: /shop → /shop.html) ------------------
const ROOT = path.join(__dirname, 'public_html');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.txt':  'text/plain; charset=utf-8',
  '.xml':  'application/xml; charset=utf-8'
};

function safeJoin(root, p) {
  const full = path.normalize(path.join(root, p));
  if (!full.startsWith(root)) return null;
  return full;
}

function serveStatic(req, res) {
  const parsed = url.parse(req.url);
  let pathname = decodeURIComponent(parsed.pathname || '/');
  if (pathname === '/') pathname = '/index.html';

  let candidate = safeJoin(ROOT, pathname);
  if (!candidate) { res.writeHead(403); return res.end('Forbidden'); }

  // cleanUrls: try /foo, then /foo.html if /foo doesn't exist
  if (!fs.existsSync(candidate) && !path.extname(pathname)) {
    candidate = safeJoin(ROOT, pathname + '.html');
  }
  if (!candidate || !fs.existsSync(candidate)) {
    res.writeHead(404, { 'Content-Type': 'text/html' });
    return res.end('<h1>404</h1><p>Not found: ' + pathname + '</p>');
  }

  const stat = fs.statSync(candidate);
  if (stat.isDirectory()) {
    candidate = path.join(candidate, 'index.html');
    if (!fs.existsSync(candidate)) {
      res.writeHead(404); return res.end('Not found');
    }
  }
  const ext = path.extname(candidate).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(candidate).pipe(res);
}

// ---- JSON body parser -----------------------------------------------------
function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 64 * 1024) reject(new Error('payload too large')); });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

// ---- Validation -----------------------------------------------------------
function sanitiseStr(s, max) {
  if (typeof s !== 'string') return '';
  return s.trim().slice(0, max || 200);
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

// ---- API handlers ---------------------------------------------------------
async function handleCreateOrder(req, res) {
  try {
    const body = await readJson(req);
    if (body.honeypot) return sendJson(res, 400, { error: 'rejected' });

    const productId = sanitiseStr(body.productId, 64);
    const product = PRODUCTS[productId];
    if (!product) return sendJson(res, 400, { error: 'unknown product' });

    const customer = {
      name:  sanitiseStr(body.customer && body.customer.name, 120),
      email: sanitiseStr(body.customer && body.customer.email, 200).toLowerCase(),
      phone: sanitiseStr(body.customer && body.customer.phone, 32)
    };
    const cErr = validateCustomer(customer);
    if (cErr) return sendJson(res, 400, { error: cErr });

    const shipping = {
      line1:   sanitiseStr(body.shipping && body.shipping.line1, 200),
      line2:   sanitiseStr(body.shipping && body.shipping.line2, 200),
      city:    sanitiseStr(body.shipping && body.shipping.city, 80),
      state:   sanitiseStr(body.shipping && body.shipping.state, 80),
      pin:     sanitiseStr(body.shipping && body.shipping.pin, 10),
      country: sanitiseStr((body.shipping && body.shipping.country) || 'India', 80)
    };
    const sErr = validateShipping(shipping);
    if (sErr) return sendJson(res, 400, { error: sErr });

    // Server-trusted price (browser amount ignored — same as the Cloud Function)
    const amount = product.amount;
    if (amount < 100) return sendJson(res, 400, { error: 'amount must be >= 100 paise' });

    const receipt = 'rcpt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    const order = await rzp.orders.create({
      amount,
      currency: 'INR',
      receipt,
      notes: { productId, name: customer.name, email: customer.email, phone: customer.phone }
    });

    console.log('[create-order]', order.id, '₹' + (amount / 100), customer.email);

    return sendJson(res, 200, {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error('[create-order] failed:', err && err.message);
    const status = (err && err.statusCode) || (err && err.message === 'invalid JSON' ? 400 : 500);
    return sendJson(res, status, { error: (err && err.error && err.error.description) || err.message || 'failed' });
  }
}

async function handleVerifyPayment(req, res) {
  try {
    const { orderId, paymentId, signature } = await readJson(req);
    if (!orderId || !paymentId || !signature) {
      return sendJson(res, 400, { error: 'orderId, paymentId, signature required' });
    }
    const expected = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(orderId + '|' + paymentId)
      .digest('hex');
    if (expected !== signature) {
      console.warn('[verify-payment] signature MISMATCH', { orderId, paymentId });
      return sendJson(res, 400, { error: 'invalid signature' });
    }
    console.log('[verify-payment] OK', orderId, paymentId);
    return sendJson(res, 200, { ok: true, orderId, paymentId });
  } catch (err) {
    console.error('[verify-payment] failed:', err && err.message);
    return sendJson(res, 500, { error: err.message || 'verify failed' });
  }
}

// ---- Router ---------------------------------------------------------------
const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url);
  const pathname = parsed.pathname || '/';

  // CORS — useful if you ever open the page via file://
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (req.method === 'POST' && pathname === '/api/createOrder')   return handleCreateOrder(req, res);
  if (req.method === 'POST' && pathname === '/api/verifyPayment') return handleVerifyPayment(req, res);

  if (req.method === 'GET') return serveStatic(req, res);

  res.writeHead(405); res.end('Method not allowed');
});

const PORT = parseInt(process.env.PORT || '8000', 10);
server.listen(PORT, () => {
  console.log('\n╭───────────────────────────────────────────────────────────╮');
  console.log('│  Laarish dev server — Razorpay test mode                 │');
  console.log('├───────────────────────────────────────────────────────────┤');
  console.log('│  Site:        http://localhost:' + PORT + '/shop                 │');
  console.log('│  API:         POST /api/createOrder, /api/verifyPayment  │');
  console.log('│  Razorpay:    ' + (RAZORPAY_KEY_ID ? RAZORPAY_KEY_ID.padEnd(43) : '(missing — see functions/.secret.local)        ') + '│');
  console.log('╰───────────────────────────────────────────────────────────╯\n');
});
