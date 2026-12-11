// End-to-end tests of the core workflow against the offline AI and a temp data file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';

process.env.AI_MODE = 'offline';
process.env.DATA_FILE = path.join(os.tmpdir(), `aslireview-test-${process.pid}.json`);
const { handle } = await import('../src/router.js');

const call = async (method, p, body) => {
  const r = await handle({ method, path: `/api${p}`, query: {}, body });
  if (r.status !== 200) throw Object.assign(new Error(r.body?.error || `HTTP ${r.status}`), { status: r.status });
  return r.body;
};

await call('POST', '/demo/reset');

test('seeded ExpectationGap finds the size-M kurta signal with correct counts', async () => {
  const s = await call('GET', '/state');
  const k12 = s.gap.find((g) => g.productId === 'K12');
  const sig = k12.signals.find((x) => x.aspect === 'fit' && x.variant === 'M');
  assert.ok(sig, 'size M fit signal exists');
  assert.equal(sig.direction, 'tight');
  assert.equal(sig.n, 9);
  assert.equal(sig.count, 6);
  // the count must equal the number of supporting reviews
  assert.equal(sig.reviewIds.length, sig.count);
  const supporting = s.reviews.filter((r) => sig.reviewIds.includes(r.id));
  assert.ok(supporting.every((r) => r.variant.size === 'M' && r.analysis.fit === 'tight'));
});

test('BatchWatch flags batch B-08 and not B-07', async () => {
  const s = await call('GET', '/state');
  const k = s.batch.find((b) => b.productId === 'K12');
  assert.equal(k.batches.find((b) => b.batch === 'B-08').alert, true);
  assert.equal(k.batches.find((b) => b.batch === 'B-07').alert, false);
});

test('FairFeedback reports coverage below 100% and flags selective collection', async () => {
  const s = await call('GET', '/state');
  assert.ok(s.fair.coverage < 90);
  assert.ok(s.fair.flags.length >= 1);
});

test('review via order link gets labels; size complaint is linked to the right variant; case opens', async () => {
  const s = await call('GET', '/state');
  const demo = s.orders.find((o) => o.buyer.name === 'Hira Aslam');
  const info = await call('GET', `/public/review/${demo.invite.token}`);
  assert.equal(info.size, 'M');
  const r = await call('POST', `/public/review/${demo.invite.token}`, { rating: 3, text: 'Quality achi hai lekin size bohat tight hai', last4: '4050' });
  assert.deepEqual(r.labels.slice(0, 2), ['order_linked', 'buyer_confirmed']);
  assert.ok(r.labels.includes('delivery_confirmed') || demo.delivery.source === 'seller');
  assert.equal(r.variant.size, 'M');
  assert.equal(r.analysis.fit, 'tight');
  assert.ok(r.caseId, 'low rating opens a case');
  // each link works once
  await assert.rejects(call('POST', `/public/review/${demo.invite.token}`, { rating: 5, text: 'again' }));
  const after = await call('GET', '/state');
  const sig = after.gap.find((g) => g.productId === 'K12').signals.find((x) => x.aspect === 'fit' && x.variant === 'M');
  assert.equal(sig.count, 7);
  assert.equal(sig.n, 10);
});

test('wrong last-4 digits are rejected', async () => {
  const s = await call('GET', '/state');
  const o = s.orders.find((x) => x.status === 'delivered' && x.invite?.sentAt && !x.reviewId);
  await assert.rejects(call('POST', `/public/review/${o.invite.token}`, { rating: 4, text: 'ok', last4: '0000' }), /do not match/);
});

test('a review with an unknown order ID is not purchase-verified', async () => {
  const r = await call('POST', '/reviews', { orderId: 'ZQ-0999', rating: 5, text: 'Best shop ever', buyerName: 'Someone' });
  assert.equal(r.orderId, null);
  const s = await call('GET', '/state');
  const v = s.reviews.find((x) => x.id === r.id);
  assert.deepEqual(v.labels, ['unverified']);
  const t = await call('GET', '/public/trust');
  assert.equal(t.stats.verifiedReviews, s.reviews.filter((x) => x.orderId).length);
});

test('CODShield: confirming an issue flags a new size-M order and needs owner approval before sending', async () => {
  const s = await call('GET', '/state');
  const sig = s.gap.find((g) => g.productId === 'K12').signals.find((x) => x.aspect === 'fit' && x.variant === 'M');
  await call('POST', '/signals/confirm', { signalId: sig.id });
  const o = await call('POST', '/orders', { productId: 'K12', size: 'M', buyerName: 'Test Buyer', phone: '+923009998877', city: 'Lahore' });
  assert.ok(o.shield, 'order is flagged');
  assert.equal(o.shield.status, 'pending');
  const s2 = await call('GET', '/state');
  const d = s2.drafts.find((x) => x.orderId === o.id && x.type === 'codshield');
  assert.ok(d, 'draft waits in approvals');
  assert.ok(!s2.messages.some((m) => m.orderId === o.id), 'nothing sent before approval');
  await call('POST', `/drafts/${d.id}`, { action: 'send' });
  const s3 = await call('GET', '/state');
  assert.ok(s3.messages.some((m) => m.orderId === o.id));
  assert.equal(s3.orders.find((x) => x.id === o.id).shield.status, 'sent');
  // a size-L order is not flagged
  const l = await call('POST', '/orders', { productId: 'K12', size: 'L', buyerName: 'Other Buyer', phone: '+923009998866' });
  assert.equal(l.shield, undefined);
});

test('ResolutionLoop: negative review stays visible after resolution; buyer confirms', async () => {
  const s = await call('GET', '/state');
  const c = s.cases.find((x) => x.status === 'open');
  await call('POST', `/cases/${c.id}/propose`);
  const approved = await call('POST', `/cases/${c.id}/approve`, {});
  assert.equal(approved.status, 'action_taken');
  const s2 = await call('GET', '/state');
  const fu = s2.drafts.find((d) => d.caseId === c.id && d.type === 'followup');
  await call('POST', `/drafts/${fu.id}`, { action: 'send' });
  const tokenPart = fu.link.split('/').pop();
  await call('POST', `/public/followup/${tokenPart}`, { resolved: true });
  const t = await call('GET', '/public/trust');
  const pub = t.reviews.find((r) => r.id === c.reviewId);
  assert.ok(pub, 'review still public');
  assert.ok(pub.rating <= 3);
  assert.equal(pub.resolution.status, 'resolved');
  assert.ok(pub.sellerResponse);
});

test('public trust page never exposes phone numbers', async () => {
  const t = await call('GET', '/public/trust');
  assert.ok(!/\+92\d{6,}/.test(JSON.stringify(t)));
});

test('People like me hides groups smaller than the minimum', async () => {
  const q = async (query) => (await handle({ method: 'GET', path: '/api/public/people-like-me', query, body: {} })).body;
  assert.equal((await q({ productId: 'K12', size: 'XL' })).enough, false);
  const m = await q({ productId: 'K12', size: 'M' });
  assert.equal(m.enough, true);
  assert.ok(m.tight >= 6);
});
