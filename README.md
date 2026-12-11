# ✓ AsliReview: verified reviews and experience intelligence for small online sellers

**GIKI AWSome Build Hackathon 1.0 · Theme: Karobar, Redefined**
Tracks: **Customers · Growth · Orders & Operations**

AsliReview helps small Instagram and WhatsApp sellers in Pakistan connect every review to a real order, find out what keeps going wrong, fix it before the next parcel ships, and show buyers honest evidence of trust.

> Every shop, buyer, phone number, order and review in this project is **made-up demo data** and is labelled as such in the app. WhatsApp is **simulated**: no message is sent to a real number.

---

## The problem

A Pakistani online boutique runs on Instagram DMs, WhatsApp chats and a spreadsheet. One owner takes orders, packs, chases the courier and answers complaints at midnight.

- **Buyers can't tell real reviews from fake ones.** Screenshots and star ratings float around with no link to an actual purchase, so honest sellers look the same as scammers.
- **Owners collect reviews selectively.** Happy messages get screenshotted; unhappy ones stay in the chat.
- **Recurring problems hide across conversations.** "Size tight hai" arrives from six different buyers over three weeks, and nobody connects them to the same kurta in the same size.
- **Complaints end at "sorry".** Nobody checks whether the buyer's problem was actually fixed.
- **COD returns cost money.** A size-M kurta that "runs small" keeps getting sent to size-M buyers, keeps coming back, and the seller pays shipping both ways.

## What AsliReview does

One connected loop: **order evidence → honest review → AI pattern → owner-approved fix → better information for the next buyer.**

| # | Feature | What happens |
|---|---|---|
| 1 | **AsliProof: order evidence chain** | Each order keeps a timeline with sources: the exact listing version the buyer saw, a packing photo, courier or buyer delivery confirmation, the review and the complaint case. Listing edits create new versions; old orders keep their snapshot. |
| 2 | **Order-linked reviews with honest labels** | After delivery, the buyer gets a one-time review link. Labels are **computed from records**, never typed: *Order-linked*, *Buyer-confirmed* (phone last-4 check), *Delivery-confirmed* (courier/buyer source only), *Evidence-backed*. Every label says what it proves **and what it does not**. Reviews with an unknown order ID are shown as *Not order-linked* and excluded from the rating. |
| 3 | **Roman Urdu / Urdu / English understanding** | Claude on Amazon Bedrock reads *"Quality achi hai lekin size bohat tight hai"* as + fabric, − fit (tight). Offline, a rules engine splits clauses on *lekin / magar / but* and does the same. |
| 4 | **ExpectationGap** | Compares what each listing promises ("Relaxed fit, true to size") with what verified buyers report, by product and size: *"6 of 9 verified size-M reviewers say it feels tight."* Counts come from code, with the supporting review IDs and quotes. AI suggests listing wording; the owner applies it. |
| 5 | **CODShield** | Once the owner confirms an issue, every new matching order (same product and size) is flagged and a polite Roman Urdu size-check message is drafted: *"Is size ke kuch pichlay buyers ne fitting tight report kiya tha…"*. It is sent only after the owner approves. The owner can mark each alert useful or not. |
| 6 | **ResolutionLoop** | Every 3★-or-lower review opens a case: Open → Action proposed (AI drafts action + reply) → Action taken (owner approved) → **Customer-confirmed resolved** only when the buyer clicks "Haan, hal ho gaya". No answer means *Unconfirmed*, not resolved. The original review is never changed or hidden. |
| 7 | **BatchWatch** | Groups quality complaints by production batch: *"Inspect batch B-08: 5 of 13 delivered orders have a stitching complaint (other batches: 0%)."* |
| 8 | **FairFeedback** | Tracks invitations across **all** delivered orders. Flags low coverage and selective collection (*"Seller-entered reviews average 5★ vs 3.7★ from invitations"*), and puts coverage on the public page. |
| 9 | **People like me** | Buyers pick their size and see *"10 verified size-M buyers: 7 tight · 2 true to size"*. Shown only for groups of 5+ so no individual is exposed. |
| 10 | **Public trust page** | Verified rating, how reviews were collected, % of complaints answered, buyer-confirmed resolutions, product themes, known-issue notes and every review with its labels. No phone numbers or addresses; photos and quotes only with consent. |
| 11 | **Owner brief** | Claude turns the computed signals into 3 to 5 actions for the owner. |
| 12 | **Visual check** (Bedrock) | Compares a buyer's photo with the listing photo and returns *looks consistent / possible mismatch / cannot tell*, never a verdict about fakes. |

### Responsible design
- **The owner approves every outgoing message**: invitations, CODShield checks, apology replies and follow-ups all wait in **Approvals**.
- **AI interprets, code decides facts.** Order IDs, labels, counts, rates and thresholds are deterministic code. AI reads language, drafts messages and explains.
- **No suppression.** There is no delete button for reviews. A seller can reply, resolve, or report abusive content; the review stays visible.
- **No over-claiming.** "Order-linked" is not "genuine". Patterns are "recurring signals", not defects. Visual checks say "possible mismatch".
- **Privacy.** Phone numbers stay private, public names are first name + initial + city, preference tags are optional and only shown in groups of 5+.
- **Never breaks.** If Bedrock is unavailable, the offline rules engine takes over and the badge says so.

---

## Finding your way around the app

Open the app and you land on **Start here**: one card per feature with a one-line explanation, a **▶ Guided demo** (11 steps that walk through the whole story and click-path), and **Built on AWS** (diagram + which service does what). The left menu lists the features by number:

1. Orders & proof (AsliProof) · 2. Verified reviews · 3. ExpectationGap · 4. CODShield · 5. BatchWatch · 6. FairFeedback · 7. Complaint cases (ResolutionLoop) · 8. Approvals · 9. Public trust page

Every feature page starts with what it does and which AWS services it runs on.

## AWS architecture

```mermaid
flowchart LR
  B[Buyer<br/>review link / follow-up link] --> CF
  O[Owner dashboard] --> CF[Amazon CloudFront]
  P[Public trust page] --> CF
  CF -->|static app| S3W[(Amazon S3<br/>web app)]
  CF -->|/api/*| APIGW[Amazon API Gateway<br/>HTTP API]
  APIGW --> L[AWS Lambda<br/>Node.js 22]
  L --> DDB[(Amazon DynamoDB<br/>orders, reviews, cases, issues)]
  L --> S3P[(Amazon S3<br/>packing, buyer and listing photos)]
  L --> BR[Amazon Bedrock<br/>Claude]
```

| AWS service | Real job in AsliReview |
|---|---|
| **Amazon Bedrock (Claude)** | Reads Roman Urdu/Urdu/English reviews into aspects and fit direction, extracts checkable claims from listings, suggests listing fixes, drafts and translates WhatsApp messages, proposes complaint resolutions, writes the owner brief, compares buyer and listing photos. |
| **AWS Lambda** | The API: order evidence chain, label computation, ExpectationGap, CODShield, ResolutionLoop, BatchWatch, FairFeedback. |
| **Amazon API Gateway (HTTP API)** | HTTPS API for the dashboard, buyer links and (later) courier and WhatsApp webhooks. |
| **Amazon DynamoDB** | Single-table store for products, orders with timelines, reviews, cases, confirmed issues, drafts and messages. |
| **Amazon S3** | Packing photos, buyer photos and listing photos (private bucket, served through the API), plus the static web app. |
| **Amazon CloudFront** | One HTTPS URL for the app, the public trust page and `/api/*`. |

Everything is pay-per-request, so a small seller pays only when orders and reviews arrive.

---

## Run it locally (no AWS needed)

Requires Node.js 20+.

```bash
npm run setup     # installs backend + frontend
npm start         # builds the web app and serves everything on http://localhost:8787
```

Open http://localhost:8787. Demo data is seeded automatically; **Reset demo** (top right) starts fresh.

- Without AWS credentials the AI runs in **offline rules mode** (badge: "AI: offline rules").
- With AWS credentials for an account where Claude is enabled in Bedrock, it switches to **Claude on Amazon Bedrock** automatically:
  ```bash
  export AWS_PROFILE=your-profile        # or AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY, or AWS_BEARER_TOKEN_BEDROCK
  export BEDROCK_REGION=us-east-1
  npm start
  ```
  Optional: `BEDROCK_MODEL_ID` (default `anthropic.claude-opus-5-5`; `anthropic.claude-haiku-5-5` is cheaper and faster), `AI_MODE=offline|bedrock`.

Dev mode: `npm run dev:api` and `npm run dev:web` (Vite on :5173 proxies `/api`).

Tests: `npm test` (17 tests: Roman Urdu/Urdu parsing, labels for valid and unknown order IDs, size complaint linked to the right variant, signal counts equal supporting reviews, BatchWatch, FairFeedback, CODShield approval gate, negative review stays visible after resolution, no phone numbers on the public page, People-like-me privacy threshold).

## Deploy to AWS

Requires [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) (`aws configure`), [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) and Node.js 20+.

1. In the AWS console, open **Amazon Bedrock → Model access** (region `us-east-1`) and make sure Anthropic Claude models are enabled.
2. Deploy:
   ```bash
   bash scripts/deploy.sh            # macOS / Linux / Git Bash
   # Windows PowerShell:
   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1
   ```
3. The script prints `AsliReview is live at: https://xxxx.cloudfront.net`. The first deploy takes 5 to 10 minutes because of CloudFront.

The stack (`infra/template.yaml`) creates the DynamoDB table, two private S3 buckets, the Lambda + HTTP API and the CloudFront distribution. The Lambda role gets the AWS-managed `AmazonBedrockMantleInferenceAccess` policy. Remove everything with `sam delete --stack-name aslireview`.

## Demo script (3 minutes)

1. **Overview:** verified rating 3.9★ from 34 order-linked reviews, 88% invitation coverage, and the owner brief: *"size M runs tight (6 of 9)"*.
2. **Orders → ZQ-1042** (Hira, size M): the AsliProof timeline shows listing v1, packing photo, courier delivery and the invitation. Click **Open buyer review link**.
3. As the buyer: 3★, *"Quality achi hai lekin size bohat tight hai"*, confirm digits **4050**, submit. The thank-you page shows the four labels earned and what the AI understood.
4. **Insights:** the size-M signal is now **7 of 10**, with quotes. Click **Suggest with AI** (Bedrock) for listing wording, **Update listing** (v2), then **Confirm issue & turn on CODShield**. BatchWatch shows batch B-08; FairFeedback flags selective collection.
5. **Orders → + New order** (K12, size M): CODShield flags it immediately. **Approvals:** edit or translate the size-check message, then **Approve & send**. It appears on the simulated buyer phone.
6. **Complaint cases:** pick an open case, **Draft response**, approve. Send the follow-up and click the buyer's link: *"Haan, hal ho gaya"* → **Customer-confirmed resolved**.
7. **Public trust page:** labels with what they don't prove, collection coverage, the size-M note, People like me, and the negative review still visible with the seller reply and resolution.

Try your own reviews in Roman Urdu, Urdu script or English. Nothing is scripted.

## Project layout

```
backend/   Node.js API (runs locally and on Lambda)
  src/ai/        Bedrock (Claude) client + offline Roman Urdu/Urdu/English rules engine
  src/domain/    labels, ExpectationGap, BatchWatch, FairFeedback, People-like-me, catalog
  src/router.js  API: orders, reviews, cases, approvals, signals, public pages
  src/seed.js    made-up demo boutique "Zarq Studio"
  test/          node:test suite
frontend/  React + Vite (owner dashboard, simulated buyer WhatsApp, review form, follow-up, trust page)
infra/     AWS SAM template
scripts/   one-command deploy
docs/      submission text and pitch script
```

## Roadmap
- Real **WhatsApp Business Cloud API** for approved template messages, and courier webhooks (TCS, Leopards, PostEx) for delivery events.
- Shopify / Daraz order import.
- Embeddable trust badge for Instagram bio links.
- Return-rate tracking per CODShield alert to measure money saved (not claimed in the demo).

## Built during the hackathon
All code was written during GIKI AWSome Build Hackathon 1.0 (11–12 Dec 2026). The storage layer, Lambda/local server wrapper and deploy template follow the pattern of our StitchFlow project, also written during this hackathon. The demo numbers are synthetic and are not evidence of real-world impact.

## Live demo (GitHub Pages)

A self-contained browser build runs the same backend router in the page, with the
offline Roman Urdu rules engine and demo data kept in your browser's localStorage
(press "Reset demo" to start over). Build it with:

```
npm --prefix frontend ci && npm --prefix frontend run build:static   # -> frontend/dist-static
```

The `docs/` folder holds this build (GitHub Pages: deploy from branch `main`, folder `/docs`). The full AWS version (Lambda, DynamoDB, S3,
CloudFront, Claude on Bedrock) deploys with `scripts/deploy.sh`.
