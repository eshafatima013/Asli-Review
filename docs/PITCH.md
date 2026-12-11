# AsliReview · 3-minute pitch script

Timings are cumulative. **[DO]** = what to click. Rehearse once with **Reset demo** first.
Before you start: open the app on **Start here** (or press **▶ Guided demo** and just follow the steps), and keep the **Public trust page** open in a second tab.

---

### 0:00 – 0:25 · The problem
> "Pakistan's online small sellers run on Instagram and WhatsApp. Ask any buyer: *how do I know this shop is real?* All they get is screenshots.
> And the seller has the opposite problem. Six buyers wrote *'size tight hai'* in six different chats over three weeks, and nobody connected them. So the same kurta keeps going to the same size, comes back as a COD return, and the seller pays shipping both ways.
> We built **AsliReview**. *Asli* means real."

### 0:25 – 0:55 · AsliProof: evidence tied to the order
**[DO]** Overview → *Live demo* → **See evidence timeline** for ZQ-1042.
> "Every order keeps its own evidence chain: the exact listing version the buyer saw, the packing photo, and the delivery event from the courier. Each event says where it came from: seller, courier or buyer.
> After delivery, the buyer gets a one-time review link. Every delivered order gets one, not only happy customers."

**[DO]** Click **Open buyer review link**.

### 0:55 – 1:30 · An honest review, with honest labels
**[DO]** As the buyer: 3 stars, type *"Quality achi hai lekin size bohat tight hai"*, digits **4050**, Submit.
> "The buyer writes in Roman Urdu, like real buyers do. They confirm the last four digits of the order phone.
> Look at the labels: Order-linked, Buyer-confirmed, Delivery-confirmed, Evidence-backed. These are computed from records, never typed in. And each label tells you what it does **not** prove. We don't claim a review is 'genuine'; we show exactly which checks were done.
> Claude on Amazon Bedrock understood it: plus fabric, minus fit, tight."

### 1:30 – 2:05 · ExpectationGap: from complaints to a product insight
**[DO]** Left menu → **3 · ExpectationGap**.
> "The listing promised *'Relaxed fit, true to size'*. Verified buyers say otherwise: **7 of 10 size-M reviewers say it's tight**, with their quotes. The count is done by code; the AI reads the language.
> **[DO]** Menu items **5 · BatchWatch** and **6 · FairFeedback**.
> BatchWatch also caught that **batch B-08** has stitching complaints on 5 of 13 orders, and zero in the other batch. FairFeedback flags that the seller's self-entered reviews average 5 stars versus 3.7 from invitations: selective collection."

**[DO]** **Suggest with AI** → **Update listing** → **Confirm issue & turn on CODShield**.

### 2:05 – 2:35 · CODShield: stop the next return
**[DO]** Menu **4 · CODShield** → **Test order, size M**.
> "A new size-M order comes in, and CODShield flags it immediately. It drafts a polite Roman Urdu message asking the buyer to confirm their measurements **before** dispatch."

**[DO]** **Approvals** → **Approve & send**. Point at the simulated buyer phone.
> "Nothing goes to a customer without the owner pressing Send. In this demo WhatsApp is simulated, and we label it."

### 2:35 – 3:00 · ResolutionLoop + public trust page
**[DO]** **Complaint cases** → **Draft response** → **Approve**. Then switch to the **Public trust page** tab.
> "Complaints become cases. They're only marked resolved when the **buyer** confirms it. Replying isn't enough.
> And this is what new buyers see: the verified rating, that 88% of delivered orders were invited to review, every label explained, the negative reviews still there with the shop's reply, and *'People like me'*: what buyers of my size said. No phone numbers, no addresses.
> AsliReview: honest sellers get proof, buyers get the truth, and the owner gets fewer returns. It runs on Lambda, DynamoDB, S3 and Bedrock, and costs almost nothing when nobody's ordering. Thank you."

---

## Likely judge questions

| Question | Answer |
|---|---|
| Does order verification prove a review is genuine? | No, and we say so on every label. It shows which transaction checks are complete. It doesn't prove the opinion is unbiased. |
| Can the seller delete bad reviews? | No. There's no delete. They can reply, resolve the case, or report abuse; the review stays visible until a moderator decides. |
| Why not Google Forms? | Forms collect text. AsliReview links feedback to the order, variant and batch, counts patterns, prevents repeat problems with CODShield and tracks resolution to buyer confirmation. |
| What if the AI gets Roman Urdu wrong? | AI only reads language and drafts. Counts, labels and thresholds are code. Every insight shows its sample size and the quotes behind it, and the owner confirms before anything acts on it. If Bedrock is down, a rules engine takes over. |
| Is the WhatsApp real? | Simulated in the demo and labelled. Production uses the WhatsApp Business Cloud API with approved templates; the owner-approval step stays. |
| What does it cost? | Pay-per-request: Lambda, DynamoDB on-demand, S3, and Bedrock tokens only when a review arrives. A small seller's monthly volume is a few dollars. |
| Did it reduce returns? | We don't claim that; demo data is synthetic. We'd measure it with the alert-usefulness and return-rate metrics the app already records. |
| Privacy? | Phones stay private, public names are first name + initial + city, photos and quotes need consent, and "People like me" only shows groups of 5+. |
| Why clothing? | Size, colour and fabric make expectation gaps easy to see. The same model works for shoes, cosmetics, home goods: any variant-based product. |
