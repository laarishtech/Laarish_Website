# Laarish Website — Project Status Report

**As of:** 2026-06-04
**Prepared by:** Sulaimaan
**For:** Internal team review

---

## 1. Executive summary

The Laarish website is **fully live in production** at https://alert-vim-497921-h2.web.app (also mirrored to https://laarishwebsite.web.app). Real customers can:
- Browse 3 buyable kits + 2 "coming soon" kits
- Sign in with Google
- Pay via Razorpay in LIVE mode (real money)
- Receive an order confirmation email branded as Laarish
- Have their order recorded in our database

The technical buildout is complete. What remains is **business operations** — packing kits, shipping them, and answering customer queries. No engineering blockers.

---

## 2. Pages built and live

| Page | URL | Notes |
|------|-----|-------|
| Home | `/` | Hero with 5-stage journey (Toddlers → Legends), problem statement, "Two ways Laarish works" combined pillar card, how-it-works, trust signals, full footer |
| Shop | `/shop` | Featured carousel for 3 products, 5-card kit grid (3 buyable + 2 coming-soon), compare table, FAQ, social-proof section, sticky buy bar |
| App | `/app` | Mobile app preview, two modules (Vision Discovery + Laarish Learning), daily-arc diagram, 6-feature grid, "notify me at launch" CTAs |
| Our Programs | `/programs` | All 4 programs (Vision Discovery, Experiential Kits, Academics, Super Teachers) |
| About Us | `/about` | Mission, Vision, Core Belief, "What we are building" |
| Contact | `/contact` | FormSubmit-based contact form + direct contact card |
| Privacy Policy | `/privacy` | Live, compliant copy |
| Terms & Conditions | `/terms` | Live, compliant copy |
| Refund Policy | `/refund` | Live, 7-day return policy |
| 404 | (any unknown URL) | On-brand 404 page |

All pages are **mobile responsive** (vertical journey path on phones, no horizontal page scroll, opaque mobile menu).

---

## 3. Products live on the shop

| Product | Price | Status | Image |
|---------|-------|--------|-------|
| I Am An Agriculturist | ₹1 (TEST — to revert to ₹875) | Available | dream-makers.jpg |
| I Am An Architect | ₹1,499 | Available | architect.png |
| I Am A Doctor | ₹1,499 | Available | doctor.png |
| I Am An ElectroTechnician | — | Coming soon (gradient placeholder + Notify Me) | None |
| Lattice | — | New line, Join Waitlist | None |

⚠️ **Agriculturist is currently at ₹1 for testing.** Needs to be reverted to ₹875 once payment flow is fully verified live.

---

## 4. Payment integration (Razorpay)

| Component | Status |
|-----------|--------|
| Razorpay live keys (`rzp_live_SxAYnYIcm4jofI`) | ✅ Stored in Firebase Secret Manager |
| Razorpay LIVE mode active | ✅ KYC complete |
| Order creation endpoint (`createOrder`) | ✅ Deployed as Firebase callable function |
| Payment verification (`verifyPayment`) | ✅ Deployed; HMAC SHA256 signature verification |
| Webhook endpoint (`razorpayWebhook`) | ✅ Live, HMAC-protected, handles `payment.captured` / `payment.failed` / `order.paid` |
| Webhook registered in Razorpay dashboard | ✅ Active |
| Website allowlist | ✅ Both `.web.app` URLs + `laarish.com` registered |
| Real test transaction completed | ✅ At least one ₹1 captured + refunded successfully earlier |
| Settlement to LLP bank account | ⏳ Awaiting first batch (T+2 to T+5 days) |

### Authentication model
- Customers MUST sign in with **Google** before checkout
- Backend enforces `request.auth.token.firebase.sign_in_provider === 'google.com'`
- Customer email is taken from the verified Google token (form input is overridden)
- Anonymous sign-in is allowed at the Auth level but rejected by the backend

---

## 5. Order data + email

| Component | Status |
|-----------|--------|
| Firestore `orders` collection | ✅ Live; one doc per Razorpay order, keyed by order ID |
| Default-deny Firestore security rules | ✅ Only Cloud Functions (Admin SDK) can read/write |
| Customer order confirmation email | ✅ Live via Nodemailer + Gmail SMTP (`laarishtechteam@gmail.com`) |
| HTML email template (Laarish branding) | ✅ Includes order ID, payment ID, shipping address, expected delivery |
| Idempotent email send (`emailSentAt` field) | ✅ Customer receives exactly one email even if webhook fires twice |
| Razorpay's own customer receipt email | ✅ Sent separately by Razorpay |

### Order document schema (Firestore `orders/{razorpay_order_id}`)
```
{
  orderId, receipt, productId, productName,
  amount (paise), currency,
  status: "created" | "paid" | "failed" | "signature_failed",
  customer: { name, email, phone },
  shipping: { line1, line2, city, state, pin, country },
  uid (customer's Firebase UID),
  paymentId, paidAt, createdAt, updatedAt,
  webhookEvents: [],
  emailSentAt, emailMessageId
}
```

---

## 6. Audit follow-up — Maaz's "Laarish Live Audit"

34 issues were identified. State as of today:

| Bucket | Count | Notes |
|--------|-------|-------|
| ✅ Addressed | 28 | All Top-10 priority items + most of the rest |
| 🟡 Out of scope (needs external input) | 4 | Real product photography (issue #28), verify 200+ families claim (#27), step icon polish (#30), body line-length sanity (#33) |
| 🟡 Pending business decision | 2 | DLT registration for SMS, real customer testimonials |

### Top 10 priority items — all done
| # | Issue | Status |
|---|-------|--------|
| 1 | Shop price ₹1,499 → ₹875 | ✅ (currently at ₹1 for ongoing testing) |
| 2 | Placeholder testimonials removed | ✅ replaced with social-proof bar |
| 3 | Contact page animation overlap bug | ✅ resolved (no animations on page) |
| 4 | About page animation overlap bug | ✅ resolved |
| 5 | Vision Discovery "Learn More" 404 link | ✅ links to `/programs#vision` (anchor exists) |
| 6 | Footer Legal column (Privacy/Terms/Refund) | ✅ live with real pages |
| 7 | Footer address (Sri Ram Luxor → Gold Towers) | ✅ updated sitewide |
| 8 | Nav CTA ("Explore Kits") | ✅ active across all pages |
| 9 | Shop hero stats (₹875 / 5-Week / 100% Plastic-free) | ✅ |
| 10 | App page "coming soon" vs "scan to install" contradiction | ✅ resolved |

---

## 7. Infrastructure summary

| Layer | Service | Project / region |
|-------|---------|------------------|
| Static hosting (primary) | Firebase Hosting | `alert-vim-497921-h2` |
| Static hosting (mirror) | Firebase Hosting | `laarishwebsite` |
| Cloud Functions | Firebase Functions v2 (Node 20) | `alert-vim-497921-h2`, `asia-south1` (Mumbai) |
| Database | Firestore | `alert-vim-497921-h2`, `asia-south1` |
| Authentication | Firebase Auth (Google + Anonymous providers) | `alert-vim-497921-h2` |
| Analytics | Firebase Analytics | `alert-vim-497921-h2` |
| Secrets | Google Secret Manager | Auto-managed by Firebase |
| Email | Gmail SMTP via Nodemailer | `laarishtechteam@gmail.com` (app password) |
| Payments | Razorpay (LIVE) | LLP account, KYC approved |

### Cost profile (current)
- Firebase Blaze plan: ~₹0/month at current volume (free tier covers it)
- Razorpay fees: ~2% per transaction
- Gmail SMTP: free (within 500 emails/day)
- **Net monthly recurring cost: ~₹0** until volume scales

---

## 8. Repository state

```
/Users/sulaimaan/Documents/Laarish_Website/
├── public_html/                  → frontend (HTML/CSS/JS, 5 main pages + 3 legal + 404)
├── functions/                    → Cloud Functions (Node 20)
│   ├── index.js                  → createOrder, verifyPayment, razorpayWebhook, email helper
│   └── package.json              → firebase-admin, firebase-functions, razorpay, nodemailer
├── aws/                          → AWS Lambda fallback (not deployed)
├── dev-server.js                 → Local dev server with Razorpay test mode
├── firebase.json                 → Hosting + Functions + Firestore config
├── firestore.rules               → Default-deny security rules
├── firestore.indexes.json        → Empty placeholder
├── .firebaserc                   → Default project = alert-vim-497921-h2
├── .gitignore                    → Excludes node_modules, secrets, key CSVs
├── OPERATIONS_HANDBOOK.md        → Detailed operations reference
└── PROJECT_STATUS_REPORT.md      → This file
```

All files except `node_modules`, secret files, and downloaded key CSVs are committed.

---

## 9. What is NOT yet built

| Item | Reason |
|------|--------|
| Admin orders page (`/admin/orders`) with one-click status updates | Engineering — to be built |
| "Order shipped" + "Order delivered" customer emails | Engineering — to be built when shipping starts |
| Real-time alert email to Laarish team on every new order | Engineering — to be built |
| Inventory counters in Firestore | Engineering — needed once SKU rebuy frequency matters |
| Refund automation (one-click refund in admin) | Engineering — manual in Razorpay dashboard for now |
| Multi-item cart | Engineering — not required for single-product checkout |
| Coupon codes | Engineering — not built |
| SMS notifications | Blocked on DLT registration (2–7 day regulatory process) |
| Real product photography (replacing AI images) | Business — needs photographer |
| Real customer testimonials | Business — needs first 5 customers + their permission |
| Shipping integration with courier | Business decision pending courier choice |

---

## 10. Risks and open issues

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Agriculturist still at ₹1 — real customer pays only ₹1 | Medium | Revenue loss per order | Revert to ₹875 immediately after final verification test |
| Customer's browser closes mid-payment | Low (~1%) | Order stuck in `created` state | Webhook acts as safety net — already wired |
| Gmail SMTP rate limit (500/day) | Low at current volume | Confirmation emails fail | Move to SendGrid / Mailgun when daily volume > 200 orders |
| Firebase Hosting cache showing stale content | High | Customer sees old prices for 60 seconds | Hard refresh resolves; not material |
| Razorpay flags us for unusual activity | Low | Settlement hold | Maintain low refund/dispute rate; respond to Razorpay queries within 24h |

---

## 11. Conclusion

The website is **production-ready for live customers**. The technical foundation is complete: payments work, orders are recorded, customers get emails, and infrastructure is on Google's Blaze plan with comfortable free-tier headroom.

**Sign-off recommendation:** Revert Agriculturist to ₹875 → do one final test → start accepting real orders.

---

*End of report.*
