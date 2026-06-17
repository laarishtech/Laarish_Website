# Razorpay backend on AWS — step-by-step

Architecture: **one AWS Lambda** + a **Lambda Function URL** (public HTTPS, no API
Gateway). Zero npm dependencies — paste [lambda/index.mjs](lambda/index.mjs) directly
into the console.

```
Browser (shop page)
   └─▶ https://<id>.lambda-url.ap-south-1.on.aws/createOrder ─┐
   └─▶ .../verifyPayment                                       ├─▶ one Lambda ─▶ Razorpay API
Razorpay webhook ─▶ .../razorpayWebhook ───────────────────────┘
```

The site (`public_html`) can stay on Firebase Hosting; only the API moves to AWS.
The frontend just points `apiBase` at the Function URL.

---

## Step 1 — Create an AWS account
1. https://aws.amazon.com → **Create an AWS Account** (needs a card; Lambda free tier = 1M requests/month forever).
2. Sign in to the **AWS Management Console**.
3. Top-right region selector → choose **Asia Pacific (Mumbai) ap-south-1** (lowest latency for Indian customers). Keep this region for everything.

## Step 2 — Create the Lambda function
1. Console → search **Lambda** → open it → **Create function**.
2. Choose **Author from scratch**.
3. Function name: `laarish-razorpay`
4. Runtime: **Node.js 20.x**
5. Architecture: **arm64** (cheaper) or x86 — either is fine.
6. Click **Create function**.

## Step 3 — Paste the code
1. On the function page → **Code** tab → open `index.mjs` in the editor.
2. Delete the placeholder code, paste the entire contents of [lambda/index.mjs](lambda/index.mjs).
3. Click **Deploy** (Ctrl/Cmd+S).
4. Confirm the **Handler** is `index.handler` (Runtime settings → Edit if not).

## Step 4 — Set environment variables (the secrets)
1. **Configuration** tab → **Environment variables** → **Edit** → add three:

| Key | Value |
|-----|-------|
| `RAZORPAY_KEY_ID` | `rzp_test_So2wp6WecUip8S` |
| `RAZORPAY_KEY_SECRET` | `xOCopTuJWkJJlAgk8wS19LRQ` |
| `RAZORPAY_WEBHOOK_SECRET` | *(leave blank for now; fill in Step 7)* |

2. **Save**.

> Lambda encrypts env vars at rest. For higher security later you can move these to
> AWS Secrets Manager, but env vars are fine to launch.

## Step 5 — Increase timeout (Razorpay call needs a moment)
**Configuration** → **General configuration** → **Edit** → Timeout = **10 sec** → Save.
(Default 3 sec can be too tight for the outbound Razorpay call on a cold start.)

## Step 6 — Enable the Function URL (public HTTPS endpoint)
1. **Configuration** → **Function URL** → **Create function URL**.
2. Auth type: **NONE** (this is a public payment endpoint; security is handled by
   Razorpay signature verification inside the code, not by AWS auth).
3. Expand **Configure cross-origin resource sharing (CORS)** and set:
   - **Allow origin**: `https://laarishwebsite.web.app`
     (add `https://laarish.com` too, once your custom domain is live — click "Add origin")
   - **Allow methods**: `POST` and `OPTIONS`
   - **Allow headers**: `content-type`
   - Max age: `3600`
4. **Save**. Copy the **Function URL** — looks like:
   ```
   https://abcd1234efgh5678.lambda-url.ap-south-1.on.aws/
   ```

## Step 7 — (Optional now) Webhook
Do this only after Step 6 gives you the URL.
1. Razorpay Dashboard → **Account & Settings → Webhooks → Add New Webhook**.
2. **Webhook URL**: `<your function url>razorpayWebhook`
   e.g. `https://abcd1234efgh5678.lambda-url.ap-south-1.on.aws/razorpayWebhook`
3. **Secret**: invent a strong string, e.g. `whsec_laarish_7K2p9xQ4mB8nR3vL`.
4. **Active events**: `payment.captured`, `payment.failed`, `order.paid`.
5. Save.
6. Back in Lambda → Environment variables → set `RAZORPAY_WEBHOOK_SECRET` to that same
   string → Save.
7. Razorpay → your webhook → **Send test webhook** → should return **200**.

## Step 8 — Point the website at the Function URL
Edit `public_html/assets/js/payments-config.js`:
```js
window.LAARISH_PAYMENTS = {
  keyId:   'rzp_test_So2wp6WecUip8S',
  apiBase: 'https://abcd1234efgh5678.lambda-url.ap-south-1.on.aws',  // ← no trailing slash
  companyName: 'Laarish',
  companyLogo: '/assets/img/logo-laarish.png',
  themeColor:  '#1A1433'
};
```
The frontend calls `apiBase + '/createOrder'` etc., which matches the Lambda routes.
Then redeploy the site to Firebase Hosting (`firebase deploy --only hosting`) — or wherever you host the static files.

## Step 9 — Test end-to-end
1. Open your live shop page (or localhost pointed at the Function URL).
2. Buy Now → fill form → pay with test card `4111 1111 1111 1111`, OTP `1234`.
3. Green "Order confirmed" screen.
4. Razorpay Dashboard (Test mode) → **Orders/Payments** → see it.
5. Lambda → **Monitor → View CloudWatch logs** → see the request logs.

## Step 10 — Go live (after Razorpay KYC approval)
1. Generate **live** keys in the Razorpay dashboard.
2. Lambda env vars → replace `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` with `rzp_live_…`.
3. `payments-config.js` → set `keyId` to the live key → redeploy site.
4. Real ₹1 test → confirm settlement reaches your bank.

---

## Optional: store orders in DynamoDB
The Lambda currently captures shipping in the Razorpay order **notes** (visible in the
dashboard) and persists nothing else. To keep a queryable order database:
1. Console → **DynamoDB** → Create table `laarish-orders`, partition key `orderId` (String).
2. Lambda → **Configuration → Permissions** → click the execution role → attach a policy
   allowing `dynamodb:PutItem` / `UpdateItem` on that table.
3. Tell me and I'll add the DynamoDB writes to `index.mjs` (the `// TODO` markers show where).

---

## Cost
- Lambda: 1M requests + 400k GB-sec **free every month, forever**. A small shop pays ₹0.
- Function URL: free.
- DynamoDB (if added): 25 GB + 25 WCU/RCU free tier.
- You only pay if you blow past the free tier — unlikely at launch volume.

## Where to look when debugging
- Lambda → **Monitor → View CloudWatch logs** → every `console.log`/error shows here.
- Razorpay Dashboard → **Payments / Orders / Webhooks → Recent deliveries**.
- Browser DevTools → Console + Network tab (check the `/createOrder` request/response).
