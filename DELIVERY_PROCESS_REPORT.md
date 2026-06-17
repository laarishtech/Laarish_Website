# Laarish — Delivery Process Plan

**Purpose:** Define how a paid order moves from Firestore → packed → shipped → delivered → closed.
**Scope:** First 6 months of operations (low–medium volume: 0–500 orders/month). Beyond that, this plan upgrades to 3PL warehousing.
**Prepared by:** Sulaimaan
**Date:** 2026-06-04

---

## 1. The end-to-end flow

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  PAID   │ →   │  PACK   │ →   │ SHIPPED │ →   │ TRANSIT │ →   │DELIVER  │ →   │ CLOSED  │
└─────────┘     └─────────┘     └─────────┘     └─────────┘     └─────────┘     └─────────┘
auto             you             you             courier         courier         auto (T+7)
0–30 sec        ≤24 working h   same day        3–5 days        instant         7 days later
```

Each stage corresponds to a `status` value on the Firestore order document, and triggers a specific email to the customer.

---

## 2. Recommended courier partner: Shiprocket

**Choice:** Shiprocket (https://shiprocket.in)
**Why this over alternatives:**
- Single dashboard talks to 25+ couriers in India (Delhivery, DTDC, Bluedart, India Post, Ekart, Xpressbees, etc.)
- Picks the cheapest courier per shipment automatically based on weight + pin code
- No subscription fee on the basic plan; pay only per shipment
- Cash-on-Delivery (COD) supported
- Has a webhook API → easy to integrate later for auto status updates
- One-click label printing + courier pickup scheduling
- ₹40–80 per shipment within state, ₹80–150 inter-state for small kit (<500 g)

**Alternatives considered + reasons not chosen for Day-1:**

| Option | Why not Day-1 |
|--------|---------------|
| Direct contract with Delhivery / DTDC | Better rates only at 500+ orders/month; requires minimum commitment |
| Bluedart | Premium pricing; overkill for ₹875 kit |
| Dunzo/Porter | Bengaluru-only; useful for local same-day but not a national solution |
| Eshopbox / Easyship (3PL warehousing) | Setup cost ₹1.5–2.5 lakh; only worthwhile at 1000+ orders/month |
| India Post Speed Post directly | No dashboard, no API, slow returns handling |

---

## 3. One-time setup tasks (before first shipment)

### Shiprocket account setup (~30 min)
1. Sign up at https://shiprocket.in/sign-up
2. **Business details:**
   - Legal name: Laarish Experiential Toys LLP
   - LLPIN: ACP-1205
   - GSTIN: 29AAMFL4078K1ZM
3. **Upload KYC docs** (one-time):
   - LLP PAN
   - LLP Incorporation Certificate
   - GST Certificate
   - Bank cancelled cheque (for COD settlements)
   - Authorized signatory PAN + Aadhaar
4. **Add pickup address:**
   - Same as the Gold Towers address shown on the website
   - Add phone + contact name
5. **Link bank account** for COD remittances (if offering COD)
6. **Set default package dimensions** (will be auto-suggested per shipment)

### Warehouse / packing setup (~2 hours)
1. **Decide pickup time slot** — e.g., daily 4–5 PM
2. **Pre-pack 10–20 Agriculturist kits**:
   - Inner: soil, peat pots, seeds (herbs/tomato/flowers), fertiliser pellets, coco peat, activity guidebook, QR sticker
   - Outer: corrugated box ~25×20×8 cm, cushioning, Laarish branded tape if available
   - Weight: ~400–500 g per kit
3. **Print 50 return-address stickers** with Laarish + Gold Towers address
4. **Create a daily packing area** — table, packing tape, scissors, marker

### Policy decisions (Maaz to confirm)
- [ ] **Free shipping above ₹999?** (Audit shows this is currently the promise on shop hero trust signal)
- [ ] **Offer COD?** If yes, add ₹40–50 to product price or absorb
- [ ] **Same-day Bengaluru delivery option** for ₹100 extra? (use Dunzo)
- [ ] **Replace damaged-in-transit kits free?** (recommend yes)
- [ ] **Refund vs. replacement** — which is default for returns?
- [ ] **International shipping** — say no for now; restrict to India

---

## 4. Daily operational flow (what someone actually does)

### Morning (~10 min)
1. Open inbox: `laarishtechteam@gmail.com` — scan for overnight orders + customer queries
2. Open Firestore orders dashboard:
   `https://console.firebase.google.com/project/alert-vim-497921-h2/firestore/data/orders`
3. Filter: `status == "paid"` — these are the orders to ship today

### Per-order (~10 min each)
1. Note the product name + shipping address from the Firestore doc
2. Pick the kit from the pre-packed shelf
3. Match to the address; tape it shut
4. Log into Shiprocket → **Orders → New Order** (or use bulk import CSV at higher volume)
5. Paste shipping address; weight = ~500 g; dimensions = 25×20×8 cm; price = ₹875
6. Shiprocket suggests 2–3 couriers + rates; pick the cheapest
7. **Generate AWB** (one click) — Shiprocket assigns the courier
8. Print label (PDF) → stick on box
9. **Update Firestore order:**
   - `status` = `shipped`
   - Add field: `awb` = the Shiprocket AWB number
   - Add field: `courier` = the courier Shiprocket chose
   - Add field: `shippedAt` = today's date
10. (Optional once we build it) Click "Send shipped email" button in admin

### Afternoon (~5 min)
1. Schedule pickup in Shiprocket → courier arrives, takes the boxes
2. Update Razorpay → confirm settlement schedule for the week

### Evening (~5 min)
1. Brief check: any customer queries in inbox; reply within 24h

**Total daily time at 5 orders/day: ~1 hour**

---

## 5. Customer-facing communications

Every paid customer gets these emails over the lifecycle:

| # | Email | When sent | Sender | Built? |
|---|-------|-----------|--------|--------|
| 1 | Razorpay payment receipt | ≤30 sec after payment captures | `no-reply@razorpay.com` | ✅ Razorpay automatic |
| 2 | Laarish order confirmation | ≤30 sec after payment captures | `Laarish <laarishtechteam@gmail.com>` | ✅ Cloud Function |
| 3 | **Shipped notification** with tracking link | When status flips to `shipped` | `Laarish <laarishtechteam@gmail.com>` | ❌ To build (~30 min) |
| 4 | **Delivered + activation** with QR + app info | When status flips to `delivered` | `Laarish <laarishtechteam@gmail.com>` | ❌ To build (~30 min) |
| (5) | Support replies (if any) | As needed | `info@laarish.com` (Maaz manually) | Manual |

**Required next engineering build:** Shipped + Delivered email templates + the trigger that fires when Firestore status changes.

---

## 6. Roles + responsibilities

### Day-1 (single operator)
One person can wear all hats up to ~30 orders/week:

| Role | Daily time | Tools |
|------|-----------|-------|
| Watch inbox + Firestore for new orders | 10 min | Gmail, Firebase Console |
| Pack kits | 5–10 min per order | Warehouse table, materials |
| Generate shipping labels in Shiprocket | 3–5 min per order | Shiprocket dashboard |
| Update Firestore status | 1 min per order | Firebase Console |
| Hand boxes to courier | 5 min daily | Shiprocket pickup scheduling |
| Customer support replies | 15 min daily | Inbox |
| Weekly bank reconciliation | 30 min/week | Razorpay dashboard |

### When to split roles
- **>30 orders/week** → Hire/assign a dedicated Picker-Packer; Sulaimaan stays on tech, Maaz stays on customer + ops
- **>100 orders/week** → Add Customer Support person; Picker-Packer becomes full-time
- **>500 orders/week** → Move to 3PL warehouse + courier-direct contracts

---

## 7. Costs (per order, at Day-1 volume)

| Line item | Cost | Notes |
|-----------|------|-------|
| Product cost of kit (materials + guidebook) | ~₹250 | Estimate; confirm with Maaz |
| Packaging (box + cushion + tape + label) | ~₹15 | At small-batch pricing |
| Shipping (Shiprocket, average) | ~₹80 | Within India, ≤500 g |
| Razorpay fee (~2% + 18% GST on fee) | ~₹21 | On a ₹875 order |
| **Total cost per order** | **~₹366** | |
| **Selling price** | **₹875** | |
| **Gross margin per order** | **~₹509 (58%)** | Before overheads (labour, marketing) |

These are estimates. Actual numbers will be sharper after the first 10 orders.

---

## 8. Returns and refunds

### Return window
**7 days from delivery** (already in `/refund` page).

### Eligible returns
- Damaged or defective on arrival (Laarish pays return shipping + sends replacement)
- Wrong item shipped (Laarish pays return shipping)

### Non-returnable
- Used / opened kits where activity has started (soil mixed, seeds planted, etc.)
- Used companion app activation (one-time QR scan tied to customer)

### Return process
1. Customer emails `info@laarish.com` with order ID + photos of issue (within 7 days)
2. Maaz approves within 48h
3. If approved: Laarish schedules reverse pickup via Shiprocket (₹50–100)
4. On receipt of returned kit: Razorpay dashboard → Find payment → Refund (full or partial)
5. Razorpay processes refund in 5–7 days back to original payment method
6. Mark Firestore order `status = refunded` + add `refundedAt`

### Refund-rate target
- **<5% of orders** — acceptable
- **5–10%** — investigate (product issue? mis-described?)
- **>10%** — block ad spend until root cause fixed

---

## 9. Tracking and visibility

### What customers can see
- Tracking link in the "Order shipped" email → Shiprocket's public tracking page
- Updates: dispatched, in-transit, out for delivery, delivered

### What we (Laarish) can see internally
- Shiprocket dashboard: all shipments + statuses + costs
- Razorpay dashboard: all payments + settlements
- Firestore: every order doc with full timeline + customer details

### Future automation (when we hit 50+ orders/month)
- Wire **Shiprocket webhook** → Cloud Function → auto-updates Firestore order status on every courier scan
- Removes need to manually update `status = delivered` for each order

---

## 10. Setup checklist (do before first shipment)

```
☐  Shiprocket account created
☐  Shiprocket KYC docs uploaded + verified (takes 1–2 business days)
☐  Pickup address registered with Shiprocket
☐  Bank linked for COD settlements (if offering COD)
☐  10 Agriculturist kits pre-packed
☐  Packing area set up with box + tape + label printer
☐  Decided: free shipping above ₹X? COD yes/no?
☐  Sulaimaan: build "order shipped" + "order delivered" emails (~1 hour)
☐  Sulaimaan: build alert email so we know about new orders immediately (~15 min)
☐  First self-test: place a real ₹1 order, go through full flow end-to-end (pay → pack → ship to self → deliver)
☐  Revert Agriculturist price from ₹1 back to ₹875
☐  Soft launch: share link with 5 friends; ship 5 real orders
☐  After 5 successful orders → open to wider audience / start ad campaigns
```

---

## 11. Cost summary table

| Phase | Volume | Setup cost | Per-order cost | Monthly recurring |
|-------|--------|-----------|----------------|-------------------|
| **Day 0 (today)** | 0 orders | ₹0 (Firebase free + Shiprocket free) | N/A | ₹0 |
| **Soft launch** | 1–10/week | ₹500 (packaging materials) | ₹110 shipping + fees | ~₹500 (materials buffer) |
| **Public launch** | 10–50/week | ₹2,000 (more boxes, label printer if needed) | ₹100 per order | ~₹4,000 |
| **Scale (3 months)** | 50–200/week | Negotiate direct courier contracts (~15% savings) | ₹85 per order | ~₹15,000 |
| **Scale (6 months)** | 200–500/week | Hire packer (~₹15,000/month) | ₹75 per order | ~₹50,000 |
| **Hyperscale (12+ months)** | 500+/week | 3PL warehousing (₹1.5–2.5 lakh setup) | ₹60–70 per order | ~₹1–2 lakh |

---

## 12. Decision summary — pick these now

| Decision | Recommendation | Decided by |
|----------|----------------|------------|
| Courier partner | **Shiprocket** | Maaz |
| Offer COD? | Yes (covers customers without cards/UPI) | Maaz |
| Free shipping threshold | ₹999 (already on shop) | Maaz |
| Return window | 7 days from delivery | Already published |
| Same-day Bengaluru delivery option | No (Day-1); revisit at 50+ orders | Maaz |
| Refund vs. replacement | Default: replacement; refund on request | Maaz |
| Cold-chain or fragile handling | Not needed for Day-1 products | — |
| International shipping | No, India-only | Maaz |
| Engineering: which to build first | Order alert email → admin orders page → shipped/delivered emails | Sulaimaan |

---

## 13. Risks and contingencies

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Shiprocket KYC delayed | Medium | Can't ship for 2–3 days | Submit docs ASAP; fall back to direct DTDC booking |
| Courier loses package | Low (<1%) | Refund + reship | Shiprocket has insurance up to ₹1,000 free; declare value if higher |
| Wrong product shipped | Medium (operator error) | Refund + reship | Use color-coded labels on shelves |
| Customer entered wrong address | Low | Return-to-origin | Verify address in pre-ship check; charge actual return shipping |
| Bulk seasonal demand | Medium | Stockout, delayed shipping | Build 2-week safety stock before campaigns |
| Razorpay flags account / payouts paused | Low | Cash flow disruption | Keep low refund rate; respond to Razorpay queries fast |
| Damage in transit | Medium for fragile items | Refund + reship | Add bubble wrap; declare value for >₹500 shipments |

---

## 14. Sign-off

This plan can support **0–500 orders/month** with a single operator. Beyond that, the **Scale (3 months)** and **Hyperscale** rows in section 11 outline how to upgrade.

**Recommended next steps in order:**
1. Maaz: Start Shiprocket signup today (KYC takes 1–2 days)
2. Sulaimaan: Build the order-alert email this week (~15 min)
3. Together: Run one end-to-end self-test with a friend in another city
4. Open to public traffic once self-test confirms everything works

---

*End of plan.*
