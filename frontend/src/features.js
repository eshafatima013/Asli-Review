// One place that says what each feature is, where it lives and which AWS services it uses.
export const FEATURES = [
  { id: 'orders', name: 'Orders & proof', alias: 'Evidence Chain', head: 'See the full evidence behind every order', icon: '▤', what: 'Every order keeps its evidence in one timeline: the listing the buyer saw, a packing photo and the delivery record.', aws: ['DynamoDB', 'S3', 'Lambda'] },
  { id: 'reviews', name: 'Verified reviews', alias: 'Order-Linked Labels', head: 'Reviews tied to real orders, labelled honestly', icon: '★', what: 'Buyers review through a one-time link after delivery. Each review shows which checks it passed, and AI reads Roman Urdu.', aws: ['Bedrock', 'Lambda', 'DynamoDB'] },
  { id: 'gap', name: 'ExpectationGap', alias: 'Listing vs Reality', head: 'Find where the listing and reality don\u2019t match', icon: '◎', what: 'Compares what the listing promised with what buyers report, e.g. "7 of 10 size-M buyers say it is tight".', aws: ['Bedrock', 'Lambda'] },
  { id: 'shield', name: 'CODShield', alias: 'Pre-Dispatch Prevention', head: 'Prevent repeat sizing surprises before the parcel ships', icon: '⚠', what: 'When a new order matches a known problem, it warns you before dispatch and drafts a size-check message.', aws: ['Lambda', 'Bedrock'] },
  { id: 'batch', name: 'BatchWatch', alias: 'Batch Quality', head: 'Catch a bad production batch early', icon: '▦', what: 'Groups quality complaints by production batch to spot stock that needs checking.', aws: ['Lambda', 'DynamoDB'] },
  { id: 'fair', name: 'FairFeedback', alias: 'Fair Collection', head: 'Prove you ask every buyer, not just the happy ones', icon: '⚖', what: 'Checks you invited every buyer to review, not only the happy ones.', aws: ['Lambda', 'DynamoDB'] },
  { id: 'cases', name: 'Complaint cases', alias: 'ResolutionLoop', head: 'A complaint is closed only when the buyer says so', icon: '⟳', what: 'Tracks each complaint until the buyer confirms it is fixed. Bad reviews are never hidden.', aws: ['Bedrock', 'Lambda', 'DynamoDB'] },
  { id: 'approvals', name: 'Approvals', alias: 'Owner in Control', head: 'AI drafts, you decide what gets sent', icon: '✉', what: 'Every message to a buyer waits here until you approve it. AI only drafts.', aws: ['Bedrock'] },
  { id: 'trust', name: 'Public trust page', alias: 'What Buyers See', head: 'Show buyers the honest picture', icon: '✓', what: 'Verified rating, labelled reviews and how reviews were collected. No phone numbers.', aws: ['CloudFront', 'S3'], external: true },
];
export const FEATURE = Object.fromEntries(FEATURES.map((f) => [f.id, f]));

export const AWS = {
  Bedrock: { name: 'Amazon Bedrock (Claude)', color: '#01a88d', job: 'The AI. Reads reviews written in Roman Urdu, Urdu or English, finds the problem (fit, colour, stitching), suggests listing fixes, drafts and translates WhatsApp messages, proposes complaint replies, writes the owner brief and compares buyer photos with listing photos.', code: 'backend/src/ai/index.js' },
  Lambda: { name: 'AWS Lambda', color: '#ed7100', job: 'Runs all the business logic: verification labels, counting patterns, CODShield checks, complaint cases, batch and fairness reports.', code: 'backend/src/lambda.js, router.js' },
  'API Gateway': { name: 'Amazon API Gateway', color: '#e7157b', job: 'The secure HTTPS door to Lambda for the dashboard, buyer review links and (later) courier and WhatsApp webhooks.', code: 'infra/template.yaml' },
  DynamoDB: { name: 'Amazon DynamoDB', color: '#3b48cc', job: 'Stores products, orders with their evidence timeline, reviews, complaint cases and drafted messages.', code: 'backend/src/store.js' },
  S3: { name: 'Amazon S3', color: '#7aa116', job: 'Keeps packing photos, buyer photos and listing photos in a private bucket, and hosts the web app files.', code: 'backend/src/photos.js' },
  CloudFront: { name: 'Amazon CloudFront', color: '#8c4fff', job: 'One fast HTTPS link that serves the app and the public trust page, and sends /api calls to API Gateway.', code: 'infra/template.yaml' },
};
