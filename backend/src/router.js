// HTTP API, shared by the local server and the AWS Lambda handler.
import { getStore } from './store.js';
import { seed } from './seed.js';
import { aiStatus, analyseReview, extractClaims, suggestFix, polish, proposeResolution, brief, visualCheck } from './ai/index.js';
import { templates, ACTION_LINES } from './ai/rules.js';
import { loadAll, getSettings, saveSettings, logActivity, uid, token, nowIso, firstName, publicName, maskPhone, addEvent, labelsFor, labelInfo, queueDraft } from './domain/common.js';
import { expectationGap, batchWatch, fairFeedback, peopleLikeMe, caseMetrics, shieldAlertsFor, trustStats, fallbackBrief, linkedReviews } from './domain/insights.js';
import { ASPECTS, LABELS, CASE_STATES, ACTIONS, MIN_GROUP } from './domain/catalog.js';
import { savePhoto, readPhoto } from './photos.js';

class HttpError extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}
const need = (v, msg = 'Not found') => {
  if (!v) throw new HttpError(404, msg);
  return v;
};
const bad = (msg) => {
  throw new HttpError(400, msg);
};

let seeding = null;
async function ensureSeeded() {
  if (await getStore().get('settings', 'shop')) return;
  seeding ??= seed().finally(() => (seeding = null));
  await seeding;
}

const store = () => getStore();
const photoOut = (p) => (p ? p.url || (p.key ? `/api/photos/${encodeURIComponent(p.key)}` : null) : null);

async function storePhoto(prefix, dataUrl) {
  if (!dataUrl) return null;
  if (!/^data:image\/(png|jpe?g|webp|gif);base64,/.test(dataUrl)) bad('Photo must be a PNG, JPEG, WebP or GIF image');
  if (dataUrl.length > 4_500_000) bad('Photo is too large');
  const r = await savePhoto(prefix, dataUrl);
  return { url: r.photoUrl, key: r.photoKey };
}

function reviewView(r, order) {
  const labels = labelsFor(r, order);
  return { ...r, photo: undefined, photoUrl: photoOut(r.photo), labels, labelInfo: labelInfo(labels) };
}

// ---------- owner state ----------
async function buildState() {
  const data = await loadAll();
  const [settings, activity] = await Promise.all([getSettings(), store().list('activity')]);
  const orderById = Object.fromEntries(data.orders.map((o) => [o.id, o]));
  const productById = Object.fromEntries(data.products.map((p) => [p.id, p]));
  const gap = expectationGap(data);
  for (const g of gap) for (const s of g.signals) if (settings.fixes?.[s.id] && !s.issue?.fix) s.fix = settings.fixes[s.id];
  const batch = batchWatch(data);
  const fair = fairFeedback(data);
  const cases = caseMetrics(data);
  const pending = data.drafts.filter((d) => d.status === 'pending');
  return {
    now: nowIso(),
    ai: aiStatus(),
    storage: store().kind(),
    photoStorage: process.env.PHOTO_BUCKET ? 's3' : 'inline',
    settings,
    products: data.products,
    orders: data.orders
      .map((o) => ({ ...o, packing: o.packing ? { ...o.packing, photoUrl: photoOut(o.packing.photo), photo: undefined } : null, productTitle: productById[o.productId]?.title }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    reviews: data.reviews.map((r) => reviewView(r, orderById[r.orderId])).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    cases: data.cases.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    issues: data.issues,
    drafts: pending.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    sent: data.drafts.filter((d) => d.status !== 'pending').sort((a, b) => (b.sentAt || b.createdAt).localeCompare(a.sentAt || a.createdAt)).slice(0, 30),
    messages: data.messages.sort((a, b) => a.at.localeCompare(b.at)),
    gap,
    batch,
    fair,
    caseMetrics: cases,
    trust: trustStats(data),
    activity: activity.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 25),
    meta: { aspects: ASPECTS, labels: LABELS, caseStates: CASE_STATES, actions: ACTIONS, minGroup: MIN_GROUP },
  };
}

let briefCache = { at: 0, key: '', value: null };
async function ownerBrief(force) {
  const data = await loadAll();
  const gap = expectationGap(data);
  const batch = batchWatch(data);
  const fair = fairFeedback(data);
  const cases = caseMetrics(data);
  const pending = data.drafts.filter((d) => d.status === 'pending').length;
  const facts = {
    verified: trustStats(data),
    signals: gap.flatMap((g) => g.signals.map((s) => ({ product: s.productTitle, aspect: s.aspect, variant: s.variant, direction: s.direction, count: s.count, of: s.n, status: s.issue?.status || 'new' }))),
    batchAlerts: batch.flatMap((p) => p.batches.filter((b) => b.alert).map((b) => b.message)),
    openCases: cases.open,
    invitationCoverage: { invited: fair.invited, eligible: fair.eligible, flags: fair.flags },
    pendingApprovals: pending,
  };
  const key = JSON.stringify(facts);
  if (!force && briefCache.key === key && Date.now() - briefCache.at < 10 * 60e3) return briefCache.value;
  const value = await brief(facts, fallbackBrief({ gap, batch, fair, cases, pending }));
  briefCache = { at: Date.now(), key, value };
  return value;
}

// ---------- CODShield ----------
async function runShield(order, issues, products) {
  const hits = shieldAlertsFor(order, issues);
  if (!hits.length || order.shield) return null;
  const issue = hits[0];
  const p = products.find((x) => x.id === order.productId);
  const what = issue.aspect === 'fit' ? `fitting ${issue.direction}` : `${ASPECTS[issue.aspect].toLowerCase()} ka farq`;
  const draft = templates.shield({ buyer: firstName(order.buyer.name), product: p.title, size: order.variant.size, issue: what });
  const pol = await polish(draft, 'roman_urdu');
  const d = await queueDraft({ type: 'codshield', orderId: order.id, to: order.buyer.phone, toName: order.buyer.name, text: pol.text, source: pol.source, meta: { issueId: issue.id } });
  order.shield = { issueId: issue.id, draftId: d.id, status: 'pending', at: nowIso(), summary: `${issue.count} of ${issue.n} verified size-${issue.variant || 'all'} buyers reported ${issue.aspect === 'fit' ? `a ${issue.direction} fit` : ASPECTS[issue.aspect].toLowerCase()}`, relevant: null };
  addEvent(order, 'codshield', `CODShield: known issue for this variant (${order.shield.summary}). Size-check message drafted for owner approval.`, 'system');
  await logActivity(`CODShield flagged ${order.id}: ${order.shield.summary}`, 'warn');
  return order.shield;
}

async function createOrder(b) {
  const products = await store().list('products');
  const p = products.find((x) => x.id === b.productId) || bad('Pick a product');
  const size = b.size && (p.sizes || []).includes(b.size) ? b.size : p.sizes?.[0] || 'One size';
  const name = String(b.buyerName || '').trim() || bad('Buyer name is required');
  const phone = String(b.phone || '').replace(/[^\d+]/g, '');
  if (phone.replace(/\D/g, '').length < 10) bad('Enter a valid phone number');
  const orders = await store().list('orders');
  const max = Math.max(1000, ...orders.map((o) => +String(o.id).replace(/\D/g, '') || 0));
  const now = nowIso();
  const o = {
    id: `ZQ-${max + 1}`,
    createdAt: now,
    buyer: { name: name.slice(0, 40), phone, city: String(b.city || '').slice(0, 30) },
    productId: p.id,
    variant: { size, colour: p.title.split(' ')[0] },
    amount: +b.amount || p.price,
    payment: b.payment === 'Prepaid' ? 'Prepaid' : 'COD',
    channel: b.channel || 'WhatsApp',
    batch: b.batch || p.currentBatch,
    listingSnapshot: { version: p.version, title: p.title, text: p.listing, image: p.image, price: p.price, capturedAt: now },
    status: 'placed',
    timeline: [],
    courier: { name: 'TCS (simulated)', tracking: `TCS${Math.floor(800000 + Math.random() * 99999)}` },
  };
  addEvent(o, 'created', `Order created (${p.title}, size ${size}, ${o.payment})`, 'seller');
  addEvent(o, 'listing_snapshot', `Listing v${p.version} saved: what the buyer was shown`, 'system');
  const issues = await store().list('issues');
  await runShield(o, issues, products);
  await store().put('orders', o);
  await logActivity(`New order ${o.id}: ${p.title} (${size})`);
  return o;
}

function parseCsv(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) bad('Paste a header row and at least one order');
  const head = lines[0].split(',').map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((l) => {
    const cells = l.split(',').map((c) => c.trim());
    return Object.fromEntries(head.map((h, i) => [h, cells[i]]));
  });
}

async function queueInvite(o, products) {
  if (o.invite) return null;
  const p = products.find((x) => x.id === o.productId);
  o.invite = { token: token(), queuedAt: nowIso(), sentAt: null, channel: 'WhatsApp (simulated)' };
  const text = templates.invite({ buyer: firstName(o.buyer.name), product: p?.title || 'order', link: '{link}' });
  await queueDraft({ type: 'invite', orderId: o.id, to: o.buyer.phone, toName: o.buyer.name, text, link: `/#/r/${o.invite.token}` });
  addEvent(o, 'invite_queued', 'Review invitation drafted, waiting for owner approval', 'system');
  return o.invite;
}

async function setStatus(o, status, source) {
  const order = ['placed', 'packed', 'dispatched', 'delivered'];
  if (!order.includes(status)) bad('Unknown status');
  if (order.indexOf(status) <= order.indexOf(o.status)) bad(`Order is already ${o.status}`);
  if (status === 'dispatched' && o.shield?.status === 'pending') o.timeline.push({ type: 'note', at: nowIso(), source: 'seller', text: 'Dispatched while the CODShield size check was still pending' });
  o.status = status;
  if (status === 'packed') addEvent(o, 'packed', 'Packed', 'seller');
  if (status === 'dispatched') addEvent(o, 'dispatched', `Handed to ${o.courier.name}, tracking ${o.courier.tracking}`, 'courier');
  if (status === 'delivered') {
    const src = ['courier', 'buyer', 'seller'].includes(source) ? source : 'courier';
    o.delivery = { at: nowIso(), source: src };
    addEvent(o, 'delivered', src === 'courier' ? 'Courier marked delivered (simulated TCS webhook)' : src === 'buyer' ? 'Buyer confirmed delivery' : 'Seller marked delivered (no courier record)', src);
    await queueInvite(o, await store().list('products'));
  }
}

// ---------- reviews ----------
async function createReview({ order, product, via, rating, text, tags, photo, consent, buyerConfirmed, channel, claimedOrderId }) {
  rating = Math.round(+rating);
  if (!(rating >= 1 && rating <= 5)) bad('Pick a rating from 1 to 5');
  text = String(text || '').trim().slice(0, 1200);
  const analysis = await analyseReview(text, rating, product);
  const reviews = await store().list('reviews');
  const max = Math.max(2000, ...reviews.map((r) => +String(r.id).replace(/\D/g, '') || 0));
  const r = {
    id: `R-${max + 1}`,
    orderId: order?.id || null,
    claimedOrderId: claimedOrderId || null,
    productId: order?.productId || product?.id || null,
    variant: order ? { ...order.variant } : null,
    via,
    channel,
    buyerConfirmed: !!buyerConfirmed,
    displayName: order ? publicName(order.buyer) : 'Unverified buyer',
    rating,
    text,
    tags: { usualSize: tags?.usualSize || undefined, fitPref: ['slim', 'regular', 'relaxed'].includes(tags?.fitPref) ? tags.fitPref : undefined },
    photo: photo ? await storePhoto(`review-${order?.id || 'x'}`, photo) : null,
    consent: { quote: consent?.quote !== false, photo: !!consent?.photo },
    analysis,
    createdAt: nowIso(),
  };
  if (order) {
    order.reviewId = r.id;
    addEvent(order, 'review', via === 'invite' ? `Buyer submitted a ${rating}★ review through the order link${buyerConfirmed ? ' (phone confirmed)' : ''}` : `Seller entered a ${rating}★ review from ${channel}`, via === 'invite' ? 'buyer' : 'seller');
    // ResolutionLoop: every low rating or complaint becomes a case. Nothing is hidden.
    if (rating <= 3 || (analysis.aspects.some((a) => a.polarity === 'neg') && rating <= 4 && analysis.sentiment !== 'positive')) {
      const cases = await store().list('cases');
      const c = { id: `C-${Math.max(3000, ...cases.map((x) => +x.id.replace(/\D/g, '') || 0)) + 1}`, reviewId: r.id, orderId: order.id, status: 'open', createdAt: nowIso(), history: [{ at: nowIso(), text: `Case opened from a ${rating}★ review` }] };
      r.caseId = c.id;
      order.caseId = c.id;
      addEvent(order, 'case', `Complaint case ${c.id} opened`, 'system');
      await store().put('cases', c);
    }
    await store().put('orders', order);
  }
  await store().put('reviews', r);
  await logActivity(`${rating}★ review ${r.id}${order ? ` on ${order.id}` : ' (not order-linked)'}: ${analysis.summary}`, rating <= 3 ? 'warn' : 'info');
  return r;
}

// ---------- public data (no phone numbers, no addresses) ----------
async function publicTrust() {
  const data = await loadAll();
  const settings = await getSettings();
  const orderById = Object.fromEntries(data.orders.map((o) => [o.id, o]));
  const casesById = Object.fromEntries(data.cases.map((c) => [c.id, c]));
  const gap = expectationGap(data);
  const reviews = data.reviews
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const v = reviewView(r, orderById[r.orderId]);
      const c = casesById[r.caseId];
      return {
        id: v.id,
        productId: v.productId,
        size: v.variant?.size,
        rating: v.rating,
        text: v.consent?.quote ? v.text : null,
        photoUrl: v.consent?.photo ? v.photoUrl : null,
        displayName: v.displayName,
        labels: v.labels,
        createdAt: v.createdAt,
        aspects: (v.analysis?.aspects || []).map((a) => ({ aspect: a.aspect, polarity: a.polarity })),
        via: v.via,
        sellerResponse: v.sellerResponse || null,
        resolution: c ? { status: c.status, label: CASE_STATES[c.status] } : null,
        reported: !!v.reported,
      };
    });
  return {
    shopName: settings.shopName,
    city: settings.city,
    handle: settings.handle,
    category: settings.category,
    stats: trustStats(data),
    labels: LABELS,
    products: data.products.map((p) => {
      const g = gap.find((x) => x.productId === p.id);
      const known = data.issues.filter((i) => i.productId === p.id && ['confirmed', 'fixed'].includes(i.status));
      return {
        id: p.id,
        title: p.title,
        image: p.image,
        sizes: p.sizes,
        n: g?.n || 0,
        avg: g?.avg,
        themes: (g?.aspects || []).filter((a) => a.pos + a.neg >= 2).map((a) => ({ aspect: a.aspect, label: a.label, pos: a.pos, neg: a.neg })),
        notes: known.map((i) => i.publicNote).filter(Boolean),
      };
    }),
    reviews,
    minGroup: MIN_GROUP,
  };
}

// ---------- router ----------
export async function handle(req) {
  try {
    await ensureSeeded();
    const body = await route(req);
    if (body?.__raw) return { status: 200, raw: body.__raw };
    return { status: 200, body };
  } catch (e) {
    if (e instanceof HttpError) return { status: e.status, body: { error: e.message } };
    console.error(e);
    return { status: 500, body: { error: 'Something went wrong on the server' } };
  }
}

async function route({ method, path, query, body = {} }) {
  const p = path.replace(/^\/api/, '').replace(/\/$/, '') || '/';
  const m = (re) => p.match(re);
  let x;
  const S = store();

  if (method === 'GET' && p === '/health') return { ok: true, ai: aiStatus(), storage: S.kind() };
  if (method === 'GET' && p === '/state') return buildState();
  if (method === 'GET' && p === '/brief') return ownerBrief(query.force === '1');
  if (method === 'POST' && p === '/demo/reset') {
    await seed();
    briefCache = { at: 0, key: '', value: null };
    return { ok: true };
  }
  if (method === 'GET' && (x = m(/^\/photos\/([\w.%-]+)$/))) {
    const r = await readPhoto(decodeURIComponent(x[1]));
    if (!r) throw new HttpError(404, 'Photo not found');
    return { __raw: r };
  }

  // ----- orders -----
  if (method === 'POST' && p === '/orders') return createOrder(body);
  if (method === 'POST' && p === '/orders/import') {
    const rows = parseCsv(body.csv);
    const products = await S.list('products');
    const out = [];
    for (const row of rows.slice(0, 200)) {
      const prod = products.find((pp) => pp.id.toLowerCase() === String(row.product || row.sku || '').toLowerCase());
      if (!prod) continue;
      out.push(await createOrder({ productId: prod.id, size: row.size, buyerName: row.name || row.buyer, phone: row.phone, city: row.city, payment: row.payment, channel: 'CSV import' }));
    }
    if (!out.length) bad('No rows matched a product SKU (K12, L07, S03, F02)');
    return { imported: out.length, ids: out.map((o) => o.id) };
  }
  if ((x = m(/^\/orders\/([\w-]+)\/(\w+)$/)) && method === 'POST') {
    const o = need(await S.get('orders', x[1]), 'Order not found');
    const act = x[2];
    if (act === 'packing') {
      o.packing = { photo: await storePhoto(`pack-${o.id}`, body.photo || bad('Attach a photo')), at: nowIso() };
      addEvent(o, 'packing_photo', 'Packing photo attached before dispatch', 'seller');
      if (o.status === 'placed') o.status = 'packed';
    } else if (act === 'status') await setStatus(o, body.status, body.source);
    else if (act === 'invite') {
      if (o.status !== 'delivered') bad('Invite after delivery');
      if (!(await queueInvite(o, await S.list('products')))) bad('Invitation already exists for this order');
    } else if (act === 'shield') {
      need(o.shield, 'No CODShield alert on this order');
      if (body.buyerConfirmed) {
        o.shield.status = 'buyer_confirmed';
        addEvent(o, 'note', `Buyer confirmed measurements${body.note ? `: ${String(body.note).slice(0, 200)}` : ''}`, 'buyer');
      }
      if (typeof body.relevant === 'boolean') o.shield.relevant = body.relevant;
    } else bad('Unknown action');
    await S.put('orders', o);
    return o;
  }

  // ----- reviews (seller entry) -----
  if (method === 'POST' && p === '/reviews') {
    const claimed = String(body.orderId || '').trim().toUpperCase();
    const order = claimed ? await S.get('orders', claimed) : null;
    if (order?.reviewId) bad(`Order ${order.id} already has a review`);
    const products = await S.list('products');
    const product = order ? products.find((pp) => pp.id === order.productId) : products.find((pp) => pp.id === body.productId) || null;
    const r = await createReview({ order, product, via: 'seller_entry', rating: body.rating, text: body.text, channel: body.channel || 'WhatsApp message', claimedOrderId: claimed || null, consent: { quote: true } });
    if (!order) {
      r.displayName = String(body.buyerName || 'Unverified buyer').split(' ')[0];
      await S.put('reviews', r);
    }
    return r;
  }
  if ((x = m(/^\/reviews\/([\w-]+)\/(\w+)$/)) && method === 'POST') {
    const r = need(await S.get('reviews', x[1]), 'Review not found');
    const products = await S.list('products');
    const product = products.find((pp) => pp.id === r.productId);
    if (x[2] === 'reanalyse') {
      r.analysis = await analyseReview(r.text, r.rating, product);
      await S.put('reviews', r);
      return r;
    }
    if (x[2] === 'visual') {
      const toImg = async (url, key) => {
        if (key) {
          const raw = await readPhoto(key);
          return raw ? { mediaType: raw.contentType, base64: raw.base64 } : null;
        }
        const mm = String(url || '').match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.*)$/);
        return mm ? { mediaType: mm[1].replace('jpg', 'jpeg'), base64: mm[2] } : null;
      };
      const order = r.orderId ? await S.get('orders', r.orderId) : null;
      const listing = await toImg(order?.listingSnapshot?.image || product?.image);
      const buyer = await toImg(r.photo?.url, r.photo?.key);
      if (!buyer) bad('This review has no buyer photo');
      const res = listing ? await visualCheck(listing, buyer) : { verdict: 'cannot_tell', notes: 'The listing image is an SVG illustration. Upload a real listing photo (JPEG/PNG) on the Products page to compare.', source: 'none' };
      r.visual = { ...res, at: nowIso() };
      await S.put('reviews', r);
      return r;
    }
    if (x[2] === 'report') {
      // Seller can report abusive content; the review stays visible until a moderator decides.
      r.reported = { at: nowIso(), reason: String(body.reason || 'Abusive').slice(0, 200) };
      await S.put('reviews', r);
      await logActivity(`Review ${r.id} reported for moderation (stays visible)`, 'warn');
      return r;
    }
    bad('Unknown action');
  }

  // ----- ResolutionLoop -----
  if ((x = m(/^\/cases\/([\w-]+)\/(\w+)$/)) && method === 'POST') {
    const c = need(await S.get('cases', x[1]), 'Case not found');
    const r = need(await S.get('reviews', c.reviewId));
    const o = need(await S.get('orders', c.orderId));
    const products = await S.list('products');
    const product = products.find((pp) => pp.id === o.productId);
    const act = x[2];
    if (act === 'propose') {
      if (!['open', 'proposed'].includes(c.status)) bad('Action already taken on this case');
      c.proposal = { ...(await proposeResolution(r, product, firstName(o.buyer.name))), at: nowIso() };
      c.status = 'proposed';
      c.history.push({ at: nowIso(), text: `AI proposed: ${ACTIONS[c.proposal.action]} (owner approval needed)` });
    } else if (act === 'approve') {
      if (!['open', 'proposed'].includes(c.status)) bad('Action already taken on this case');
      const action = ACTIONS[body.action] ? body.action : c.proposal?.action || bad('Pick an action');
      const reply = String(body.reply || c.proposal?.reply || '').trim() || templates.reply({ buyer: firstName(o.buyer.name), action: ACTION_LINES[action] });
      c.actionTaken = { action, note: String(body.note || '').slice(0, 300), at: nowIso() };
      c.status = 'action_taken';
      r.sellerResponse = { text: reply.slice(0, 600), at: nowIso() };
      c.followUp = { token: token(), sentAt: null };
      c.history.push({ at: nowIso(), text: `Owner approved: ${ACTIONS[action]}. Public reply posted under the review (original review unchanged).` });
      await queueDraft({ type: 'reply', orderId: o.id, caseId: c.id, to: o.buyer.phone, toName: o.buyer.name, text: reply });
      await queueDraft({ type: 'followup', orderId: o.id, caseId: c.id, to: o.buyer.phone, toName: o.buyer.name, text: templates.followup({ buyer: firstName(o.buyer.name), link: '{link}' }), link: `/#/f/${c.followUp.token}` });
      addEvent(o, 'case', `Owner approved ${ACTIONS[action].toLowerCase()} for case ${c.id}`, 'seller');
      await S.put('reviews', r);
      await S.put('orders', o);
    } else if (act === 'unconfirmed') {
      if (c.status !== 'action_taken') bad('Only cases with an action taken can be marked unconfirmed');
      c.status = 'unconfirmed';
      c.history.push({ at: nowIso(), text: 'No reply from buyer: marked unconfirmed (not counted as resolved)' });
    } else bad('Unknown action');
    await S.put('cases', c);
    return c;
  }

  // ----- approvals (outbox) -----
  if (method === 'POST' && p === '/drafts/send-all') {
    const drafts = (await S.list('drafts')).filter((d) => d.status === 'pending' && (!body.type || d.type === body.type));
    for (const d of drafts) await sendDraft(d);
    return { sent: drafts.length };
  }
  if ((x = m(/^\/drafts\/([\w-]+)$/)) && method === 'POST') {
    const d = need(await S.get('drafts', x[1]), 'Draft not found');
    if (d.status !== 'pending') bad('Already handled');
    if (typeof body.text === 'string' && body.text.trim()) d.text = body.text.trim().slice(0, 1000);
    if (body.action === 'dismiss') {
      d.status = 'dismissed';
      d.sentAt = nowIso();
      await S.put('drafts', d);
      if (d.type === 'codshield') {
        const o = await S.get('orders', d.orderId);
        if (o?.shield) {
          o.shield.status = 'dismissed';
          addEvent(o, 'note', 'Owner dismissed the CODShield size check', 'seller');
          await S.put('orders', o);
        }
      }
      return d;
    }
    if (body.action === 'polish') {
      const pol = await polish(d.text, body.language || 'roman_urdu');
      d.text = pol.text;
      d.source = pol.source;
      await S.put('drafts', d);
      return d;
    }
    if (body.action === 'save') {
      await S.put('drafts', d);
      return d;
    }
    return sendDraft(d);
  }

  // ----- ExpectationGap actions -----
  if (method === 'POST' && (x = m(/^\/signals\/(confirm|dismiss|ai|apply|reopen)$/))) {
    const data = await loadAll();
    const gap = expectationGap(data);
    const sig = gap.flatMap((g) => g.signals).find((s) => s.id === body.signalId);
    const existing = await S.get('issues', body.signalId);
    if (x[1] === 'reopen') {
      need(existing);
      await S.del('issues', existing.id);
      return { ok: true };
    }
    need(sig || existing, 'Signal not found (counts may have changed)');
    const settings = await getSettings();
    if (x[1] === 'ai') {
      const product = data.products.find((pp) => pp.id === sig.productId);
      const fix = await suggestFix(product, sig, sig.fix);
      await saveSettings({ fixes: { ...(settings.fixes || {}), [sig.id]: fix } });
      return fix;
    }
    const base = existing || { id: sig.id, productId: sig.productId, aspect: sig.aspect, variant: sig.variant, direction: sig.direction, createdAt: nowIso() };
    Object.assign(base, sig ? { count: sig.count, n: sig.n, reviewIds: sig.reviewIds } : {});
    if (x[1] === 'dismiss') {
      base.status = 'dismissed';
      await S.put('issues', base);
      return base;
    }
    if (x[1] === 'confirm') {
      base.status = 'confirmed';
      base.confirmedAt = nowIso();
      base.publicNote = sig.aspect === 'fit' ? `Size ${sig.variant}: ${sig.count} of ${sig.n} verified buyers found it ${sig.direction}. Check the size chart.` : `${ASPECTS[sig.aspect]}: ${sig.count} of ${sig.n} verified buyers reported a difference from the listing.`;
      await S.put('issues', base);
      // CODShield runs on open orders that match this issue
      const flagged = [];
      for (const o of data.orders.filter((oo) => ['placed', 'packed'].includes(oo.status))) {
        if (await runShield(o, [base], data.products)) {
          await S.put('orders', o);
          flagged.push(o.id);
        }
      }
      await logActivity(`Owner confirmed issue: ${sig.productTitle}, ${sig.aspect}${sig.variant ? ` size ${sig.variant}` : ''}. CODShield active${flagged.length ? ` (${flagged.join(', ')} flagged)` : ''}.`, 'ok');
      return { issue: base, flagged };
    }
    if (x[1] === 'apply') {
      const product = await S.get('products', base.productId);
      const add = String(body.listingAddition || '').trim() || bad('Write the listing text to add');
      product.listing = `${product.listing} ${add}`.trim();
      product.version = (product.version || 1) + 1;
      product.versions = [...(product.versions || []), { version: product.version, listing: product.listing, at: nowIso(), reason: `Fix for ${ASPECTS[base.aspect]}${base.variant ? ` (size ${base.variant})` : ''}` }];
      product.claims = (await extractClaims(product.listing)).claims;
      await S.put('products', product);
      if (base.status === 'dismissed') base.status = null;
      base.fix = { ...(sig?.fix || {}), listingAddition: add, appliedAt: nowIso(), listingVersion: product.version };
      base.publicNote ??= `${ASPECTS[base.aspect]}: listing updated based on verified buyer feedback.`;
      await S.put('issues', base);
      await logActivity(`Listing for ${product.title} updated to v${product.version} (old orders keep the version their buyer saw)`, 'ok');
      return { product, issue: base };
    }
  }

  // ----- products -----
  if ((x = m(/^\/products\/([\w-]+)$/)) && method === 'POST') {
    const product = need(await S.get('products', x[1]), 'Product not found');
    if (body.image) {
      const ph = await storePhoto(`listing-${product.id}`, body.image);
      product.image = ph.url || `/api/photos/${encodeURIComponent(ph.key)}`;
      product.imageKey = ph.key;
    }
    if (body.currentBatch) product.currentBatch = String(body.currentBatch).slice(0, 12);
    if (body.currentBatch && !product.batches.includes(product.currentBatch)) product.batches.push(product.currentBatch);
    if (typeof body.listing === 'string' && body.listing.trim() && body.listing.trim() !== product.listing) {
      product.listing = body.listing.trim().slice(0, 1200);
      product.version = (product.version || 1) + 1;
      product.versions = [...(product.versions || []), { version: product.version, listing: product.listing, at: nowIso(), reason: 'Edited by owner' }];
      const c = await extractClaims(product.listing);
      product.claims = c.claims;
      product.claimsSource = c.source;
    }
    await S.put('products', product);
    return product;
  }

  // ----- public: review link, follow-up link, trust page -----
  if ((x = m(/^\/public\/review\/([\w-]+)$/))) {
    const orders = await S.list('orders');
    const o = need(orders.find((oo) => oo.invite?.token === x[1]), 'This review link is not valid');
    if (method === 'GET') {
      const settings = await getSettings();
      return { shopName: settings.shopName, orderId: o.id, firstName: firstName(o.buyer.name), product: o.listingSnapshot, size: o.variant.size, deliveredAt: o.delivery?.at, alreadyReviewed: !!o.reviewId, phoneHint: maskPhone(o.buyer.phone) };
    }
    if (method === 'POST') {
      if (o.reviewId) bad('A review was already submitted for this order. Each link works once.');
      if (o.status !== 'delivered') bad('Reviews open after delivery');
      const last4 = String(body.last4 || '').replace(/\D/g, '');
      const confirmed = last4.length === 4 && o.buyer.phone.replace(/\D/g, '').endsWith(last4);
      if (last4 && !confirmed) bad('Those digits do not match the phone number on this order');
      if (!o.invite.sentAt) {
        o.invite.sentAt = nowIso();
      }
      const product = await S.get('products', o.productId);
      const r = await createReview({ order: o, product, via: 'invite', rating: body.rating, text: body.text, tags: body.tags, photo: body.photo, consent: body.consent, buyerConfirmed: confirmed, channel: 'Review link' });
      const fresh = await S.get('orders', o.id);
      return reviewView(r, fresh);
    }
  }
  if ((x = m(/^\/public\/followup\/([\w-]+)$/))) {
    const cases = await S.list('cases');
    const c = need(cases.find((cc) => cc.followUp?.token === x[1]), 'This link is not valid');
    const settings = await getSettings();
    if (method === 'GET') {
      const r = await S.get('reviews', c.reviewId);
      return { shopName: settings.shopName, caseId: c.id, status: c.status, action: ACTIONS[c.actionTaken?.action], reply: r?.sellerResponse?.text, review: r?.text, answered: !!c.followUp.answeredAt };
    }
    if (method === 'POST') {
      if (c.followUp.answeredAt) bad('Already answered, shukriya!');
      const resolved = !!body.resolved;
      const note = String(body.note || '').slice(0, 300);
      c.followUp.answeredAt = nowIso();
      if (resolved) {
        c.customerConfirmation = { resolved: true, at: nowIso(), note };
        c.status = 'resolved';
        c.history.push({ at: nowIso(), text: `Buyer confirmed the issue is resolved${note ? `: "${note}"` : ''}` });
      } else {
        c.status = 'open';
        c.reopened = (c.reopened || 0) + 1;
        c.lastBuyerNote = note;
        c.actionTaken = null;
        c.proposal = null;
        c.history.push({ at: nowIso(), text: `Buyer says NOT resolved${note ? `: "${note}"` : ''}. Case reopened.` });
      }
      await S.put('cases', c);
      await logActivity(`Case ${c.id}: buyer ${resolved ? 'confirmed resolved' : 'says not resolved (reopened)'}`, resolved ? 'ok' : 'warn');
      return { ok: true, status: c.status };
    }
  }
  if (method === 'GET' && p === '/public/trust') return publicTrust();
  if (method === 'GET' && p === '/public/people-like-me') return peopleLikeMe(await loadAll(), query.productId, query.size, query.fitPref || null);

  throw new HttpError(404, 'Unknown endpoint');
}

async function sendDraft(d) {
  const S = store();
  d.status = 'sent';
  d.sentAt = nowIso();
  await S.put('drafts', d);
  await S.put('messages', { id: uid('m_'), orderId: d.orderId, phone: d.to, dir: 'out', at: d.sentAt, text: d.text, link: d.link, type: d.type });
  const o = d.orderId ? await S.get('orders', d.orderId) : null;
  if (o) {
    if (d.type === 'invite' && o.invite) {
      o.invite.sentAt = d.sentAt;
      addEvent(o, 'invite_sent', 'Review invitation sent after owner approval (simulated WhatsApp)', 'seller');
    }
    if (d.type === 'codshield' && o.shield) {
      o.shield.status = 'sent';
      addEvent(o, 'codshield', 'Owner approved and sent the size-check message (simulated WhatsApp)', 'seller');
    }
    if (d.type === 'reply') addEvent(o, 'note', 'Apology / resolution message sent (simulated WhatsApp)', 'seller');
    if (d.type === 'followup') {
      addEvent(o, 'note', 'Follow-up sent: "Is your issue resolved?"', 'seller');
      const c = d.caseId ? await S.get('cases', d.caseId) : null;
      if (c?.followUp) {
        c.followUp.sentAt = d.sentAt;
        c.history.push({ at: d.sentAt, text: 'Follow-up sent to buyer' });
        await S.put('cases', c);
      }
    }
    await S.put('orders', o);
  }
  return d;
}
