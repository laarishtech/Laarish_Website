/* Razorpay public configuration.
   ---------------------------------------------------------------------------
   This file is loaded BEFORE shop.js and exposes the public Razorpay Key ID
   to the checkout flow via window.LAARISH_PAYMENTS.

   • keyId   — Razorpay Key ID. Public by design (Razorpay docs confirm it is
               safe in browser code: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/).
               Pair test keys (rzp_test_...) ship to staging; live keys
               (rzp_live_...) ship to production.
   • apiBase — base path for our Cloud Functions; '/api' is rewritten to
               Cloud Functions by firebase.json hosting rewrites.

   NEVER put the Razorpay Key SECRET in this file. It lives only in
   functions/.secret.local (local) or Firebase Secret Manager (production).
*/
window.LAARISH_PAYMENTS = {
  keyId:       'rzp_live_SxAYnYIcm4jofI',
  apiBase:     '/api',
  companyName: 'Laarish',
  companyLogo: '/assets/img/logo-laarish.png',
  themeColor:  '#1A1433'
};
