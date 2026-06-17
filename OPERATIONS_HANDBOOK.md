# Laarish — Operations & Delivery Handbook

> Single source of truth for what's live, who does what, and how to run the shop.
> Confidential. For Laarish team use only.

---

## 1. Where the project stands — TL;DR

The Laarish website is **live and selling**. A customer can:

1. Visit either production URL
2. Browse + pick a kit
3. Sign in with Google
4. Pay via Razorpay (Live mode, real money)
5. Get a confirmation email branded as Laarish

What still needs **human action** for every order: pack, ship, mark delivered. Everything before and after that is automated.

---

## 2. Live URLs and where each piece lives

### Production URLs
| URL | Purpose |
|-----|---------|
| https://alert-vim-497921-h2.web.app | Canonical production URL (Firebase project `alert-vim-497921-h2`) |
| https://laarishwebsite.web.app | Mirror — same content, same backend |
| https://laarish.com | Custom domain (when DNS is pointed) |

### Backend infrastructure (all in Firebase project `alert-vim-497921-h2`)
| Service | What it does |
|---------|-------------|
| **Cloud Functions** | `createOrder`, `verifyPayment`, `razorpayWebhook` — handle the payment flow |
| **Firestore** | `orders` collection — every order doc keyed by Razorpay order ID |
| **Firebase Auth** | Google Sign-In for customers; anonymous disabled at the backend |
| **Firebase Hosting** | Serves the static site |
| **Secret Manager** | Razorpay keys, SMTP credentials, webhook secret |

### External services
| Service | Account | Purpose |
|---------|---------|---------|
| **Razorpay** | `laarishtech@gmail.com` LIVE keys (`rzp_live_SxAYnYIcm4jofI`) | Payment gateway |
| **Gmail SMTP** | `laarishtechteam@gmail.com` (app password in Firebase Secret Manager) | Outbound order emails |
| **Google Cloud (under the hood)** | Project `alert-vim-497921-h2` | Cloud Functions runtime |

### Credentials map
| Credential | Where stored | Who can rotate |
|-----------|--------------|----------------|
| Razorpay Key ID + Secret (LIVE) | Firebase Secret Manager (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) | Owner — laarishtech@gmail.com |
| Razorpay Webhook Secret | Firebase Secret Manager (`RAZORPAY_WEBHOOK_SECRET`) + matching string in Razorpay Dashboard → Webhooks | Same |
| Gmail App Password (SMTP) | Firebase Secret Manager (`SMTP_USER`, `SMTP_PASS`) | Generated at https://myaccount.google.com/apppasswords for `laarishtechteam@gmail.com` |
| Firebase deploy token (CI) | Held by dev team for headless deploys | `firebase login:ci` to rotate |

⚠️ **Never paste any of these in chat, email, or git.** Files containing them (`rzp-key (1).csv`, `functions/.secret.local`) are gitignored.

---

## 3. Company-side process (what the Laarish team does)

### 3.1 Daily — Order fulfilment (every weekday, 1 hour window)

```
Step 1 → Check inbox: laarishtechteam@gmail.com
         (gets a copy of every order email + customer support replies)

Step 2 → Open Firestore orders dashboard:
         https://console.firebase.google.com/project/alert-vim-497921-h2/firestore/data/orders
         Filter: status == "paid"

Step 3 → For each paid order:
         a) Note the product (Agriculturist / Architect / Doctor)
         b) Note shipping address
         c) Pack the kit + activity guide + QR sticker
         d) Generate shipping label in Shiprocket (or chosen courier)
         e) Update Firestore order: status = "shipped", paste AWB
         f) Hand box to courier or schedule pickup

Step 4 → Quick scan of Razorpay dashboard for any "failed" payments
         (occasionally a customer's card fails; check if they need help)
```

### 3.2 Weekly — Reconciliation (Friday afternoon, 30 min)
1. **Razorpay → Settlements** — confirm money arrived in LLP bank for the week
2. **Razorpay → Refunds** — handle any return requests submitted that week
3. **Inventory check** — count physical stock; restock if low
4. **Customer support inbox sweep** — answer anything that came in via `info@laarish.com`

### 3.3 Monthly — Business hygiene (first weekday of the month, 1 hour)
1. **Reconcile Razorpay revenue against bank deposits** for the previous month
2. **Confirm GST filings** are up to date for online sales
3. **Review return/refund rate** — anything above 5% needs investigation
4. **Photograph any new product additions** for the shop
5. **Decide promotions / pricing** for the coming month

### 3.4 Roles (assign as you grow)
| Role | Daily time | Who can do it day-1 |
|------|------------|---------------------|
| Order Watcher | 10 min/day | Sulaimaan or Maaz |
| Picker / Packer | 5–10 min per order | Whoever is at the warehouse |
| Shipping Operator | 5 min per order | Same person as Picker |
| Customer Support | 15 min/day | Maaz (founder voice) |
| Refund Operator | 5 min/refund | Maaz (revenue decision) |
| Finance / Reconciliation | 1 hr/week | CA or Sulaimaan |

One person can wear all hats up to ~30 orders/week. Split when volume rises.

### 3.5 Service-level promises to customers (publish on shop)
| Metric | Target |
|--------|--------|
| Order packed | Within 24 working hours of payment |
| Order shipped | Same business day as packing |
| Delivery to customer | 3–5 business days (metro) / 5–7 days (rest of India) |
| Email replies | Within 24 hours on weekdays |
| Refund processing | Within 48 hours of return-request approval |

---

## 4. Software-side process (what the dev team does)

### 4.1 Routine — Weekly health check (Monday, 20 min)
```
□ Firebase Console → Functions → Logs
  Filter last 7 days for severity >= ERROR
  Investigate any unexpected error spikes

□ Razorpay Dashboard → Webhooks → Recent Deliveries
  All recent webhooks should show response 200
  Any 4xx/5xx = our webhook function has a bug

□ Firestore → orders
  Check for orders stuck in "signature_failed" — these are
  suspicious; investigate IP and customer

□ Razorpay Dashboard → Payments → Success rate
  Should stay above 92%; below = investigate (card-type issues,
  user form issues, etc.)
```

### 4.2 When deploying changes
```
Every hosting change deploys to BOTH projects in parallel:

  firebase deploy --only hosting --project alert-vim-497921-h2
  firebase deploy --only hosting --project laarishwebsite

Function changes deploy ONLY to alert-vim-497921-h2:
  firebase deploy --only functions --project alert-vim-497921-h2

Always test the change locally first via `node dev-server.js` (port 8000).

For price changes:
  Edit functions/index.js PRODUCTS map (paise) → deploy functions only.
  No frontend change needed (the price displayed in the Razorpay popup
  comes from the backend, not from the HTML labels).
```

### 4.3 When something breaks
| Symptom | First thing to check | Likely fix |
|---------|---------------------|------------|
| Site shows "404 / page not found" | Firebase Hosting deploy status | Re-run hosting deploy |
| Buy Now → no popup | Browser console for JS error | Hard refresh; check `payments-config.js` keyId |
| Razorpay popup → "website mismatch" | Razorpay → Allowed Websites | Add the URL the customer visited |
| Payment captured but Firestore order stuck `created` | Webhook delivery log in Razorpay | Verify webhook secret matches in Firebase + Razorpay |
| No order confirmation email | Cloud Functions logs filter for `email` | Gmail SMTP issue OR daily quota hit (500/day); rotate app password if needed |
| Cloud Function returns 403 | IAM permissions on the service | Check the function's invoker / service account permissions |

### 4.4 Standard rotation cadence
| Item | Rotate every |
|------|--------------|
| Firebase deploy CI token | 90 days |
| Gmail app password | 6 months OR if it leaks |
| Razorpay live keys | Only if compromised; no scheduled rotation |
| Webhook secret | Only if compromised (re-paste new value in both dashboards) |

---

## 5. Delivery partner recommendations (India-focused)

### Tier 1 — Aggregator (recommended to start)
**Shiprocket** — https://shiprocket.in
- **What it is:** A logistics aggregator. One dashboard talks to Delhivery, DTDC, Bluedart, Ekart, Xpressbees, India Post, and ~20 others.
- **Why we recommend it:** You don't have to negotiate with each courier. Shiprocket picks the cheapest courier per shipment automatically.
- **Pricing:** No subscription on the basic plan (Free / Lite). Pay per shipment — typically ₹40–80 for small box <500g within state, ₹80–150 for inter-state.
- **COD support:** Yes (+ extra fee per COD order, ~₹40)
- **Pickup:** Same-day or next-day pickup from your warehouse
- **API:** Shiprocket has webhooks + API → easy to integrate later for auto-tracking
- **Recommended for:** Volume from 1 to ~500 orders/month

**Pidge** — https://pidge.in
- Newer alternative; modern dashboard, similar coverage. Slightly more expensive but better support.
- Worth comparing against Shiprocket once you've done ~50 orders.

### Tier 2 — Direct contracts (when volume justifies)
At **>500 orders/month**, you negotiate directly with one or two couriers and get 15–25% better rates:

| Courier | Best for | Notes |
|---------|----------|-------|
| **Delhivery** | All-India, urban | Best surface coverage + good app tracking; minimum monthly commitment for the corporate rates |
| **DTDC** | Tier-2/3 cities + small packages | Lowest cost in some pin codes; weaker tracking UX |
| **Bluedart** | High-value or fragile (Architect / lab kits) | Premium pricing, premium handling, 1–2 day metro delivery |
| **Ekart Logistics** | If you ever sell on Flipkart | Vertical integration; difficult to onboard outside Flipkart ecosystem |
| **India Post (Speed Post)** | Remote pin codes Shiprocket can't reach | Slow but covers literally every Indian pin code |

### Tier 3 — Same-day (Bengaluru only, high-value orders)
| Service | Use case |
|---------|----------|
| **Dunzo for Business** | Same-day Bengaluru deliveries for friends-and-family or local schools (₹100–200 per drop) |
| **Porter** | Bulk drops to schools or events (mini truck) |

### Tier 4 — Future (3PL warehousing)
**Eshopbox**, **Easyship**, **Shipsy** — when you're shipping 1,000+ orders/month and want someone else to pick + pack + ship from a hub closer to your customers.
- **Cost:** ₹1.5–2.5 lakh setup + per-order storage fees
- **Benefit:** No in-house warehouse needed; faster delivery via multiple hub
- **Decision point:** When operations overhead exceeds 1 hour/day for shipping alone

### My recommendation for Laarish Day-1
**Start with Shiprocket (Free plan).**
1. Sign up → upload your LLP KYC documents (one-time, ~15 min)
2. Add your warehouse address (the Gold Towers address)
3. Connect bank account for COD settlements (if offering COD)
4. Print your first label after the first paid order

You can switch / add more couriers later without changing anything in the website code — courier is fully a back-office decision.

---

## 6. Pending items / what's not built yet

### Software / dev
| Item | Effort | When to build |
|------|--------|----------------|
| **Order alert email to you** on every paid order | 15 min | Now — before you start shipping |
| **Admin orders page** (`/admin/orders`) with status buttons | 1–2 hours | Within first 50 orders |
| **"Shipped" + "Delivered" customer emails** (auto-fire from status flips) | 1 hour | Within first 50 orders |
| **Shiprocket webhook → Firestore** for auto-tracking updates | 2 hours | When daily order volume > 10 |
| **Inventory counters** with low-stock alerts | 1 hour | When you have multiple SKUs and rebuying frequency matters |
| **Refund workflow** in admin page (one-click Razorpay refund) | 2 hours | When return volume > 1/week |
| **Order admin authentication** (limit to your Google account only) | 1 hour | Required before #2 ships |
| **Multi-item cart** | 1 day | Only if you bundle products |
| **Coupon codes** | 1 day | Before any paid ad campaign |

### Operations / company
| Item | Owner |
|------|-------|
| Sign up for Shiprocket account + verify KYC | Maaz / Sulaimaan |
| Build a stock of 10 pre-packed Agriculturist kits | Warehouse |
| Print 50 Laarish-branded shipping labels (return address) | Warehouse |
| Decide refund policy details (replace damaged-in-transit kits free?) | Maaz |
| Add real customer testimonials when first 5 orders complete | Marketing |
| Replace AI-generated product images with real kit photos (audit issue #28) | Photography |
| Complete DLT registration if SMS notifications wanted (2–7 days approval) | Maaz |
| Set up `info@laarish.com` auto-reply during weekends | Marketing |

### Legal / compliance
| Item | Status |
|------|--------|
| Privacy policy on site | ✅ live at `/privacy` |
| Terms & Conditions | ✅ live at `/terms` |
| Refund policy | ✅ live at `/refund` |
| GST invoice generation per order | Razorpay generates a payment receipt; for a proper GST tax invoice, use Razorpay Invoices feature OR add a simple invoice template (TODO) |
| LLP registered address on every page footer | ✅ Gold Towers everywhere |
| LLPIN displayed on the footer | ✅ ACP-1205 |

---

## 7. Quick reference — when something goes wrong

### Customer says "I paid but didn't get email"
1. Razorpay Dashboard → Payments → search their email → confirm payment status is `captured`
2. Firestore → orders → search by their email → confirm `status: paid`, check `emailSentAt`
3. If `emailSentAt` is empty: Cloud Function logs (Firebase Console → Functions → razorpayWebhook → logs) for that order ID
4. If they got the Razorpay receipt but not the Laarish one: Gmail outbox `laarishtechteam@gmail.com` (search by their email)
5. Worst case: manually resend by re-triggering webhook in Razorpay dashboard → click webhook → click the event → "Resend"

### Customer says "I want a refund"
1. Razorpay Dashboard → Payments → find their payment → click **Refund** → Full or Partial
2. Razorpay processes the refund (back to original payment method) in 5–7 days
3. Mark the Firestore order `status: refunded` manually
4. Reply to the customer with the refund reference number

### Site is down
1. Try the mirror URL — if mirror works, project-specific issue
2. Firebase Status Dashboard → https://status.firebase.google.com
3. Re-deploy hosting from a known-good commit
4. If both URLs are down + Firebase shows healthy: check DNS for `laarish.com`

### Razorpay account is suddenly in test mode / payments rejected
1. Razorpay Dashboard → Account & Settings → Account Activation — confirm Live status
2. Check email for KYC review requests
3. Check **Settlement Holds** — Razorpay may pause settlements pending document re-verification

---

## 8. Contact directory

| Person | Role | Reach via |
|--------|------|-----------|
| Sulaimaan | Dev / tech lead | (your contact) |
| Maaz Ahmed | COO / business + marketing | (your contact) |
| Razorpay support | Payment escalations | https://razorpay.com/support |
| Firebase support | Hosting / Functions issues (Blaze plan) | https://firebase.google.com/support |
| Shiprocket support (after signup) | Shipping issues | Inside Shiprocket dashboard |

---

## 9. The minimum sequence to start selling tomorrow

```
1. Maaz: sign up at https://shiprocket.in (~15 min)
2. Maaz: pack 10 Agriculturist kits in advance (~1 hour)
3. Sulaimaan: build the order-alert email so we know when an order lands (~15 min)
4. Together: do one ₹1 self-test from a Google account that's NOT laarishtech@
   → confirm full chain: pay, Firestore record, email arrives, Razorpay captured
5. Maaz: turn on a small ad / share the link with 5 friends; volume 1–10 orders
6. Sulaimaan: monitor Cloud Function logs daily for first week
7. Once stable: open up to wider audience
```

---

*Last updated: 2026-06-04*
*Maintained by: Sulaimaan*
