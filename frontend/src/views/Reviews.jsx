import React, { useState } from 'react';
import { api, fmtDate } from '../api.js';
import { Section, Stars, Labels, Aspects, Src, Modal, CaseChip, Empty } from '../ui.jsx';

export default function Reviews({ state, act, openOrder }) {
  const [f, setF] = useState('all');
  const [prod, setProd] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const L = state.meta.labels;
  const rows = state.reviews.filter(
    (r) =>
      (!prod || r.productId === prod) &&
      (f === 'all' || (f === 'complaints' && r.rating <= 3) || (f === 'confirmed' && r.labels.includes('buyer_confirmed')) || (f === 'unlinked' && r.labels.includes('unverified')) || (f === 'seller' && r.via === 'seller_entry'))
  );
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Reviews</h1>
          <p className="muted">Labels are computed from order records, never typed in. Hover a label to see what it proves and what it does not.</p>
        </div>
        <button className="btn" onClick={() => setAddOpen(true)}>+ Add review from chat</button>
      </div>
      <div className="row between wrap gap">
        <div className="tabs">
          {[['all', 'All'], ['complaints', '≤3★'], ['confirmed', 'Buyer-confirmed'], ['seller', 'Seller-entered'], ['unlinked', 'Not order-linked']].map(([k, l]) => (
            <button key={k} className={f === k ? 'active' : ''} onClick={() => setF(k)}>{l}</button>
          ))}
        </div>
        <select className="search" value={prod} onChange={(e) => setProd(e.target.value)}>
          <option value="">All products</option>
          {state.products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>
      <div className="label-legend">
        {Object.entries(L).map(([k, v]) => (
          <div key={k}><Labels labels={[k]} info={L} small /> <span className="tiny">{v.means} <span className="muted">Not proof: {v.notProof}</span></span></div>
        ))}
      </div>
      {!rows.length && <Empty>No reviews match.</Empty>}
      <div className="reviews">
        {rows.map((r) => {
          const c = state.cases.find((x) => x.id === r.caseId);
          const p = state.products.find((x) => x.id === r.productId);
          return (
            <Section key={r.id} className="review-tile">
              <div className="row between">
                <span><Stars n={r.rating} /> <b>{r.displayName}</b></span>
                <span className="tiny muted">{r.id} · {fmtDate(r.createdAt)}</span>
              </div>
              <div className="tiny muted">{p?.title || 'Unknown product'}{r.variant ? ` · size ${r.variant.size}` : ''} · {r.orderId ? <a onClick={() => openOrder(r.orderId)} style={{ cursor: 'pointer' }}>{r.orderId}</a> : `claimed order ${r.claimedOrderId || '—'} (not found)`} · {r.channel}</div>
              <div className="row gap">
                <p className="quote grow">“{r.text}”</p>
                {r.photoUrl && <img className="thumb" src={r.photoUrl} alt="Buyer" />}
              </div>
              <Labels labels={r.labels} info={L} small />
              <div className="analysis">
                <div className="row between"><span className="tiny"><b>AI reading</b> · {r.analysis?.language?.replace('_', ' ')} · {r.analysis?.sentiment}{r.analysis?.fit ? ` · fit: ${r.analysis.fit}` : ''}</span><Src source={r.analysis?.source} /></div>
                <Aspects aspects={r.analysis?.aspects} names={state.meta.aspects} />
              </div>
              {r.visual && <div className={`visual v-${r.visual.verdict}`}><b>Visual check:</b> {r.visual.verdict.replace('_', ' ')} · {r.visual.notes} <Src source={r.visual.source} /></div>}
              {r.sellerResponse && <div className="seller-resp"><b>Seller reply:</b> {r.sellerResponse.text}</div>}
              {r.reported && <div className="tiny warn-text">Reported for moderation ({r.reported.reason}). Still visible until a moderator decides.</div>}
              <div className="row gap wrap tile-actions">
                {c && <CaseChip status={c.status} names={state.meta.caseStates} />}
                <button className="btn ghost sm" onClick={() => act(() => api(`/reviews/${r.id}/reanalyse`, { method: 'POST' }), 'Re-analysed')}>Re-analyse</button>
                {r.photoUrl && <button className="btn ghost sm" onClick={() => act(() => api(`/reviews/${r.id}/visual`, { method: 'POST' }), 'Visual check done')}>Compare photo with listing</button>}
                {!r.reported && <button className="btn ghost sm" title="There is no delete button. Reporting sends abusive content to moderation; the review stays visible." onClick={() => window.confirm('Report this review as abusive? It stays visible until moderated. Negative but honest reviews cannot be removed.') && act(() => api(`/reviews/${r.id}/report`, { method: 'POST', body: { reason: 'Abusive language' } }), 'Reported')}>Report abuse</button>}
              </div>
            </Section>
          );
        })}
      </div>
      {addOpen && <AddReview state={state} act={act} onClose={() => setAddOpen(false)} />}
    </div>
  );
}

function AddReview({ state, act, onClose }) {
  const [f, setF] = useState({ orderId: '', rating: 4, text: '', channel: 'WhatsApp message', buyerName: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const order = state.orders.find((o) => o.id === f.orderId.trim().toUpperCase());
  return (
    <Modal onClose={onClose}>
      <h2>Add a review from WhatsApp / Instagram</h2>
      <p className="muted">Paste feedback a buyer sent you in chat. With a valid order ID it becomes <b>order-linked</b> (but not buyer-confirmed). Without one it stays <b>not order-linked</b> and is excluded from your verified rating.</p>
      <div className="form">
        <label>Order ID (optional)<input value={f.orderId} onChange={set('orderId')} placeholder="ZQ-1012" /></label>
        <label>Channel<select value={f.channel} onChange={set('channel')}><option>WhatsApp message</option><option>Instagram DM screenshot</option><option>Instagram comment</option><option>Phone call</option></select></label>
        <label>Rating<select value={f.rating} onChange={set('rating')}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}★</option>)}</select></label>
        {!order && <label>Buyer first name<input value={f.buyerName} onChange={set('buyerName')} /></label>}
      </div>
      <p className="tiny">{f.orderId ? (order ? (order.reviewId ? `⚠ ${order.id} already has a review` : `✓ Matches ${order.id} (${order.buyer.name}, ${order.productTitle})`) : '✗ No order with this ID: will be saved as not order-linked') : ''}</p>
      <textarea rows={4} placeholder="e.g. Shawl bohat garam hai, lekin delivery 6 din mein hui" value={f.text} onChange={set('text')} style={{ width: '100%' }} />
      <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn" disabled={!f.text.trim()} onClick={async () => (await act(() => api('/reviews', { method: 'POST', body: f }), 'Review saved and analysed')) && onClose()}>Save</button>
      </div>
    </Modal>
  );
}
