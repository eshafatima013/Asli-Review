// Offline rules engine for Roman Urdu / Urdu / English reviews.
// Used when Amazon Bedrock is not configured, and to fill gaps in model output.

const norm = (s) =>
  ` ${String(s || '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')} `;

const has = (t, words) => words.some((w) => t.includes(` ${w} `) || (w.includes(' ') && t.includes(w)) || (/[؀-ۿ]/.test(w) && t.includes(w)));

const W = {
  tight: ['tight', 'tang', 'chusti', 'chust', 'small', 'chota', 'chhota', 'choti', 'narrow', 'runs small', 'size kam', 'phans', 'phansa', 'تنگ', 'چھوٹا'],
  loose: ['loose', 'dheela', 'dhila', 'dheeli', 'dhili', 'baggy', 'bara', 'bada', 'bari', 'runs large', 'too big', 'ڈھیلا', 'بڑا'],
  fitWord: ['size', 'fit', 'fitting', 'sizing', 'naap', 'chest', 'shoulder', 'sleeves', 'bazu', 'length', 'lambai', 'سائز', 'فٹنگ'],
  trueFit: ['perfect fit', 'fitting perfect', 'fit perfect', 'true to size', 'size theek', 'size bilkul theek', 'fitting achi', 'fitting acchi', 'fits well', 'size sahi', 'fitting zabardast', 'size perfect'],
  colour: ['colour', 'color', 'rang', 'shade', 'رنگ'],
  colourBad: ['alag', 'different', 'farq', 'darker', 'lighter', 'dark', 'light', 'fade', 'faded', 'halka', 'gehra', 'nahi tha', 'nhi tha', 'zyada', 'not same', 'mismatch', 'mukhtalif', 'مختلف'],
  photo: ['photo', 'picture', 'pic', 'tasveer', 'post', 'screenshot', 'تصویر'],
  fabric: ['fabric', 'kapra', 'kapda', 'kapray', 'material', 'cloth', 'lawn', 'cotton', 'silk', 'karandi', 'کپڑا'],
  fabricBad: ['patla', 'thin', 'rough', 'khurdura', 'cheap', 'see through', 'transparent', 'shrink', 'sukar', 'chubta', 'itchy'],
  stitching: ['stitching', 'silai', 'silayi', 'seam', 'dhaga', 'dhagay', 'thread', 'threads', 'udhad', 'udhar', 'udhra', 'hem', 'سلائی'],
  stitchBad: ['loose thread', 'udhad', 'udhar', 'udhra', 'khul', 'nikal', 'tooti', 'kharab', 'uneven', 'tedhi', 'teda', 'bad', 'poor', 'kacchi', 'kachi', 'came off', 'open'],
  design: ['embroidery', 'kadhai', 'karhai', 'tilla', 'print', 'design', 'buttons', 'button', 'neckline', 'gala', 'کڑھائی'],
  delivery: ['delivery', 'deliver', 'courier', 'parcel', 'pohncha', 'pohanch', 'mila', 'aya', 'arrived', 'shipping', 'ڈیلیوری'],
  late: ['late', 'der', 'dair', 'delay', 'delayed', 'days late', 'hafta', 'week late', 'bohat time', 'intezar', 'دیر'],
  fast: ['jaldi', 'fast', 'quick', 'on time', 'time pe', 'time par', 'waqt pe', 'next day', 'agle din'],
  packaging: ['packing', 'packaging', 'packed', 'box', 'shopper', 'wrap', 'پیکنگ'],
  packBad: ['damaged', 'phata', 'phati', 'torn', 'geela', 'wet', 'ganda', 'dirty', 'crushed', 'loose packing', 'kharab'],
  value: ['price', 'qeemat', 'keemat', 'mehnga', 'mehenga', 'sasta', 'worth', 'value', 'paisa', 'paise', 'paisay', 'expensive'],
  service: ['response', 'reply', 'behaviour', 'behavior', 'rawaiya', 'seller', 'owner', 'service', 'baat', 'jawab', 'cooperative', 'helpful'],
  wrong: ['galat', 'wrong', 'dusra', 'doosra', 'different item', 'koi aur', 'mix up', 'غلط'],
  pos: ['acha', 'achi', 'acchi', 'accha', 'achha', 'zabardast', 'kamaal', 'kamal', 'behtareen', 'best', 'good', 'great', 'excellent', 'amazing', 'love', 'loved', 'beautiful', 'khoobsurat', 'pyara', 'pyari', 'perfect', 'nice', 'soft', 'mulaim', 'satisfied', 'shukriya', 'thanks', 'recommend', 'same', 'wesa hi', 'waisa hi', 'exact', 'اچھا', 'اچھی', 'زبردست'],
  neg: ['nahi', 'nhi', 'not', 'bura', 'buri', 'bekar', 'bakwas', 'worst', 'bad', 'poor', 'masla', 'problem', 'issue', 'disappointed', 'mayoos', 'kharab', 'ghatiya', 'fazool', 'never', 'برا', 'خراب', 'نہیں'],
};

export function detectLanguage(text) {
  const s = String(text || '');
  if (/[؀-ۿ]/.test(s)) return 'urdu';
  const t = norm(s);
  const roman = ['hai', 'hain', 'tha', 'thi', 'nahi', 'nhi', 'bohat', 'bohot', 'buhat', 'lekin', 'magar', 'achi', 'acha', 'mein', 'mai', 'ka', 'ki', 'ko', 'aur', 'bhi', 'kar', 'diya', 'wala'];
  const hits = roman.filter((w) => t.includes(` ${w} `)).length;
  return hits >= 2 ? 'roman_urdu' : 'english';
}

// Split "X achi hai lekin Y tight hai" into clauses so each aspect gets its own polarity.
const splitClauses = (text) =>
  String(text || '')
    .split(/\b(?:lekin|magar|but|however|par|pr|although|though|while)\b|[.!?;\n]|،|۔|لیکن|مگر/i)
    .map((raw) => {
      const c = new String(norm(raw));
      c.raw = raw.trim();
      return c;
    })
    .filter((c) => c.trim().length > 1);

function clausePolarity(c) {
  const p = has(c, W.pos);
  const n = has(c, W.neg);
  if (n && !p) return 'neg';
  if (p && !n) return 'pos';
  if (p && n) return c.includes(' nahi ') || c.includes(' not ') || c.includes(' nhi ') ? 'neg' : 'pos';
  return null;
}

export function analyseRules(text, rating = 3) {
  const aspects = [];
  let fit = null;
  const add = (aspect, polarity, quote) => {
    if (!aspects.find((a) => a.aspect === aspect)) aspects.push({ aspect, polarity, quote: String(quote.raw || quote).trim().replace(/^[,\s]+|[,\s]+$/g, '').slice(0, 120) });
  };
  const fallbackPol = rating >= 4 ? 'pos' : rating <= 2 ? 'neg' : null;
  for (const cs of splitClauses(text)) {
    const c = cs;
    const pol = clausePolarity(c);
    // Fit
    if (has(c, W.trueFit)) {
      fit = 'true';
      add('fit', 'pos', c);
    } else if (has(c, W.tight) && (has(c, W.fitWord) || has(c, ['bohat', 'thori', 'thora', 'zyada', 'too', 'very', 'thoda']) || c.includes(' tight '))) {
      fit = 'tight';
      add('fit', 'neg', c);
    } else if (has(c, W.loose) && !c.includes('loose thread') && (has(c, W.fitWord) || c.includes(' loose ') || c.includes(' dheela ') || c.includes(' dhila '))) {
      fit = 'loose';
      add('fit', 'neg', c);
    } else if (has(c, W.fitWord) && pol) {
      add('fit', pol, c);
      if (pol === 'pos') fit ??= 'true';
    }
    // Colour vs photo
    if (has(c, W.colour) || (has(c, W.photo) && has(c, W.colourBad))) {
      const bad = has(c, W.colourBad) && !has(c, ['same', 'wesa hi', 'waisa hi', 'exact', 'bilkul wesa']);
      add('colour', bad ? 'neg' : pol || fallbackPol || 'pos', c);
    }
    if (has(c, W.wrong)) add('wrong_item', 'neg', c);
    if (has(c, W.stitching)) add('stitching', has(c, W.stitchBad) ? 'neg' : pol || fallbackPol || 'pos', c);
    if (has(c, W.design)) add('design', has(c, W.stitchBad) || pol === 'neg' ? 'neg' : pol || 'pos', c);
    if (has(c, W.fabric) || (c.includes(' quality ') && !has(c, W.stitching))) add('fabric', has(c, W.fabricBad) ? 'neg' : pol || fallbackPol || 'pos', c);
    if (has(c, W.late)) add('delivery', 'neg', c);
    else if (has(c, W.fast) || (has(c, W.delivery) && pol)) add('delivery', has(c, W.fast) ? 'pos' : pol, c);
    if (has(c, W.packaging)) add('packaging', has(c, W.packBad) ? 'neg' : pol || 'pos', c);
    if (has(c, W.value)) add('value', has(c, ['mehnga', 'mehenga', 'expensive', 'zyada']) || pol === 'neg' ? 'neg' : 'pos', c);
    if (has(c, W.service)) add('service', pol || fallbackPol || 'pos', c);
  }
  const negCount = aspects.filter((a) => a.polarity === 'neg').length;
  const posCount = aspects.filter((a) => a.polarity === 'pos').length;
  let sentiment = rating >= 4 ? 'positive' : rating <= 2 ? 'negative' : 'neutral';
  if (rating === 3) sentiment = negCount > posCount ? 'negative' : posCount > negCount ? 'positive' : 'neutral';
  if (rating >= 4 && negCount > 0) sentiment = 'mixed';
  const summary = aspects.length
    ? aspects.map((a) => `${a.polarity === 'neg' ? '−' : '+'} ${a.aspect.replace('_', ' ')}${a.aspect === 'fit' && fit && fit !== 'true' ? ` (${fit})` : ''}`).join(', ')
    : 'General comment';
  return { sentiment, language: detectLanguage(text), aspects, fit, summary, source: 'rules' };
}

// Extract checkable promises from a product listing.
export function claimsRules(listing) {
  const t = norm(listing);
  const out = [];
  const take = (aspect, re) => {
    const m = String(listing).match(re);
    if (m) out.push({ aspect, claim: m[0].trim().replace(/[.,;]$/, '') });
  };
  take('fit', /[^.]*\b(fit|true to size|size chart|regular|relaxed|slim)\b[^.]*/i);
  take('colour', /[^.]*\b(colou?r|shade|as shown)\b[^.]*/i);
  take('fabric', /[^.]*\b(fabric|cotton|silk|lawn|chiffon|karandi|khaddar|linen|wool|blend)\b[^.]*/i);
  take('design', /[^.]*\b(embroider\w*|print\w*|tilla|kadhai|motif)\b[^.]*/i);
  take('delivery', /[^.]*\b(deliver\w*|dispatch\w*|ships?)\b[^.]*/i);
  if (!out.length && t.trim()) out.push({ aspect: 'design', claim: String(listing).split('.')[0] });
  return out;
}

// ---------- Message templates (Roman Urdu, owner approves before sending) ----------
export const templates = {
  invite: ({ buyer, product, link }) =>
    `Assalam o Alaikum ${buyer}! Umeed hai aap ko apna ${product} mil gaya hoga. Kya aap 1 minute mein apna asli tajurba share karengi/karenge? Achi ya buri, har baat hamare liye zaroori hai.\n${link}`,
  shield: ({ buyer, product, size, issue }) =>
    `Assalam o Alaikum ${buyer}! Aap ne ${product} ka size ${size} select kiya hai. Is size ke kuch pichlay buyers ne ${issue} report kiya tha. Dispatch se pehle kya aap apni chest aur length ki measurement confirm kar dengi/denge? Hum aap ko sahi size bhejna chahte hain.`,
  reply: ({ buyer, action }) =>
    `${buyer}, aap ka feedback dene ka shukriya aur takleef ke liye maazrat. ${action} Hum is masle ko aagay ke orders mein bhi theek kar rahe hain.`,
  followup: ({ buyer, link }) =>
    `Assalam o Alaikum ${buyer}! Hum ne aap ke order ka masla hal karne ki koshish ki thi. Kya ab aap ka masla hal ho gaya? Bas ek click mein batayein:\n${link}`,
};

export const ACTION_LINES = {
  exchange: 'Hum aap ko free size exchange de rahe hain, rider kal parcel pick kar lega.',
  refund: 'Hum aap ko poora refund kar rahe hain.',
  partial_refund: 'Hum aap ko 20% refund / agle order par voucher de rahe hain.',
  repair: 'Hum free alteration / repair kar ke wapas bhej denge.',
  explanation: 'Hum ne aap ki baat note kar li hai.',
};

export function proposeRules(review) {
  const neg = (review.analysis?.aspects || []).filter((a) => a.polarity === 'neg').map((a) => a.aspect);
  let action = 'explanation';
  if (neg.includes('wrong_item')) action = 'exchange';
  else if (neg.includes('fit')) action = 'exchange';
  else if (neg.includes('stitching') || neg.includes('design')) action = 'repair';
  else if (neg.includes('colour') || neg.includes('fabric')) action = review.rating <= 2 ? 'refund' : 'partial_refund';
  else if (neg.includes('delivery') || neg.includes('packaging')) action = 'partial_refund';
  return { action, reason: neg.length ? `Buyer reported: ${neg.join(', ').replace('_', ' ')}` : 'Low rating without a specific issue' };
}
