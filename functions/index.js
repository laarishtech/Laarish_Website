/* ============================================================================
   Laarish — Cloud Functions backend for Razorpay payments
   ----------------------------------------------------------------------------
   Two callable functions (require Firebase Auth) + one webhook (HMAC-secured):

     callable  createOrder      — Browser only. Auth-required via Firebase Auth.
                                  Body: { productId, amount, customer{}, shipping{} }
                                  Returns: { id, amount, currency, keyId }
                                  Side effect: writes draft `orders/{id}` doc.

     callable  verifyPayment    — Browser only. Auth-required.
                                  Body: { orderId, paymentId, signature }
                                  Returns: { ok, orderId, paymentId }
                                  Side effect: marks `orders/{id}` paid.

     onRequest razorpayWebhook  — Razorpay → us, server-to-server. Cannot use
                                  Firebase Auth (Razorpay can't get a Firebase
                                  token). Secured by HMAC SHA256 of
                                  RAZORPAY_WEBHOOK_SECRET. This is the same
                                  pattern Stripe, GitHub, PayPal all use.

   Secrets (Firebase Secret Manager):
     RAZORPAY_KEY_ID
     RAZORPAY_KEY_SECRET
     RAZORPAY_WEBHOOK_SECRET    (set after creating webhook in Razorpay dashboard)
============================================================================ */

const { onRequest, onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { setGlobalOptions } = require('firebase-functions/v2');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const nodemailer = require('nodemailer');

admin.initializeApp();
const db = admin.firestore();

setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const RAZORPAY_KEY_ID         = defineSecret('RAZORPAY_KEY_ID');
const RAZORPAY_KEY_SECRET     = defineSecret('RAZORPAY_KEY_SECRET');
const SMTP_USER               = defineSecret('SMTP_USER');
const SMTP_PASS               = defineSecret('SMTP_PASS');
const RAZORPAY_WEBHOOK_SECRET = defineSecret('RAZORPAY_WEBHOOK_SECRET');

// Server-trusted product catalogue. Browser-sent amounts are ignored.
// Amounts are in paise. Agriculturist is the launch lead product at ₹875.
const PRODUCTS = {
  'agriculturist':      { name: 'I Am An Agriculturist',         amount:  87500 },
  'agriculturist-gift': { name: 'I Am An Agriculturist (Gift)',  amount:  87500 },
  'architect':          { name: 'I Am An Architect',             amount: 149900 },
  'architect-gift':     { name: 'I Am An Architect (Gift)',      amount: 149900 },
  'doctor':             { name: 'I Am A Doctor',                 amount: 149900 },
  'doctor-gift':        { name: 'I Am A Doctor (Gift)',          amount: 149900 }
};

// ---- Validation helpers ---------------------------------------------------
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

// ---- Email (Nodemailer over Gmail SMTP) -----------------------------------
// `sendOrderConfirmationEmail(order)` sends a Laarish-branded HTML receipt to
// the customer's verified Google email. Called from BOTH verifyPayment (fast,
// happy-path) and razorpayWebhook (safety net) — idempotent via the
// `emailSentAt` field on the order doc so the customer gets exactly one email.
function makeTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() }
  });
}

function rupees(paise) {
  const n = Math.round((paise || 0) / 100);
  return '₹' + n.toLocaleString('en-IN');
}
function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function buildOrderEmail(order) {
  const name      = esc(order.customer && order.customer.name)  || 'Friend';
  const productName = esc(order.productName || 'Laarish Kit');
  const orderId   = esc(order.orderId || '');
  const paymentId = esc(order.paymentId || '—');
  const amountStr = rupees(order.amount);
  const s = order.shipping || {};
  const addressLines = [s.line1, s.line2, s.city + ', ' + s.state + ' ' + s.pin, s.country]
    .filter(Boolean).map(esc);

  const subject = 'Your Laarish order is confirmed — ' + productName;

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#FFF8E7;font-family:'Helvetica Neue',Arial,sans-serif;color:#1A1433">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#FFF8E7;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="max-width:560px;background:#FFFFFF;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(26,20,51,.08)">
        <tr><td style="background:#1A1433;padding:24px 28px;color:#FFD200;font-size:22px;font-weight:800;letter-spacing:0.5px;">
          Laarish
        </td></tr>
        <tr><td style="padding:28px 28px 8px">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#1A1433">Thank you, ${name}.</h1>
          <p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#4A4360">
            Your order is confirmed. We're packing your <strong>${productName}</strong> right now and it will be on its way within 24 hours.
          </p>
        </td></tr>
        <tr><td style="padding:0 28px 8px">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#FFF8E7;border-radius:10px;padding:18px 20px">
            <tr><td style="font-size:13px;color:#4A4360;padding-bottom:6px">ORDER</td></tr>
            <tr><td style="font-size:15px;color:#1A1433;font-weight:600">${productName}</td></tr>
            <tr><td style="font-size:13px;color:#4A4360;padding-top:14px">ORDER ID</td></tr>
            <tr><td style="font-size:14px;color:#1A1433;font-family:monospace">${orderId}</td></tr>
            <tr><td style="font-size:13px;color:#4A4360;padding-top:14px">PAYMENT ID</td></tr>
            <tr><td style="font-size:14px;color:#1A1433;font-family:monospace">${paymentId}</td></tr>
            <tr><td style="font-size:13px;color:#4A4360;padding-top:14px">AMOUNT</td></tr>
            <tr><td style="font-size:18px;color:#1A1433;font-weight:800">${amountStr}</td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:18px 28px 8px">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#FFF8E7;border-radius:10px;padding:18px 20px">
            <tr><td style="font-size:13px;color:#4A4360;padding-bottom:8px">SHIPPING TO</td></tr>
            <tr><td style="font-size:14px;line-height:1.55;color:#1A1433">${addressLines.join('<br>')}</td></tr>
            <tr><td style="font-size:13px;color:#4A4360;padding-top:14px">EXPECTED DELIVERY</td></tr>
            <tr><td style="font-size:14px;color:#1A1433;font-weight:600">3–5 business days</td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:24px 28px 8px;font-size:14px;line-height:1.55;color:#4A4360">
          Any questions? Just reply to this email — we read every one. Or write to <a href="mailto:laarish@laarish.com" style="color:#00A488">laarish@laarish.com</a>.
        </td></tr>
        <tr><td style="padding:24px 28px 28px;font-size:12px;color:#4A4360;border-top:1px solid rgba(26,20,51,0.08)">
          Laarish Experiential Toys LLP &middot; Bengaluru, India &middot; GST 29AAMFL4078K1ZM<br>
          <em style="font-family:Georgia,serif">Play that quietly builds their future.</em>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const text = [
    'Thank you, ' + name + '.',
    '',
    'Your order is confirmed. We\'re packing your ' + productName + ' right now and it will be on its way within 24 hours.',
    '',
    'Order:       ' + productName,
    'Order ID:    ' + orderId,
    'Payment ID:  ' + paymentId,
    'Amount:      ' + amountStr,
    '',
    'Shipping to:',
    [s.line1, s.line2, s.city + ', ' + s.state + ' ' + s.pin, s.country].filter(Boolean).join('\n'),
    '',
    'Expected delivery: 3-5 business days',
    '',
    'Any questions? Reply to this email or write to laarish@laarish.com.',
    '',
    '— Laarish'
  ].join('\n');

  return { subject, html, text };
}

async function sendOrderConfirmationEmail(orderId) {
  // Re-read order from Firestore so we have the latest state (status, paymentId).
  const ref = db.collection('orders').doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) {
    logger.warn('sendOrderConfirmationEmail: order not found', { orderId });
    return;
  }
  const order = snap.data();
  if (order.emailSentAt) {
    logger.info('sendOrderConfirmationEmail: skip, already sent', { orderId });
    return;
  }
  const to = order.customer && order.customer.email;
  if (!to) {
    logger.warn('sendOrderConfirmationEmail: no customer email', { orderId });
    return;
  }

  const { subject, html, text } = buildOrderEmail(order);
  const transporter = makeTransporter();
  try {
    const info = await transporter.sendMail({
      from: '"Laarish" <' + SMTP_USER.value() + '>',
      to,
      subject,
      html,
      text,
      replyTo: 'laarish@laarish.com'
    });
    await ref.set({
      emailSentAt: admin.firestore.FieldValue.serverTimestamp(),
      emailMessageId: info.messageId || ''
    }, { merge: true });
    logger.info('order confirmation email sent', { orderId, to, messageId: info.messageId });
  } catch (err) {
    // Don't fail the webhook / verify on email errors — log + flag for retry.
    logger.error('sendOrderConfirmationEmail failed', { orderId, err: err && err.message });
    await ref.set({
      emailLastError: (err && err.message) || 'unknown',
      emailLastErrorAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }
}

// ============================================================================
// callable createOrder — Browser only, requires Firebase Auth
// ============================================================================
exports.createOrder = onCall(
  { secrets: [RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET], enforceAppCheck: false },
  async (request) => {
    // Auth gate — request.auth is populated automatically by the callable
    // runtime once the Firebase Auth ID token is verified. We additionally
    // require the user to have signed in via Google (not anonymous), so the
    // customer's email is verified before any order is created.
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign-in required before checkout.');
    }
    const tok = request.auth.token || {};
    const provider = (tok.firebase && tok.firebase.sign_in_provider) || '';
    if (provider !== 'google.com') {
      logger.warn('createOrder: non-Google sign-in blocked', { provider });
      throw new HttpsError('permission-denied', 'Please sign in with Google to continue.');
    }
    const uid = request.auth.uid;
    // Trust the email from the verified Google token, not the form input.
    // Razorpay-side notification emails will then go to a real Google address.
    const verifiedEmail = (tok.email || '').toLowerCase();
    const body = request.data || {};

    if (body.honeypot) throw new HttpsError('invalid-argument', 'rejected');

    const productId = sanitiseStr(body.productId, 64);
    const product = PRODUCTS[productId];
    if (!product) throw new HttpsError('invalid-argument', 'unknown product');

    const customer = {
      name:  sanitiseStr(body.customer && body.customer.name, 120),
      // Always override the form email with the Google-verified one.
      email: verifiedEmail || sanitiseStr(body.customer && body.customer.email, 200).toLowerCase(),
      phone: sanitiseStr(body.customer && body.customer.phone, 32)
    };
    const cErr = validateCustomer(customer);
    if (cErr) throw new HttpsError('invalid-argument', cErr);

    const shipping = {
      line1:   sanitiseStr(body.shipping && body.shipping.line1, 200),
      line2:   sanitiseStr(body.shipping && body.shipping.line2, 200),
      city:    sanitiseStr(body.shipping && body.shipping.city, 80),
      state:   sanitiseStr(body.shipping && body.shipping.state, 80),
      pin:     sanitiseStr(body.shipping && body.shipping.pin, 10),
      country: sanitiseStr((body.shipping && body.shipping.country) || 'India', 80)
    };
    const sErr = validateShipping(shipping);
    if (sErr) throw new HttpsError('invalid-argument', sErr);

    const keyId     = RAZORPAY_KEY_ID.value();
    const keySecret = RAZORPAY_KEY_SECRET.value();
    if (!keyId || !keySecret) {
      logger.error('Razorpay secrets not configured');
      throw new HttpsError('failed-precondition', 'payments not configured');
    }

    try {
      const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });

      const amountPaise = product.amount;
      const receipt = 'rcpt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      const order = await rzp.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: { productId, name: customer.name, email: customer.email, phone: customer.phone, uid }
      });

      // Persist draft order. Doc id == Razorpay order id for easy lookup.
      await db.collection('orders').doc(order.id).set({
        orderId: order.id,
        receipt,
        productId,
        productName: product.name,
        amount: amountPaise,
        currency: 'INR',
        status: 'created',
        customer,
        shipping,
        uid,                                // who signed in to create this order
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return { id: order.id, amount: order.amount, currency: order.currency, keyId };
    } catch (err) {
      logger.error('createOrder failed', { err: err && err.message });
      throw new HttpsError('internal', 'could not create order');
    }
  }
);

// ============================================================================
// callable verifyPayment — Browser only, requires Firebase Auth
// ============================================================================
exports.verifyPayment = onCall(
  { secrets: [RAZORPAY_KEY_SECRET, SMTP_USER, SMTP_PASS], enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign-in required.');
    }
    const tok = request.auth.token || {};
    const provider = (tok.firebase && tok.firebase.sign_in_provider) || '';
    if (provider !== 'google.com') {
      throw new HttpsError('permission-denied', 'Please sign in with Google to continue.');
    }
    const { orderId, paymentId, signature } = request.data || {};
    if (!orderId || !paymentId || !signature) {
      throw new HttpsError('invalid-argument', 'orderId, paymentId, signature required');
    }
    const keySecret = RAZORPAY_KEY_SECRET.value();
    if (!keySecret) throw new HttpsError('failed-precondition', 'payments not configured');

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(orderId + '|' + paymentId)
      .digest('hex');

    if (expected !== signature) {
      logger.warn('verifyPayment: bad signature', { orderId, paymentId, uid: request.auth.uid });
      await db.collection('orders').doc(orderId).set({
        status: 'signature_failed',
        paymentId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      throw new HttpsError('permission-denied', 'invalid signature');
    }

    await db.collection('orders').doc(orderId).set({
      status: 'paid',
      paymentId,
      paidAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    // Fire-and-forget the email. We return success to the browser IMMEDIATELY
    // (so the confirmation screen renders fast) — the email continues in the
    // background. The webhook is the safety net if this in-flight attempt is
    // dropped before completion; emailSentAt makes both paths idempotent.
    sendOrderConfirmationEmail(orderId).catch((err) => {
      logger.error('inline email send failed (webhook will retry)', { orderId, err: err && err.message });
    });

    return { ok: true, orderId, paymentId };
  }
);

// ============================================================================
// onRequest razorpayWebhook — server-to-server, HMAC-authenticated
// ----------------------------------------------------------------------------
// Cannot use Firebase Auth: Razorpay's servers don't have Firebase tokens.
// Security model = HMAC SHA256 of the raw body against RAZORPAY_WEBHOOK_SECRET.
// This is the industry-standard webhook auth pattern.
// MUST be reachable publicly (Razorpay calls it from the internet).
// ============================================================================
exports.razorpayWebhook = onRequest(
  { secrets: [RAZORPAY_WEBHOOK_SECRET, SMTP_USER, SMTP_PASS], cors: false, invoker: 'public' },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

    try {
      const webhookSecret = RAZORPAY_WEBHOOK_SECRET.value();
      if (!webhookSecret || webhookSecret.startsWith('placeholder')) {
        logger.warn('Webhook secret not configured');
        return res.status(500).json({ error: 'webhook not configured' });
      }

      const sig = req.headers['x-razorpay-signature'];
      const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
      const expected = crypto.createHmac('sha256', webhookSecret).update(raw).digest('hex');
      if (sig !== expected) {
        logger.warn('webhook: bad signature — rejecting');
        return res.status(401).json({ error: 'invalid signature' });
      }

      const event   = req.body && req.body.event;
      const payload = (req.body && req.body.payload) || {};
      const payment = payload.payment && payload.payment.entity;
      const order   = payload.order   && payload.order.entity;

      if (event === 'payment.captured' && payment) {
        await db.collection('orders').doc(payment.order_id).set({
          status: 'paid',
          paymentId: payment.id,
          paidAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          webhookEvents: admin.firestore.FieldValue.arrayUnion(event + ':' + payment.id)
        }, { merge: true });
        // Safety-net order confirmation email — idempotent via emailSentAt.
        await sendOrderConfirmationEmail(payment.order_id);
      } else if (event === 'order.paid' && order) {
        await db.collection('orders').doc(order.id).set({
          status: 'paid',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          webhookEvents: admin.firestore.FieldValue.arrayUnion(event + ':' + order.id)
        }, { merge: true });
        await sendOrderConfirmationEmail(order.id);
      } else if (event === 'payment.failed' && payment) {
        await db.collection('orders').doc(payment.order_id).set({
          status: 'failed',
          paymentId: payment.id,
          failureReason: (payment.error_description || payment.error_reason || 'unknown'),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          webhookEvents: admin.firestore.FieldValue.arrayUnion(event + ':' + payment.id)
        }, { merge: true });
      } else {
        logger.info('webhook: ignored event', { event });
      }

      return res.status(200).json({ ok: true });
    } catch (err) {
      logger.error('razorpayWebhook failed', { err: err && err.message });
      return res.status(500).json({ error: 'webhook handler error' });
    }
  }
);
