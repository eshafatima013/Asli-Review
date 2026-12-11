# AsliReview · submission text

Copy these into the Google Form. Fill in the bracketed parts.

**Team name:** [your team name]
**Members:** [names]
**Tracks:** Customers (primary), Growth, Orders & Operations
**GitHub repository:** [link, make sure it is public or judges have access]
**Video:** [Google Drive / YouTube link, set to "anyone with the link"]

## Short description (≈200 words)

**Who it's for:** small online sellers in Pakistan, such as Instagram and WhatsApp clothing boutiques where one owner takes orders, packs parcels, chases couriers and answers complaints.

**The problem:** buyers can't tell real reviews from fake ones, so honest sellers struggle to prove credibility. Owners collect only the happy screenshots, recurring problems ("size tight hai") stay hidden across dozens of chats, complaints end at "sorry" without checking if they were fixed, and COD returns keep costing money.

**What AsliReview does:** it links every review to a real order. After delivery the buyer gets a one-time link, and each review shows only the checks actually completed (Order-linked, Buyer-confirmed, Delivery-confirmed, Evidence-backed), including what each does *not* prove. Claude on Amazon Bedrock reads Roman Urdu, Urdu and English reviews; code counts the patterns. ExpectationGap shows where the listing and reality differ ("6 of 9 size-M buyers say tight"), BatchWatch finds bad production batches, and CODShield drafts a size-check message for future matching orders. ResolutionLoop tracks complaints until the buyer confirms they're resolved. A public trust page shows labelled reviews, invitation coverage and resolutions, with no private data. The owner approves every message.

**AWS:** Bedrock (Claude), Lambda, API Gateway, DynamoDB, S3, CloudFront. All demo data is made up and labelled.

## One-liner
AsliReview turns order-linked customer reviews into proof buyers can trust and fixes sellers can act on, in Roman Urdu, with the owner approving every step.

## If asked "did you reuse code?"
All code was written during the hackathon. The storage/deploy pattern is shared with our other hackathon project (StitchFlow), also written during the event.
