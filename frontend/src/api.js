export const STATIC = !!import.meta.env.VITE_STATIC;
export async function api(path, { method = 'GET', body } = {}) {
  if (import.meta.env.VITE_STATIC) {
    // Static demo: run the backend router right here in the browser.
    globalThis.Buffer ??= {
      from: (str) => ({ toString: () => btoa(String.fromCharCode(...new TextEncoder().encode(String(str)))) }),
    };
    const { handle } = await import('../../backend/src/router.js');
    const [p, qs] = path.split('?');
    const r = await handle({ method, path: `/api${p}`, query: Object.fromEntries(new URLSearchParams(qs || '')), body: body ? JSON.parse(JSON.stringify(body)) : {} });
    if (r.status >= 400) throw new Error(r.body?.error || `Request failed (${r.status})`);
    return r.body;
  }
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const PK = { timeZone: 'Asia/Karachi' };
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...PK }) : '—');
export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...PK }) : '');
export function ago(iso) {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
export const rs = (n) => `Rs ${Number(n || 0).toLocaleString('en-PK')}`;
export const fullLink = (path) => (path ? `${window.location.origin}${window.location.pathname.replace(/\/$/, '')}${path.replace(/^\//, '/')}` : '');
export const withLink = (text, link) => String(text || '').replace('{link}', link ? fullLink(link) : '');

export const STATUS = { placed: 'Placed', packed: 'Packed', dispatched: 'Dispatched', delivered: 'Delivered', returned: 'Returned' };
export const SOURCE = { seller: 'Seller', courier: 'Courier', buyer: 'Buyer', system: 'System', ai: 'AI' };
export const DRAFT_TYPE = { invite: 'Review invitation', codshield: 'CODShield size check', reply: 'Resolution reply', followup: 'Follow-up: resolved?' };

// Shrink a photo in the browser before upload (keeps Lambda payloads small).
export function resizeImage(file, max = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
