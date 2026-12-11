// Deterministic intelligence: every number here is counted by code, never by the model.
import { ASPECTS, QUALITY_ASPECTS, MIN_GROUP } from './catalog.js';

const LISTING_ASPECTS = ['fit', 'colour', 'fabric', 'design'];
const kindOf = (a) => (LISTING_ASPECTS.includes(a) ? 'listing' : QUALITY_ASPECTS.includes(a) ? 'quality' : 'ops');
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const avg = (xs) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null);

// Only order-linked reviews count towards product intelligence.
export const linkedReviews = (data) => {
  const ids = new Set(data.orders.map((o) => o.id));
  return data.reviews.filter((r) => r.orderId && ids.has(r.orderId));
};

const negOf = (r, aspect) => (r.analysis?.aspects || []).find((a) => a.aspect === aspect && a.polarity === 'neg');
const posOf = (r, aspect) => (r.analysis?.aspects || []).find((a) => a.aspect === aspect && a.polarity === 'pos');

const FIX_TEMPLATES = {
  fit: (s) => ({
    explanation: `Recurring signal: ${s.count} of ${s.n} verified size-${s.variant} reviewers say it feels ${s.direction}. The listing promises "${s.claim || 'true to size'}".`,
    listingAddition: `Size ${s.variant} runs ${s.direction === 'tight' ? 'slim' : 'large'}: check the garment measurements chart, and size ${s.direction === 'tight' ? 'up' : 'down'} if you are between sizes.`,
    opsFix: `Ask size-${s.variant} buyers to confirm chest and length before dispatch (CODShield).`,
  }),
  colour: (s) => ({
    explanation: `Recurring signal: ${s.count} of ${s.n} verified reviewers say the colour looked different from the listing photo.`,
    listingAddition: 'Studio lighting: the received shade may look slightly different. See the natural-light photo for the true colour.',
    opsFix: 'Add one natural-light photo of the actual stock to the listing.',
  }),
  fabric: (s) => ({
    explanation: `Recurring signal: ${s.count} of ${s.n} verified reviewers had concerns about fabric feel or thickness.`,
    listingAddition: 'Add exact fabric composition and thickness (e.g. 80% cotton, 20% silk, medium weight).',
    opsFix: 'Check the current fabric roll against the original sample.',
  }),
  design: (s) => ({
    explanation: `Recurring signal: ${s.count} of ${s.n} verified reviewers mention problems with the print or embroidery.`,
    listingAddition: 'Show a close-up of the embroidery/print on actual stock.',
    opsFix: 'Inspect embroidery finishing before packing.',
  }),
  stitching: (s) => ({
    explanation: `Recurring signal: ${s.count} of ${s.n} verified reviewers report stitching or finishing problems.`,
    listingAddition: '',
    opsFix: 'Add a seam and loose-thread check to the packing checklist; see BatchWatch.',
  }),
  wrong_item: (s) => ({ explanation: `${s.count} of ${s.n} verified reviewers say they got the wrong item or size.`, listingAddition: '', opsFix: 'Packer checks SKU and size against the order slip and takes a packing photo.' }),
  delivery: (s) => ({ explanation: `${s.count} of ${s.n} verified reviewers say delivery was late.`, listingAddition: 'State realistic delivery times by city.', opsFix: 'Compare courier performance by city.' }),
  packaging: (s) => ({ explanation: `${s.count} of ${s.n} verified reviewers mention packaging problems.`, listingAddition: '', opsFix: 'Use a sealed plastic sleeve inside the shopper.' }),
  value: (s) => ({ explanation: `${s.count} of ${s.n} verified reviewers felt the price was high for what they got.`, listingAddition: 'Explain what makes the product worth the price.', opsFix: 'Review pricing against similar products.' }),
  service: (s) => ({ explanation: `${s.count} of ${s.n} verified reviewers were unhappy with seller communication.`, listingAddition: '', opsFix: 'Reply to DMs within the same day.' }),
};
export const fixTemplate = (s) => (FIX_TEMPLATES[s.aspect] || FIX_TEMPLATES.design)(s);

export function expectationGap(data) {
  const reviews = linkedReviews(data);
  const issuesById = Object.fromEntries(data.issues.map((i) => [i.id, i]));
  return data.products.map((p) => {
    const rs = reviews.filter((r) => r.productId === p.id);
    const aspects = Object.keys(ASPECTS)
      .map((a) => ({ aspect: a, label: ASPECTS[a], neg: rs.filter((r) => negOf(r, a)).length, pos: rs.filter((r) => posOf(r, a)).length }))
      .filter((x) => x.neg || x.pos);
    const sizes = p.sizes?.length ? p.sizes : ['One size'];
    const variants = sizes.map((size) => {
      const vr = rs.filter((r) => (r.variant?.size || 'One size') === size);
      return { size, n: vr.length, tight: vr.filter((r) => r.analysis?.fit === 'tight').length, loose: vr.filter((r) => r.analysis?.fit === 'loose').length, trueFit: vr.filter((r) => r.analysis?.fit === 'true').length, avg: avg(vr.map((r) => r.rating)) };
    });
    const signals = [];
    const push = (s) => {
      s.id = `${p.id}|${s.aspect}|${s.variant || '*'}|${s.direction || 'neg'}`;
      s.claim = (p.claims || []).find((c) => c.aspect === s.aspect)?.claim || null;
      s.kind = kindOf(s.aspect);
      s.rate = pct(s.count, s.n);
      s.issue = issuesById[s.id] || null;
      s.productId = p.id;
      s.productTitle = p.title;
      s.fix = s.issue?.fix || fixTemplate(s);
      signals.push(s);
    };
    // Fit signals per size variant
    for (const v of variants) {
      for (const dir of ['tight', 'loose']) {
        const hits = rs.filter((r) => (r.variant?.size || 'One size') === v.size && r.analysis?.fit === dir);
        if (hits.length >= 3 && hits.length / v.n >= 0.4)
          push({ aspect: 'fit', direction: dir, variant: v.size, count: hits.length, n: v.n, reviewIds: hits.map((r) => r.id), examples: hits.slice(0, 3).map((r) => ({ reviewId: r.id, quote: negOf(r, 'fit')?.quote || r.text, rating: r.rating })) });
      }
    }
    // Product-level signals for other aspects
    for (const a of Object.keys(ASPECTS).filter((a) => a !== 'fit')) {
      const hits = rs.filter((r) => negOf(r, a));
      if (hits.length >= 3 && hits.length / rs.length >= 0.25)
        push({ aspect: a, direction: null, variant: null, count: hits.length, n: rs.length, reviewIds: hits.map((r) => r.id), examples: hits.slice(0, 3).map((r) => ({ reviewId: r.id, quote: negOf(r, a)?.quote || r.text, rating: r.rating })) });
    }
    signals.sort((a, b) => b.count / b.n - a.count / a.n);
    return { productId: p.id, title: p.title, n: rs.length, avg: avg(rs.map((r) => r.rating)), claims: p.claims || [], aspects, variants, signals };
  });
}

export function batchWatch(data) {
  const reviews = linkedReviews(data);
  const out = [];
  for (const p of data.products) {
    const orders = data.orders.filter((o) => o.productId === p.id && o.status === 'delivered' && o.batch);
    const byBatch = {};
    for (const o of orders) {
      const b = (byBatch[o.batch] ??= { batch: o.batch, orders: 0, complaints: 0, aspects: {}, orderIds: [] });
      b.orders++;
      const r = reviews.find((x) => x.orderId === o.id);
      const bad = r && QUALITY_ASPECTS.filter((a) => negOf(r, a));
      if (bad?.length) {
        b.complaints++;
        b.orderIds.push(o.id);
        for (const a of bad) b.aspects[a] = (b.aspects[a] || 0) + 1;
      }
    }
    const batches = Object.values(byBatch).map((b) => ({ ...b, rate: pct(b.complaints, b.orders), topAspect: Object.entries(b.aspects).sort((x, y) => y[1] - x[1])[0]?.[0] || null }));
    if (batches.length < 1) continue;
    for (const b of batches) {
      const others = batches.filter((x) => x.batch !== b.batch);
      const oOrders = others.reduce((s, x) => s + x.orders, 0);
      const oRate = oOrders ? others.reduce((s, x) => s + x.complaints, 0) / oOrders : 0;
      b.compareRate = oOrders ? Math.round(oRate * 100) : null;
      b.alert = b.complaints >= 3 && b.rate >= 30 && (oRate === 0 || b.rate / 100 >= 2 * oRate);
      if (b.alert) b.message = `Inspect batch ${b.batch}: ${b.complaints} of ${b.orders} delivered orders have a ${ASPECTS[b.topAspect]?.toLowerCase() || 'quality'} complaint${b.compareRate != null ? ` (other batches: ${b.compareRate}%)` : ''}.`;
    }
    out.push({ productId: p.id, title: p.title, batches: batches.sort((a, b) => a.batch.localeCompare(b.batch)) });
  }
  return out;
}

export function fairFeedback(data) {
  const delivered = data.orders.filter((o) => o.status === 'delivered');
  const invited = delivered.filter((o) => o.invite?.sentAt);
  const queued = delivered.filter((o) => o.invite && !o.invite.sentAt);
  const responses = data.reviews.filter((r) => r.via === 'invite');
  const sellerEntered = data.reviews.filter((r) => r.via === 'seller_entry');
  const coverage = pct(invited.length, delivered.length);
  const flags = [];
  if (coverage != null && coverage < 90) flags.push(`Only ${invited.length} of ${delivered.length} delivered orders (${coverage}%) were invited to review. Invite every delivered order, not only happy customers.`);
  const aInv = avg(responses.map((r) => r.rating));
  const aSel = avg(sellerEntered.map((r) => r.rating));
  if (sellerEntered.length >= 3 && aInv != null && aSel - aInv >= 0.7) flags.push(`Seller-entered reviews average ${aSel}★ vs ${aInv}★ from invitations. Selective collection makes ratings look better than they are.`);
  return {
    eligible: delivered.length,
    invited: invited.length,
    queued: queued.length,
    responses: responses.length,
    sellerEntered: sellerEntered.length,
    coverage,
    responseRate: pct(responses.length, invited.length),
    uninvited: delivered.filter((o) => !o.invite?.sentAt).map((o) => ({ id: o.id, buyer: o.buyer.name, deliveredAt: o.delivery?.at, queued: !!o.invite })),
    flags,
  };
}

export function peopleLikeMe(data, productId, size, fitPref) {
  const rs = linkedReviews(data).filter((r) => r.productId === productId && (r.variant?.size || 'One size') === size && (!fitPref || r.tags?.fitPref === fitPref));
  const withFit = rs.filter((r) => r.analysis?.fit);
  const n = withFit.length;
  if (n < MIN_GROUP) return { enough: false, n, min: MIN_GROUP };
  const c = (f) => withFit.filter((r) => r.analysis.fit === f).length;
  return { enough: true, n, tight: c('tight'), trueFit: c('true'), loose: c('loose'), avg: avg(rs.map((r) => r.rating)) };
}

export function caseMetrics(data) {
  const by = {};
  for (const c of data.cases) by[c.status] = (by[c.status] || 0) + 1;
  const acted = data.cases.filter((c) => ['action_taken', 'resolved', 'unconfirmed'].includes(c.status)).length;
  return { byStatus: by, open: (by.open || 0) + (by.proposed || 0), confirmationRate: pct(by.resolved || 0, acted) };
}

export function shieldAlertsFor(order, issues) {
  return issues.filter((i) => i.status === 'confirmed' && i.productId === order.productId && (!i.variant || i.variant === order.variant?.size) && ['fit', 'colour', 'fabric', 'design'].includes(i.aspect));
}

export function trustStats(data) {
  const fair = fairFeedback(data);
  const linked = linkedReviews(data);
  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: linked.filter((r) => r.rating === s).length }));
  const negatives = linked.filter((r) => r.rating <= 3);
  const responded = negatives.filter((r) => r.sellerResponse).length;
  const cm = caseMetrics(data);
  return {
    average: avg(linked.map((r) => r.rating)),
    verifiedReviews: linked.length,
    unlinkedReviews: data.reviews.length - linked.length,
    distribution: dist,
    coverage: fair.coverage,
    responseRate: fair.responseRate,
    eligible: fair.eligible,
    invited: fair.invited,
    negativeResponded: negatives.length ? pct(responded, negatives.length) : null,
    casesResolvedConfirmed: cm.byStatus.resolved || 0,
    casesActed: (cm.byStatus.action_taken || 0) + (cm.byStatus.resolved || 0) + (cm.byStatus.unconfirmed || 0),
  };
}

export function fallbackBrief({ gap, batch, fair, cases, pending }) {
  const actions = [];
  const sigs = gap.flatMap((g) => g.signals).filter((s) => !s.issue || s.issue.status === 'confirmed');
  for (const s of sigs.slice(0, 2))
    actions.push({ title: `${s.productTitle}: ${s.aspect === 'fit' ? `size ${s.variant} runs ${s.direction}` : `${ASPECTS[s.aspect].toLowerCase()} gap`}`, why: s.fix.explanation, type: 'product' });
  for (const p of batch) for (const b of p.batches.filter((x) => x.alert)) actions.push({ title: `Inspect batch ${b.batch} (${p.title})`, why: b.message, type: 'quality' });
  if (cases.open) actions.push({ title: `Resolve ${cases.open} open complaint case${cases.open > 1 ? 's' : ''}`, why: 'Buyers see whether you responded and whether they confirmed the fix on your trust page.', type: 'customer' });
  if (fair.flags.length) actions.push({ title: 'Invite every delivered order to review', why: fair.flags[0], type: 'trust' });
  if (pending) actions.push({ title: `Approve ${pending} waiting message${pending > 1 ? 's' : ''}`, why: 'Invitations, size checks and replies only go out after you approve them.', type: 'customer' });
  const top = sigs[0];
  return {
    headline: top ? `Recurring signal: ${top.productTitle} ${top.aspect === 'fit' ? `size ${top.variant} runs ${top.direction}` : ASPECTS[top.aspect].toLowerCase()} (${top.count} of ${top.n})` : 'No recurring issues in verified reviews right now',
    actions: actions.slice(0, 5),
  };
}
