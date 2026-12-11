// AI layer. Uses Claude on Amazon Bedrock when AWS credentials are available and
// falls back to the offline rules engine, so the demo never breaks.
// Rule: AI interprets text and drafts messages; code does IDs, counts and labels.
import { analyseRules, claimsRules, proposeRules, ACTION_LINES, templates } from './rules.js';
import { ASPECTS, ACTIONS } from '../domain/catalog.js';

const MODEL = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-opus-5-5';
const REGION = process.env.BEDROCK_REGION || process.env.AWS_REGION || 'us-east-1';
const TIMEOUT_MS = +(process.env.BEDROCK_TIMEOUT_MS || 20000);

const state = { client: null, lastError: null, lastOkAt: null, disabledUntil: 0, calls: 0 };

function bedrockConfigured() {
  if (process.env.AI_MODE === 'offline') return false;
  if (process.env.AI_MODE === 'bedrock') return true;
  return !!(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_BEARER_TOKEN_BEDROCK || process.env.AWS_ACCESS_KEY_ID || process.env.AWS_PROFILE);
}

export function aiStatus() {
  const configured = bedrockConfigured();
  return {
    mode: configured && Date.now() > state.disabledUntil ? 'bedrock' : 'offline',
    configured,
    model: configured ? MODEL : null,
    region: configured ? REGION : null,
    lastError: state.lastError,
    lastOkAt: state.lastOkAt,
    calls: state.calls,
  };
}

async function client() {
  if (state.client) return state.client;
  const { AnthropicBedrockMantle } = await import('@anthropic-ai/bedrock-sdk');
  state.client = new AnthropicBedrockMantle({ awsRegion: REGION, maxRetries: 1, timeout: TIMEOUT_MS });
  return state.client;
}

async function callClaude(system, content, maxTokens = 1500) {
  if (!bedrockConfigured() || Date.now() < state.disabledUntil) return null;
  try {
    const c = await client();
    state.calls++;
    const res = await c.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      output_config: { effort: 'low' },
      system,
      messages: [{ role: 'user', content }],
    });
    if (res.stop_reason === 'refusal') throw new Error('Model declined the request');
    const text = res.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('');
    state.lastOkAt = new Date().toISOString();
    state.lastError = null;
    return text;
  } catch (e) {
    state.lastError = `${e?.name || 'Error'}: ${String(e?.message || e).slice(0, 300)}`;
    state.disabledUntil = Date.now() + 60_000; // back off so a missing permission doesn't slow every call
    console.error('[bedrock]', state.lastError);
    return null;
  }
}

function parseJson(text) {
  if (!text) return null;
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  if (s < 0 || e < s) return null;
  try {
    return JSON.parse(text.slice(s, e + 1));
  } catch {
    return null;
  }
}

const ASPECT_KEYS = Object.keys(ASPECTS);

// ---------- 1. Review understanding (Roman Urdu / Urdu / English) ----------
const REVIEW_SYSTEM = `You analyse one customer review for a small Pakistani online clothing seller. Reviews are in Roman Urdu, Urdu script or English, often mixed and informal.
Return ONLY JSON:
{"sentiment":"positive"|"mixed"|"neutral"|"negative",
 "language":"roman_urdu"|"urdu"|"english",
 "aspects":[{"aspect": one of ${JSON.stringify(ASPECT_KEYS)}, "polarity":"pos"|"neg", "quote": short exact phrase from the review}],
 "fit":"tight"|"loose"|"true"|null,
 "summary": one short English sentence}
Only include aspects the review actually mentions. "colour" means the colour looked different from the listing photo (or matched it). "fit" covers size, tightness, length. Do not guess.`;

export async function analyseReview(text, rating, product) {
  const base = analyseRules(text, rating);
  if (!text || text.trim().length < 3) return base;
  const out = parseJson(await callClaude(REVIEW_SYSTEM, JSON.stringify({ product: product?.title, rating, review: text }), 700));
  if (!out || !Array.isArray(out.aspects)) return base;
  const aspects = out.aspects
    .filter((a) => ASPECT_KEYS.includes(a?.aspect) && ['pos', 'neg'].includes(a?.polarity))
    .map((a) => ({ aspect: a.aspect, polarity: a.polarity, quote: String(a.quote || '').slice(0, 120) }))
    .filter((a, i, arr) => arr.findIndex((b) => b.aspect === a.aspect) === i);
  return {
    sentiment: ['positive', 'mixed', 'neutral', 'negative'].includes(out.sentiment) ? out.sentiment : base.sentiment,
    language: ['roman_urdu', 'urdu', 'english'].includes(out.language) ? out.language : base.language,
    aspects,
    fit: ['tight', 'loose', 'true'].includes(out.fit) ? out.fit : aspects.some((a) => a.aspect === 'fit') ? base.fit : null,
    summary: typeof out.summary === 'string' ? out.summary.slice(0, 200) : base.summary,
    source: 'bedrock',
  };
}

// ---------- 2. Listing claims (ExpectationGap) ----------
const CLAIMS_SYSTEM = `Extract the checkable promises from a clothing product listing. Return ONLY JSON: {"claims":[{"aspect": one of ${JSON.stringify(ASPECT_KEYS)}, "claim": short quote or paraphrase}]}. Max 6 claims.`;

export async function extractClaims(listingText) {
  const base = claimsRules(listingText);
  const out = parseJson(await callClaude(CLAIMS_SYSTEM, listingText, 500));
  if (!out || !Array.isArray(out.claims)) return { claims: base, source: 'rules' };
  const claims = out.claims.filter((c) => ASPECT_KEYS.includes(c?.aspect) && typeof c.claim === 'string').slice(0, 6);
  return claims.length ? { claims, source: 'bedrock' } : { claims: base, source: 'rules' };
}

// ---------- 3. Suggested listing fix for a recurring signal ----------
const FIX_SYSTEM = `You help a small Pakistani clothing seller fix a recurring gap between their listing and what verified buyers report. You get the listing, the signal (counts are computed by code and are correct) and example review quotes.
Return ONLY JSON: {"explanation": max 35 words, plain English, use "possible"/"recurring signal" not verdicts, "listingAddition": one or two sentences the seller could ADD to the listing (English), "opsFix": one practical step for packing/quality/staff (max 20 words)}`;

export async function suggestFix(product, signal, fallback) {
  const out = parseJson(
    await callClaude(FIX_SYSTEM, JSON.stringify({ listing: product.listing, product: product.title, signal: { aspect: signal.aspect, direction: signal.direction, variant: signal.variant, count: signal.count, of: signal.n }, examples: signal.examples.map((e) => e.quote) }), 600)
  );
  if (out && typeof out.listingAddition === 'string') return { explanation: String(out.explanation || fallback.explanation), listingAddition: out.listingAddition, opsFix: String(out.opsFix || fallback.opsFix), source: 'bedrock' };
  return { ...fallback, source: 'rules' };
}

// ---------- 4. Message drafting (owner approves every message) ----------
const MSG_SYSTEM = `You write short WhatsApp messages for a small Pakistani online clothing boutique. Polite, warm, brief. Rewrite the draft in the requested language (roman_urdu = Urdu in Latin letters, urdu = Urdu script, english = simple English). Keep every fact, size and offer EXACTLY, and keep the placeholder {link} unchanged if present. Never add discounts, promises or claims that are not in the draft. Max 70 words. Return only the message text.`;

export async function polish(draft, language = 'roman_urdu') {
  const out = await callClaude(MSG_SYSTEM, JSON.stringify({ language, draft }), 500);
  if (!out || out.length < 10) return { text: draft, source: 'template' };
  // Keep the {link} placeholder even if the model dropped it.
  const text = draft.includes('{link}') && !out.includes('{link}') ? `${out.trim()}\n{link}` : out.trim();
  return { text, source: 'bedrock' };
}

// ---------- 5. ResolutionLoop proposal ----------
const RESOLVE_SYSTEM = `You help a small Pakistani clothing seller handle a complaint from a verified buyer. Suggest ONE next step and draft a public reply.
Return ONLY JSON: {"action": one of ${JSON.stringify(Object.keys(ACTIONS))}, "reason": max 20 words, "reply": public seller reply in the buyer's language, max 60 words, apologetic, specific, no blame, no promises beyond the chosen action}.
Never suggest hiding or removing the review. The owner will approve or edit.`;

export async function proposeResolution(review, product, buyerFirst) {
  const base = proposeRules(review);
  const fallbackReply = templates.reply({ buyer: buyerFirst, action: ACTION_LINES[base.action] });
  const out = parseJson(await callClaude(RESOLVE_SYSTEM, JSON.stringify({ product: product?.title, rating: review.rating, review: review.text, language: review.analysis?.language, buyerFirstName: buyerFirst }), 600));
  if (out && ACTIONS[out.action] && typeof out.reply === 'string') return { action: out.action, reason: String(out.reason || ''), reply: out.reply.trim(), source: 'bedrock' };
  return { ...base, reply: fallbackReply, source: 'rules' };
}

// ---------- 6. Owner brief ----------
const BRIEF_SYSTEM = `You are the customer-experience analyst for a small Pakistani online clothing boutique. You get JSON with verified review stats, ExpectationGap signals, BatchWatch alerts, open complaint cases, invitation coverage and pending approvals. All numbers were computed by code.
Write a short brief for the owner in simple English. Return ONLY JSON: {"headline": max 14 words, "actions":[{"title": max 10 words, "why": max 30 words, "type":"product"|"quality"|"customer"|"trust"|"growth"}] (3 to 5, most important first)}.
Use only facts from the data. Say "possible" or "recurring signal" for patterns. Cite counts like "6 of 9".`;

export async function brief(data, fallback) {
  const out = parseJson(await callClaude(BRIEF_SYSTEM, JSON.stringify(data), 1200));
  if (out && typeof out.headline === 'string' && Array.isArray(out.actions)) return { headline: out.headline, actions: out.actions.slice(0, 5), source: 'bedrock' };
  return { ...fallback, source: 'rules' };
}

// ---------- 7. Visual check: listing photo vs buyer photo ----------
const VISUAL_SYSTEM = `Compare a seller's listing photo (image 1) with a buyer's photo of what they received (image 2). Only describe broad visible features: colour family, pattern/print, embroidery placement, garment type. Lighting and camera differ, so be careful.
Return ONLY JSON: {"verdict":"looks_consistent"|"possible_mismatch"|"cannot_tell","notes": max 40 words}. Never say a photo is fake. Never judge fabric, comfort or authenticity.`;

export async function visualCheck(listingImg, buyerImg) {
  if (!bedrockConfigured()) return { verdict: 'cannot_tell', notes: 'Visual comparison needs Claude on Amazon Bedrock (AWS credentials). Offline mode does not compare images.', source: 'offline' };
  const img = (x) => ({ type: 'image', source: { type: 'base64', media_type: x.mediaType, data: x.base64 } });
  const out = parseJson(await callClaude(VISUAL_SYSTEM, [img(listingImg), img(buyerImg), { type: 'text', text: 'Image 1 = listing photo, image 2 = buyer photo. Return the JSON.' }], 400));
  if (out && ['looks_consistent', 'possible_mismatch', 'cannot_tell'].includes(out.verdict)) return { verdict: out.verdict, notes: String(out.notes || ''), source: 'bedrock' };
  return { verdict: 'cannot_tell', notes: state.lastError ? `Bedrock call failed: ${state.lastError}` : 'Model returned no usable answer.', source: 'error' };
}
