import React, { useMemo, useState } from 'react';
import { api, fmtDate, rs, STATUS } from '../api.js';
import { Section, Modal, toast } from '../ui.jsx';

export default function Orders({ state, openOrder, act }) {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const rows = useMemo(
    () =>
      state.orders.filter((o) => (tab === 'all' || o.status === tab || (tab === 'flagged' && o.shield)) && (!q || `${o.id} ${o.buyer.name} ${o.productTitle} ${o.buyer.city}`.toLowerCase().includes(q.toLowerCase()))),
    [state.orders, tab, q]
  );
  const count = (s) => state.orders.filter((o) => (s === 'flagged' ? o.shield : o.status === s)).length;
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Orders · AsliProof</h1>
          <p className="muted">Each order keeps its own evidence chain: what the buyer was shown, packing photo, delivery source, review and resolution.</p>
        </div>
        <div className="row gap">
          <button className="btn ghost" onClick={() => setImportOpen(true)}>Import CSV</button>
          <button className="btn" onClick={() => setNewOpen(true)}>+ New order</button>
        </div>
      </div>
      <div className="row between wrap gap">
        <div className="tabs">
          {['all', 'placed', 'packed', 'dispatched', 'delivered', 'flagged'].map((s) => (
            <button key={s} className={tab === s ? 'active' : ''} onClick={() => setTab(s)}>
              {s === 'all' ? 'All' : s === 'flagged' ? '⚠ CODShield' : STATUS[s]} <span className="muted">{s === 'all' ? state.orders.length : count(s)}</span>
            </button>
          ))}
        </div>
        <input className="search" placeholder="Search order, buyer, product…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Section className="table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Buyer</th>
              <th>Product</th>
              <th>Batch</th>
              <th>Status</th>
              <th>Evidence</th>
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const r = state.reviews.find((x) => x.id === o.reviewId);
              return (
                <tr key={o.id} onClick={() => openOrder(o.id)}>
                  <td>
                    <b>{o.id}</b>
                    <div className="tiny muted">{fmtDate(o.createdAt)} · {o.payment}</div>
                  </td>
                  <td>
                    {o.buyer.name}
                    <div className="tiny muted">{o.buyer.city}</div>
                  </td>
                  <td>
                    {o.productTitle}
                    <div className="tiny muted">Size {o.variant.size} · {rs(o.amount)}</div>
                  </td>
                  <td className="tiny">{o.batch}</td>
                  <td>
                    <span className={`chip st-${o.status}`}>{STATUS[o.status]}</span>
                    {o.shield && <span className={`chip ${o.shield.status === 'pending' ? 'neg' : 'pos'}`} title={o.shield.summary}>⚠ CODShield</span>}
                  </td>
                  <td className="ev">
                    <span title="Listing snapshot" className="on">▦</span>
                    <span title="Packing photo" className={o.packing ? 'on' : ''}>📷</span>
                    <span title={o.delivery ? `Delivery: ${o.delivery.source}` : 'Not delivered'} className={o.delivery ? (o.delivery.source === 'seller' ? 'half' : 'on') : ''}>🚚</span>
                    <span title={o.invite?.sentAt ? 'Invited' : o.invite ? 'Invite waiting for approval' : 'Not invited'} className={o.invite?.sentAt ? 'on' : o.invite ? 'half' : ''}>✉</span>
                  </td>
                  <td>{r ? <span className={`chip ${r.rating <= 3 ? 'neg' : 'pos'}`}>{r.rating}★</span> : <span className="muted tiny">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
      {newOpen && <NewOrder state={state} act={act} openOrder={openOrder} onClose={() => setNewOpen(false)} />}
      {importOpen && <ImportCsv act={act} onClose={() => setImportOpen(false)} />}
    </div>
  );
}

function NewOrder({ state, act, onClose, openOrder }) {
  const [f, setF] = useState({ productId: 'K12', size: 'M', buyerName: 'Sana Mirza', phone: '+92300 5550123', city: 'Lahore', payment: 'COD' });
  const p = state.products.find((x) => x.id === f.productId);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    const o = await act(() => api('/orders', { method: 'POST', body: f }));
    if (!o) return;
    onClose();
    if (o.shield) toast(`⚠ CODShield: ${o.shield.summary}. Size-check message is waiting for your approval.`, 'warn');
    else toast(`Order ${o.id} created`);
    openOrder(o.id);
  };
  return (
    <Modal onClose={onClose}>
      <h2>New order</h2>
      <p className="muted">From a WhatsApp or Instagram DM. The listing the buyer saw is saved with the order.</p>
      <div className="form">
        <label>Product<select value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value, size: state.products.find((x) => x.id === e.target.value).sizes[0] })}>
          {state.products.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.title}</option>)}
        </select></label>
        <label>Size<select value={f.size} onChange={set('size')}>{p.sizes.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Buyer name (made-up for demo)<input value={f.buyerName} onChange={set('buyerName')} /></label>
        <label>Phone (private, never shown publicly)<input value={f.phone} onChange={set('phone')} /></label>
        <label>City<input value={f.city} onChange={set('city')} /></label>
        <label>Payment<select value={f.payment} onChange={set('payment')}><option>COD</option><option>Prepaid</option></select></label>
      </div>
      <p className="tiny muted">Batch: {p.currentBatch} · Listing v{p.version}</p>
      <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn" onClick={submit}>Create order</button>
      </div>
    </Modal>
  );
}

function ImportCsv({ act, onClose }) {
  const [csv, setCsv] = useState('product,size,name,phone,city,payment\nK12,M,Areeba Saleem,+923005550201,Karachi,COD\nL07,Unstitched,Mehak Arif,+923005550202,Multan,Prepaid\nF02,2-3Y,Sumbal Javed,+923005550203,Lahore,COD');
  return (
    <Modal onClose={onClose}>
      <h2>Import orders (CSV)</h2>
      <p className="muted">Paste rows from your order spreadsheet. Columns: product (SKU), size, name, phone, city, payment. Sample rows are made-up.</p>
      <textarea className="code" rows={8} value={csv} onChange={(e) => setCsv(e.target.value)} />
      <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn" onClick={async () => { const r = await act(() => api('/orders/import', { method: 'POST', body: { csv } })); if (r) { toast(`Imported ${r.imported} orders`); onClose(); } }}>Import</button>
      </div>
    </Modal>
  );
}
