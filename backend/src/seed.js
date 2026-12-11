// Made-up demo data for "Zarq Studio", a fictional Instagram/WhatsApp clothing boutique in Lahore.
// Every name, phone number, order and review here is synthetic.
import { getStore, putMany } from './store.js';
import { analyseRules, claimsRules } from './ai/rules.js';
import { token, publicName } from './domain/common.js';

const svgUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

export function garmentSvg(kind, color, accent = '#d4a531', label = 'Demo image') {
  const shapes = {
    kurta: `<path d="M150 60 L200 80 L250 60 L320 95 L300 160 L270 150 L275 360 L125 360 L130 150 L100 160 L80 95 Z" fill="${color}"/><path d="M185 78 Q200 120 215 78" stroke="${accent}" stroke-width="7" fill="none"/><path d="M200 95 L200 200" stroke="${accent}" stroke-width="4" stroke-dasharray="6 5"/><circle cx="200" cy="130" r="5" fill="${accent}"/><circle cx="200" cy="160" r="5" fill="${accent}"/>`,
    suit: `<path d="M150 60 L200 78 L250 60 L315 92 L298 150 L272 142 L282 360 L118 360 L128 142 L102 150 L85 92 Z" fill="${color}"/><g fill="${accent}" opacity=".75"><circle cx="160" cy="200" r="14"/><circle cx="240" cy="240" r="16"/><circle cx="180" cy="300" r="12"/><circle cx="230" cy="170" r="10"/><circle cx="150" cy="270" r="9"/></g><path d="M60 40 Q120 200 70 380" stroke="${accent}" stroke-width="22" fill="none" opacity=".45"/>`,
    shawl: `<path d="M70 80 L330 80 L330 330 L70 330 Z" fill="${color}"/><path d="M70 300 L330 300" stroke="${accent}" stroke-width="10"/><path d="M70 110 L330 110" stroke="${accent}" stroke-width="10"/><g stroke="${accent}" stroke-width="3">${Array.from({ length: 14 }, (_, i) => `<line x1="${80 + i * 18}" y1="330" x2="${80 + i * 18}" y2="355"/>`).join('')}</g>`,
    frock: `<path d="M165 70 L235 70 L250 140 L320 340 L80 340 L150 140 Z" fill="${color}"/><path d="M150 140 L250 140" stroke="${accent}" stroke-width="8"/><g fill="#fff" opacity=".6"><circle cx="150" cy="300" r="8"/><circle cx="200" cy="310" r="8"/><circle cx="250" cy="300" r="8"/></g>`,
  };
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f4efe6"/>${shapes[kind]}<text x="200" y="390" font-family="sans-serif" font-size="13" fill="#8a8172" text-anchor="middle">${label}</text></svg>`
  );
}

export function parcelSvg(orderId, note = 'Packing photo (demo)') {
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e9e2d4"/><path d="M90 110 L200 70 L310 110 L310 230 L200 270 L90 230 Z" fill="#c49a62"/><path d="M90 110 L200 150 L310 110 M200 150 L200 270" stroke="#9c7442" stroke-width="3" fill="none"/><rect x="215" y="170" width="80" height="44" fill="#fff" transform="skewY(-20) translate(0 75)"/><text x="200" y="40" font-family="monospace" font-size="18" fill="#3b2f1e" text-anchor="middle">${orderId}</text><text x="200" y="292" font-family="sans-serif" font-size="12" fill="#6f6553" text-anchor="middle">${note}</text></svg>`
  );
}

const PRODUCTS = [
  {
    id: 'K12',
    title: 'Black embroidered kurta',
    kind: 'kurta',
    color: '#1f1f22',
    price: 4850,
    sizes: ['S', 'M', 'L', 'XL'],
    batches: ['B-07', 'B-08'],
    listing: 'Black embroidered kurta with hand-finished tilla work on the neckline. Relaxed fit, true to size. Premium cotton-silk blend fabric. Colour: jet black. Dispatch in 2 working days.',
  },
  {
    id: 'L07',
    title: 'Mint lawn 3-piece (unstitched)',
    kind: 'suit',
    color: '#9fd9c2',
    price: 5600,
    sizes: ['Unstitched'],
    batches: ['L-21', 'L-22'],
    listing: 'Digital print lawn 3-piece: 3m shirt, 2.5m trouser, chiffon dupatta. Soft summer lawn fabric. Colour: mint green as shown in photos.',
  },
  {
    id: 'S03',
    title: 'Maroon karandi shawl',
    kind: 'shawl',
    color: '#6d1f2b',
    price: 3900,
    sizes: ['One size'],
    batches: ['W-03'],
    listing: 'Warm karandi shawl in deep maroon with woven border. Colour as shown. One size, 2.5 yards.',
  },
  {
    id: 'F02',
    title: 'Peach kids frock',
    kind: 'frock',
    color: '#f6b89c',
    price: 2450,
    sizes: ['2-3Y', '4-5Y', '6-7Y'],
    batches: ['F-11'],
    listing: 'Peach cotton frock for girls with lace waistband. Regular fit, follow the age chart. Soft breathable cotton.',
  },
];

const NAMES = ['Ayesha Khan', 'Sana Tariq', 'Mahnoor Ali', 'Fatima Zahid', 'Zainab Raza', 'Iqra Saleem', 'Maria Butt', 'Amna Qureshi', 'Rabia Javed', 'Nimra Shah', 'Areeba Hassan', 'Komal Iqbal', 'Sadia Malik', 'Mehwish Anwar', 'Bushra Nadeem', 'Laiba Farooq', 'Hafsa Yousaf', 'Anum Rashid', 'Sidra Khalid', 'Umar Farooq', 'Ali Hamza', 'Bilal Ahmed', 'Usman Tahir', 'Hamza Siddiqui', 'Noor Fatima', 'Kinza Arif', 'Saad Mehmood', 'Javeria Aslam', 'Esha Imran', 'Rida Naveed', 'Talha Riaz', 'Maham Zubair', 'Dua Kamran', 'Hania Waseem', 'Shahzaib Ali', 'Alina Nasir', 'Fiza Rehman', 'Zoya Akram', 'Danish Qamar', 'Mariam Shafiq', 'Tooba Hanif', 'Haris Jamil', 'Aiman Raees'];
const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan', 'Rawalpindi', 'Peshawar', 'Sialkot', 'Gujranwala', 'Hyderabad'];

// [product, size, batch, rating, text, opts]
// opts: via ('invite' default | 'seller_entry'), noConfirm, seller (delivery reported by seller), buyerPhoto (colour), noPack
const REVIEWS = [
  // K12 size M: 6 of 9 say tight
  ['K12', 'M', 'B-08', 3, 'Quality achi hai lekin size bohat tight hai. M liya tha, chest pe phansa hua hai.', { buyerPhotoUrl: 'img/kurta-buyer.jpg' }],
  ['K12', 'M', 'B-07', 3, 'Kurta khoobsurat hai magar fitting tight hai, M mein bhi chota lag raha hai'],
  ['K12', 'M', 'B-07', 2, 'Size chart ke hisaab se M order kiya, shoulders pe size tight hai. Exchange chahiye.'],
  ['K12', 'M', 'B-07', 3, 'Beautiful embroidery but it runs small. Medium feels like a small, very tight on the chest.'],
  ['K12', 'M', 'B-08', 4, 'Kadhai zabardast hai lekin size tang hai, bazu tight hain'],
  ['K12', 'M', 'B-08', 2, 'کرتا اچھا ہے لیکن سائز تنگ ہے۔ سلائی بھی خراب ہے'],
  ['K12', 'M', 'B-07', 5, 'Fitting perfect hai, kadhai bohat khoobsurat. Shukriya!'],
  ['K12', 'M', 'B-07', 5, 'Size bilkul theek, colour bhi same as photo'],
  ['K12', 'M', 'B-08', 4, 'Acha hai, price thori zyada hai'],
  // K12 other sizes
  ['K12', 'S', 'B-08', 2, 'Stitching is poor, loose threads everywhere and the hem is uneven.'],
  ['K12', 'S', 'B-07', 5, 'True to size and the tilla work looks premium.'],
  ['K12', 'S', 'B-07', 4, 'Perfect fit, fabric soft hai, delivery bhi jaldi hui'],
  ['K12', 'L', 'B-08', 2, 'Silai kharab thi, 2 din mein side seam udhad gayi'],
  ['K12', 'L', 'B-08', 3, 'Dhagay nikal rahe the, silai kachi hai. Baqi kurta acha hai'],
  ['K12', 'L', 'B-08', 5, 'Bohat acha kurta, fitting achi hai, Eid pe pehna sab ne tareef ki'],
  ['K12', 'L', 'B-07', 4, 'Size L thora dheela hai lekin quality achi hai'],
  ['K12', 'L', 'B-08', 4, 'Size sahi tha, packing bhi achi thi'],
  ['K12', 'XL', 'B-08', 3, 'Embroidery achi hai lekin stitching udhar gayi pehli dhulai mein'],
  ['K12', 'XL', 'B-07', 5, 'Fits well, fabric is good quality', { seller: true }],
  // L07 lawn: 3 of 6 colour complaints
  ['L07', 'Unstitched', 'L-22', 3, 'Photo mein mint tha, asal mein rang zyada green hai', { buyerPhoto: '#5fae7c' }],
  ['L07', 'Unstitched', 'L-22', 2, 'Colour is quite different from the pictures, much darker.', { buyerPhoto: '#4f9a6e' }],
  ['L07', 'Unstitched', 'L-21', 3, 'Lawn soft hai lekin colour photo jaisa nahi hai'],
  ['L07', 'Unstitched', 'L-21', 5, 'Print bohat khoobsurat aur lawn soft hai'],
  ['L07', 'Unstitched', 'L-21', 5, 'Exactly like the photo, love it!', { noConfirm: true }],
  ['L07', 'Unstitched', 'L-22', 4, 'Kapra acha hai, dupatta bhi pyara hai'],
  // S03 shawl
  ['S03', 'One size', 'W-03', 5, 'Karandi bohat garam aur soft hai, shukriya'],
  ['S03', 'One size', 'W-03', 5, 'Colour wesa hi jaisa photo mein tha'],
  ['S03', 'One size', 'W-03', 4, 'Delivery late thi lekin shawl acha hai'],
  ['S03', 'One size', 'W-03', 5, 'Beautiful shawl and great value for the price', { via: 'seller_entry' }],
  ['S03', 'One size', 'W-03', 5, 'Bohat zabardast, sab ko pasand aayi', { via: 'seller_entry' }],
  // F02 frock
  ['F02', '4-5Y', 'F-11', 5, 'Beti ko bohat pasand aaya, size perfect'],
  ['F02', '2-3Y', 'F-11', 3, 'Packing phati hui thi lekin frock theek hai'],
  ['F02', '6-7Y', 'F-11', 4, 'Nice soft cotton frock', { seller: true }],
  ['F02', '4-5Y', 'F-11', 5, 'Bohat pyara frock, shukriya Zarq Studio!', { via: 'seller_entry' }],
];

// Delivered orders without a review: [product, size, batch, invited]
const NO_REVIEW = [
  ['K12', 'M', 'B-08', true],
  ['K12', 'L', 'B-08', true],
  ['K12', 'S', 'B-07', true],
  ['L07', 'Unstitched', 'L-22', true],
  ['L07', 'Unstitched', 'L-21', true],
  ['S03', 'One size', 'W-03', false],
  ['F02', '2-3Y', 'F-11', false],
];

// Case states for seeded low-rated reviews, in order of appearance.
const CASE_PLAN = ['action_taken', 'resolved', 'proposed', 'unconfirmed', 'open', 'resolved', 'resolved', 'open', 'unconfirmed', 'resolved', 'action_taken', 'open', 'resolved', 'open', 'resolved'];

export async function seed() {
  const store = getStore();
  await store.clear();
  const now = Date.now();
  const day = 86400e3;
  const iso = (t) => new Date(t).toISOString();
  let n = 0;
  let orderNo = 1001;
  const products = PRODUCTS.map((p) => ({
    ...p,
    image: p.id === 'K12' ? 'img/kurta-listing.jpg' : garmentSvg(p.kind, p.color, p.id === 'S03' ? '#c9a24a' : '#d4a531', 'Listing photo (demo)'),
    claims: claimsRules(p.listing),
    claimsSource: 'rules',
    version: 1,
    currentBatch: p.batches[p.batches.length - 1],
    versions: [{ version: 1, listing: p.listing, at: iso(now - 60 * day) }],
  }));
  const P = Object.fromEntries(products.map((p) => [p.id, p]));
  const orders = [];
  const reviews = [];
  const cases = [];
  const messages = [];

  const makeOrder = (pid, size, batch, ageDays, opts = {}) => {
    const p = P[pid];
    const name = NAMES[n % NAMES.length];
    const phone = `+92300${String(4100000 + n * 7919).slice(-7)}`;
    n++;
    const created = now - ageDays * day;
    const id = `ZQ-${orderNo++}`;
    const o = {
      id,
      createdAt: iso(created),
      buyer: { name, phone, city: CITIES[(n * 3) % CITIES.length] },
      productId: pid,
      variant: { size, colour: p.title.split(' ')[0] },
      amount: p.price,
      payment: n % 3 === 0 ? 'Prepaid' : 'COD',
      channel: n % 2 ? 'Instagram' : 'WhatsApp',
      batch,
      listingSnapshot: { version: 1, title: p.title, text: p.listing, image: p.image, price: p.price, capturedAt: iso(created) },
      status: 'placed',
      timeline: [
        { type: 'created', at: iso(created), source: 'seller', text: `Order created from ${n % 2 ? 'Instagram DM' : 'WhatsApp'} (${p.title}, size ${size})` },
        { type: 'listing_snapshot', at: iso(created), source: 'system', text: `Listing v1 saved: what the buyer was shown` },
      ],
      courier: { name: 'TCS (simulated)', tracking: `TCS${700000 + n * 37}` },
    };
    const steps = opts.upTo || 'delivered';
    const span = Math.min(3, ageDays * 0.85); // days from order to delivery, never in the future
    if (!opts.noPack && n % 5 !== 0 && steps !== 'placed') {
      o.packing = { photo: { url: pid === 'K12' ? 'img/kurta-packing.jpg' : parcelSvg(id), key: null }, at: iso(created + 0.2 * span * day) };
      o.timeline.push({ type: 'packing_photo', at: o.packing.at, source: 'seller', text: 'Packing photo attached before dispatch' });
      o.status = 'packed';
    } else if (steps !== 'placed') o.status = 'packed';
    if (['dispatched', 'delivered'].includes(steps)) {
      o.timeline.push({ type: 'dispatched', at: iso(created + 0.35 * span * day), source: 'courier', text: `Handed to TCS (simulated), tracking ${o.courier.tracking}` });
      o.status = 'dispatched';
    }
    if (steps === 'delivered') {
      const src = opts.seller ? 'seller' : n % 9 === 0 ? 'buyer' : 'courier';
      o.delivery = { at: iso(created + span * day), source: src };
      o.timeline.push({ type: 'delivered', at: o.delivery.at, source: src, text: src === 'courier' ? 'Courier marked delivered (simulated TCS webhook)' : src === 'buyer' ? 'Buyer confirmed delivery on WhatsApp' : 'Seller marked delivered (no courier record)' });
      o.status = 'delivered';
      if (opts.invited !== false) {
        o.invite = { token: token(), queuedAt: iso(created + (span + 0.02) * day), sentAt: iso(created + (span + 0.04) * day), channel: 'WhatsApp (simulated)' };
        o.timeline.push({ type: 'invite_sent', at: o.invite.sentAt, source: 'seller', text: 'Review invitation sent after owner approval (simulated WhatsApp)' });
        messages.push({ id: `m_${id}_inv`, orderId: id, phone, dir: 'out', at: o.invite.sentAt, text: `Assalam o Alaikum ${name.split(' ')[0]}! Umeed hai aap ko apna ${p.title} mil gaya hoga. Kya aap 1 minute mein apna asli tajurba share karengi/karenge?\n{link}`, link: `/#/r/${o.invite.token}` });
      }
    }
    orders.push(o);
    return o;
  };

  // Reviewed orders, spread over the last ~45 days (newer batches are more recent)
  REVIEWS.forEach(([pid, size, batch, rating, text, opts = {}], i) => {
    const older = P[pid].batches.indexOf(batch) < P[pid].batches.length - 1;
    const age = older ? 30 + (i % 12) : 6 + ((i * 5) % 18);
    const via = opts.via || 'invite';
    const o = makeOrder(pid, size, batch, age, { seller: opts.seller, invited: via === 'invite' });
    const at = new Date(Date.parse(o.delivery.at) + (1 + (i % 3)) * 0.5 * day).toISOString();
    const analysis = analyseRules(text, rating);
    const r = {
      id: `R-${2001 + i}`,
      orderId: o.id,
      productId: pid,
      variant: { ...o.variant },
      via,
      channel: via === 'invite' ? 'Review link' : i % 2 ? 'Instagram DM screenshot' : 'WhatsApp message',
      buyerConfirmed: via === 'invite' && !opts.noConfirm,
      displayName: publicName(o.buyer),
      rating,
      text,
      tags: pid === 'K12' && i % 2 === 0 ? { usualSize: size, fitPref: i % 4 === 0 ? 'relaxed' : 'regular' } : {},
      photo: opts.buyerPhotoUrl ? { url: opts.buyerPhotoUrl, key: null } : opts.buyerPhoto ? { url: garmentSvg(P[pid].kind, opts.buyerPhoto, '#d4a531', 'Buyer photo (demo)'), key: null } : null,
      consent: { quote: true, photo: !!(opts.buyerPhoto || opts.buyerPhotoUrl) },
      analysis,
      createdAt: at,
    };
    reviews.push(r);
    o.reviewId = r.id;
    o.timeline.push({ type: 'review', at, source: via === 'invite' ? 'buyer' : 'seller', text: via === 'invite' ? `Buyer submitted a ${rating}★ review through the order link` : `Seller entered a ${rating}★ review from ${r.channel}` });
  });

  // One review the seller pasted from Instagram with an order number that does not exist
  reviews.push({
    id: 'R-2099', orderId: null, claimedOrderId: 'ZQ-0950', productId: 'K12', variant: null, via: 'seller_entry', channel: 'Instagram comment', buyerConfirmed: false,
    displayName: 'Instagram user', rating: 5, text: 'Best kurta in Pakistan!!! Must buy', tags: {}, photo: null, consent: { quote: true, photo: false },
    analysis: analyseRules('Best kurta in Pakistan!!! Must buy', 5), createdAt: new Date(now - 9 * day).toISOString(),
  });

  NO_REVIEW.forEach(([pid, size, batch, invited], i) => makeOrder(pid, size, batch, 4 + i * 3, { invited }));

  // Cases for low-rated, order-linked reviews
  let ci = 0;
  for (const r of reviews.filter((x) => x.rating <= 3).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const o = orders.find((x) => x.id === r.orderId);
    const status = CASE_PLAN[ci % CASE_PLAN.length];
    ci++;
    const neg = r.analysis.aspects.filter((a) => a.polarity === 'neg').map((a) => a.aspect);
    const action = neg.includes('fit') ? 'exchange' : neg.includes('stitching') ? 'repair' : neg.includes('colour') ? 'partial_refund' : 'explanation';
    const c = { id: `C-${3001 + cases.length}`, reviewId: r.id, orderId: r.orderId, status, createdAt: r.createdAt, history: [{ at: r.createdAt, text: 'Case opened from a low-rated review' }] };
    const t0 = Date.parse(r.createdAt);
    const first = o.buyer.name.split(' ')[0];
    const replies = {
      exchange: `${first}, feedback ka shukriya aur maazrat. Hum aap ko free size exchange de rahe hain, rider parcel pick kar lega.`,
      repair: `${first}, maazrat! Silai ka masla hamari taraf se tha. Hum free repair kar ke wapas bhej rahe hain.`,
      partial_refund: `${first}, maazrat. Studio lighting ki wajah se rang mukhtalif laga. Hum 20% refund kar rahe hain aur listing mein natural-light photo laga di hai.`,
      explanation: `${first}, shukriya. Hum ne aap ki baat note kar li hai aur isay theek kar rahe hain.`,
    };
    if (status !== 'open') c.proposal = { action, reason: `Buyer reported: ${neg.join(', ') || 'low rating'}`, reply: replies[action], source: 'rules', at: new Date(t0 + 0.2 * day).toISOString() };
    if (['action_taken', 'resolved', 'unconfirmed'].includes(status)) {
      c.actionTaken = { action, note: '', at: new Date(t0 + 0.5 * day).toISOString() };
      r.sellerResponse = { text: replies[action], at: c.actionTaken.at };
      c.followUp = { token: token(), sentAt: new Date(t0 + 3 * day).toISOString() };
      c.history.push({ at: c.actionTaken.at, text: `Owner approved: ${action.replace('_', ' ')}; public reply posted` }, { at: c.followUp.sentAt, text: 'Follow-up sent: "Is your issue resolved?"' });
    }
    if (status === 'resolved') {
      c.customerConfirmation = { resolved: true, at: new Date(t0 + 4 * day).toISOString(), note: '' };
      c.history.push({ at: c.customerConfirmation.at, text: 'Buyer confirmed the issue is resolved' });
    }
    if (status === 'unconfirmed') c.history.push({ at: new Date(t0 + 7 * day).toISOString(), text: 'No reply from buyer after 4 days: marked unconfirmed' });
    r.caseId = c.id;
    o.caseId = c.id;
    cases.push(c);
  }

  // Live demo orders
  const demo = makeOrder('K12', 'M', 'B-08', 2, {});
  demo.buyer = { name: 'Hira Aslam', phone: '+923001234050', city: 'Lahore' };
  demo.demoNote = 'Demo: open the review link and submit a Roman Urdu review';
  messages.find((m) => m.orderId === demo.id).phone = demo.buyer.phone;
  messages.find((m) => m.orderId === demo.id).text = messages.find((m) => m.orderId === demo.id).text.replace(/Alaikum \w+/, 'Alaikum Hira');
  makeOrder('L07', 'Unstitched', 'L-22', 1.2, { upTo: 'dispatched' });
  makeOrder('S03', 'One size', 'W-03', 0.6, { upTo: 'packed' });
  makeOrder('F02', '4-5Y', 'F-11', 0.2, { upTo: 'placed' });

  await putMany('products', products);
  await putMany('orders', orders);
  await putMany('reviews', reviews);
  await putMany('cases', cases);
  await putMany('messages', messages);
  await store.put('settings', {
    id: 'shop',
    shopName: 'Zarq Studio',
    city: 'Lahore',
    handle: '@zarq.studio.demo',
    category: 'Women’s & kids clothing · Instagram + WhatsApp',
    whatsappMode: 'simulated',
    seededAt: new Date(now).toISOString(),
    fixes: {},
  });
  await store.put('activity', { id: `${now}-seed`, at: new Date(now).toISOString(), text: 'Demo data loaded (made-up boutique, buyers and reviews)', kind: 'info' });
}
