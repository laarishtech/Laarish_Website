# Razorpay setup — what you need to do

The code is ready. This document lists the **exact** steps and values you need to provide. Everything below is a one-time setup; once done, every Buy Now click runs through it.

---

## 1. Things you give me / paste into the console

Hand me these three strings (or paste them yourself via the commands in §3):

| Name | Where you get it | What it looks like | Test or Live? |
|------|------------------|--------------------|---------------|
| **Razorpay Key ID** | Razorpay Dashboard → **Account & Settings → API Keys → Generate** | `rzp_test_xxxxxxxxxxxx` (test) or `rzp_live_xxxxxxxxxxxx` (live) | Both |
| **Razorpay Key Secret** | Same screen — shown **once** at generation time | Long random string | Both — never put in browser code |
| **Razorpay Webhook Secret** | Razorpay Dashboard → **Account & Settings → Webhooks → Add New Webhook** → choose your own secret | Whatever string you set | After webhook URL is wired (§5) |

> **You can do §1–§3 in test mode without completing KYC.** Live keys require KYC approval (1–3 days). Use test keys to validate the whole flow first.

---

## 2. Enable Firebase Blaze (pay-as-you-go) plan

Cloud Functions and Razorpay (which is an outbound HTTPS call) require the **Blaze plan**. Free tier covers ~125K invocations/month — you won't pay anything until real volume.

1. Open https://console.firebase.google.com/project/laarishwebsite/usage/details
2. Click **Modify plan** → **Blaze (Pay as you go)**
3. Add a billing account / card
4. Set a **budget alert** at e.g. ₹500/month so you never get surprised

---

## 3. Set Razorpay secrets in Firebase

From the repo root, run these one at a time. Each one prompts for the value:

```bash
firebase functions:secrets:set RAZORPAY_KEY_ID
firebase functions:secrets:set RAZORPAY_KEY_SECRET
firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET   # later, after §5
```

Secrets are stored in **Google Secret Manager**, never in source code, never in the browser.

---

## 4. Install function dependencies + deploy

```bash
cd functions
npm install
cd ..
firebase deploy --only functions,firestore
firebase deploy --only hosting
```

The hosting rewrite makes `/api/createOrder`, `/api/verifyPayment` and `/api/razorpayWebhook` resolve to the corresponding Cloud Function — so the browser uses the same origin (no CORS surprises).

---

## 5. Configure the Razorpay webhook

Razorpay needs to call us back when a payment status changes. This is the **source of truth** if the customer closes their browser before the verification step.

1. Razorpay Dashboard → **Account & Settings → Webhooks → Add New Webhook**
2. **Webhook URL**:
   - `https://laarishwebsite.web.app/api/razorpayWebhook`
   - (or `https://laarish.com/api/razorpayWebhook` once the custom domain is wired)
3. **Secret**: paste any strong string. **Use the same string** you saved as `RAZORPAY_WEBHOOK_SECRET` in §3.
4. **Active Events**: enable
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
5. Save.

---

## 6. Tell the frontend the public Key ID

The browser only needs the **Key ID** (it's public, safe to expose). Easiest way: drop a snippet just before `</body>` on the shop page, or — cleaner — into `firebase-init.js`:

```html
<script>
  window.LAARISH_PAYMENTS = {
    keyId:       'rzp_test_xxxxxxxxxxxx',   // your Key ID
    apiBase:     '/api',                    // leave as is
    companyName: 'Laarish',
    companyLogo: '/assets/img/logo-laarish.png',
    themeColor:  '#1A1433'                  // brand navy
  };
</script>
```

I can wire this for you once you share the Key ID — just paste the string in chat.

---

## 7. Smoke test (test mode)

1. Hit https://laarishwebsite.web.app/shop
2. Click any **Buy Now**
3. Fill the form → **Continue to Payment**
4. Razorpay test modal opens. Use a **test card**:
   - Card: `4111 1111 1111 1111`
   - Expiry: any future date · CVV: any 3 digits · OTP: `1234`
   - Or UPI test: `success@razorpay`
5. You should see the **green "Order confirmed"** screen with order + payment IDs
6. Check Firebase console → Firestore → `orders` collection — the order document should be `status: paid`
7. Check Razorpay Dashboard → **Transactions** — payment should appear

---

## 8. Switch to live mode

Once KYC is approved and you've tested in test mode:

1. Razorpay Dashboard → **Switch to Live mode** (top-right)
2. Generate live keys (`rzp_live_…`)
3. Re-run §3 with live values
4. Re-run §5 webhook config (webhook URL is shared between modes; secret too)
5. Update the browser snippet (§6) with the live Key ID
6. `firebase deploy --only functions,hosting`
7. Run a real ₹1 transaction yourself to confirm settlement reaches your bank

---

## File map of what was added

| File | Purpose |
|------|---------|
| [public_html/shop.html](public_html/shop.html) | Razorpay script tag + checkout modal (form / success / failure views) |
| [public_html/assets/css/shop.css](public_html/assets/css/shop.css) | Checkout modal styles using brand tokens |
| [public_html/assets/js/shop.js](public_html/assets/js/shop.js) | Buy-Now → form → createOrder → Razorpay → verifyPayment → success |
| [functions/index.js](functions/index.js) | `createOrder`, `verifyPayment`, `razorpayWebhook` — Node 20, region `asia-south1` |
| [functions/package.json](functions/package.json) | Dependencies: `firebase-admin`, `firebase-functions`, `razorpay` |
| [firebase.json](firebase.json) | Hosting rewrites `/api/*` → functions; declared functions + firestore |
| [firestore.rules](firestore.rules) | Default-deny; only Admin SDK (Functions) can read/write |
| [firestore.indexes.json](firestore.indexes.json) | (empty for now — add when you build admin queries) |

---

## What still needs work (out of scope of this setup)

- **Order admin view** (Firestore console works for now; we can build a `/admin/orders` page later)
- **Email confirmation** to the customer after successful payment (currently the only confirmation is the in-modal screen). Easy add via SendGrid / Razorpay's own invoice email — let me know.
- **Refund flow** (Razorpay Dashboard supports manual refunds; building it into a /admin page is ~0.5 day)
- **Multiple kits in one cart** — current flow is single-item. Easy to extend; just let me know when needed.
- **Coupon / discount codes** — not built yet

---

## Quick reference — local development

```bash
# Start local emulator with everything (functions + firestore + hosting)
firebase emulators:start

# Or just hosting (the Python cleanUrls server I left running also works):
firebase serve --only hosting

# Tail function logs after deploy
firebase functions:log
```
