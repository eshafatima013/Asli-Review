// Browser storage for the static (GitHub Pages) demo: same interface as the
// backend FileStore, kept in localStorage so each visitor gets their own copy.
const COLLECTIONS = ['settings', 'products', 'orders', 'reviews', 'cases', 'issues', 'drafts', 'messages', 'activity'];
const KEY = 'aslireview-demo-db-v2';

class BrowserStore {
  constructor() {
    this.data = null;
    this.timer = null;
    // Another tab (e.g. the buyer's review link) changed the data: reload it.
    if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) this.data = null; });
  }
  _load() {
    if (this.data) return;
    try { this.data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { this.data = {}; }
    for (const c of COLLECTIONS) this.data[c] ??= {};
  }
  _save() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { console.warn('Demo data not saved', e); }
    }, 50);
  }
  async list(coll) { this._load(); return Object.values(this.data[coll] || {}).map((x) => structuredClone(x)); }
  async get(coll, id) { this._load(); const v = this.data[coll]?.[id]; return v ? structuredClone(v) : null; }
  async put(coll, item) { this._load(); this.data[coll][item.id] = structuredClone(item); this._save(); return item; }
  async del(coll, id) { this._load(); delete this.data[coll][id]; this._save(); }
  async clear() { this.data = {}; for (const c of COLLECTIONS) this.data[c] = {}; this._save(); }
  kind() { return 'browser (demo)'; }
}

let store;
export function getStore() { return (store ??= new BrowserStore()); }
export async function putMany(coll, items) { const s = getStore(); for (const it of items) await s.put(coll, it); }
