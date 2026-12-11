import crypto from 'node:crypto';
import { getStore } from '../store.js';
import { LABELS } from './catalog.js';

export const uid = (p = '') => `${p}${crypto.randomBytes(5).toString('hex')}`;
export const token = () => crypto.randomBytes(9).toString('base64url');
export const nowIso = () => new Date().toISOString();

export async function loadAll() {
  const s = getStore();
  const [products, orders, reviews, cases, issues, drafts, messages] = await Promise.all(
    ['products', 'orders', 'reviews', 'cases', 'issues', 'drafts', 'messages'].map((c) => s.list(c))
  );
  return { products, orders, reviews, cases, issues, drafts, messages };
}

export async function getSettings() {
  return (await getStore().get('settings', 'shop')) || { id: 'shop' };
}
export async function saveSettings(patch) {
  const s = { ...(await getSettings()), ...patch, id: 'shop' };
  await getStore().put('settings', s);
  return s;
}

export async function logActivity(text, kind = 'info') {
  await getStore().put('activity', { id: `${Date.now()}-${uid()}`, at: nowIso(), text, kind });
}

export const firstName = (name) => String(name || 'Customer').split(' ')[0];
// Public display: first name + last initial + city. Never the phone.
export const publicName = (buyer) => {
  const [f, l] = String(buyer?.name || 'Buyer').split(' ');
  return `${f}${l ? ` ${l[0]}.` : ''}${buyer?.city ? ` · ${buyer.city}` : ''}`;
};
export const maskPhone = (p) => (p ? `${String(p).slice(0, 6)}•••${String(p).slice(-2)}` : '');

export function addEvent(order, type, text, source = 'seller', extra = {}) {
  order.timeline ??= [];
  order.timeline.push({ type, at: nowIso(), source, text, ...extra });
}

// Verification labels are computed from records every time, never typed in by anyone.
export function labelsFor(review, order) {
  if (!order) return ['unverified'];
  const labels = ['order_linked'];
  if (review.via === 'invite' && review.buyerConfirmed) labels.push('buyer_confirmed');
  if (order.delivery && ['courier', 'buyer'].includes(order.delivery.source)) labels.push('delivery_confirmed');
  if (order.packing?.photo || review.photo) labels.push('evidence_backed');
  return labels;
}
export const labelInfo = (ids) => ids.map((id) => ({ id, ...LABELS[id] }));

// Queue a message for the owner to approve. Nothing reaches a customer without approval.
export async function queueDraft({ type, orderId, caseId = null, to, toName, text, link = null, source = 'template', meta = {} }) {
  const d = { id: uid('d_'), type, orderId, caseId, to, toName, text, link, source, meta, status: 'pending', createdAt: nowIso() };
  await getStore().put('drafts', d);
  return d;
}
