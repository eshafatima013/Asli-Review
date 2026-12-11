import React, { useState } from 'react';
import { api, fmtTime, rs, STATUS, SOURCE, fullLink, resizeImage } from '../api.js';
import { Modal, Stars, Labels, Aspects, CaseChip, toast } from '../ui.jsx';

const EV_ICON = { created: '🧾', listing_snapshot: '▦', packing_photo: '📷', packed: '📦', dispatched: '🚚', delivered: '✅', invite_queued: '✉', invite_sent: '✉', review: '★', case: '⟳', codshield: '⚠', note: '•' };

export default function OrderModal({ id, state, act, onClose, showPhone, go }) {
  const o = state.orders.find((x) => x.id === id);
  const [busy, setBusy] = useState(false);
  if (!o) return null;
  const r = state.reviews.find((x) => x.id === o.reviewId);
  const c = state.cases.find((x) => x.id === o.caseId);
  const p = state.products.find((x) => x.id === o.productId);
  const L = state.meta.labels;
  const run = async (fn, ok) => {
    setBusy(true);
    await act(fn, ok);
    setBusy(false);
  };
  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const photo = await resizeImage(file);
    run(() => api(`/orders/${o.id}/packing`, { method: 'POST', body: { photo } }), 'Packing photo attached');
  };
  const next = { placed: 'packed', packed: 'dispatched' }[o.status];
  const inviteLink = o.invite ? fullLink(`/#/r/${o.invite.token}`) : null;
  return (
    <Modal onClose={onClose} wide>
      <div className="modal-head">
        <div>
          <h2>{o.id} <span className={`chip st-${o.status}`}>{STATUS[o.status]}</span></h2>
          <p className="muted">{o.productTitle} · size {o.variant.size} · {rs(o.amount)} {o.payment} · batch {o.batch} · via {o.channel}</p>
        </div>
        <div className="buyer-box">
          <b>{o.buyer.name}</b>
          <span className="muted tiny">{o.buyer.phone.slice(0, 6)}•••{o.buyer.phone.slice(-2)} · {o.buyer.city}</span>
          <button className="btn ghost sm" onClick={() => showPhone(o.id)}>Buyer's WhatsApp (sim)</button>
        </div>
      </div>
      <div className="modal-grid">
        <div>
          <h4>AsliProof evidence timeline</h4>
          <ol className="timeline">
            {o.timeline.map((e, i) => (
              <li key={i} className={`ev-${e.type}`}>
                <span className="tl-ic">{EV_ICON[e.type] || '•'}</span>
                <div>
                  <div>{e.text}</div>
                  <div className="tiny muted">{fmtTime(e.at)} · source: <b>{SOURCE[e.source] || e.source}</b></div>
                </div>
              </li>
            ))}
          </ol>
          <div className="evidence-grid">
            <div>
              <h5>Listing the buyer saw (v{o.listingSnapshot.version})</h5>
              <img src={o.listingSnapshot.image} alt="Listing snapshot" />
              <p className="tiny">{o.listingSnapshot.text}</p>
              {p && p.version !== o.listingSnapshot.version && <p className="tiny warn-text">Listing is now v{p.version}. This order keeps v{o.listingSnapshot.version}.</p>}
            </div>
            <div>
              <h5>Packing photo</h5>
              {o.packing?.photoUrl ? <img src={o.packing.photoUrl} alt="Packing" /> : <div className="empty small">No packing photo</div>}
              <label className="btn ghost sm upload">
                {o.packing ? 'Replace' : 'Attach'} packing photo
                <input type="file" accept="image/*" capture="environment" onChange={upload} hidden />
              </label>
              <p className="tiny muted">A seller photo is supporting evidence, not independent proof of what was inside a sealed parcel.</p>
            </div>
          </div>
        </div>
        <div className="side">
          <h4>Next step</h4>
          {next && <button className="btn" disabled={busy} onClick={() => run(() => api(`/orders/${o.id}/status`, { method: 'POST', body: { status: next } }), `Marked ${next}`)}>Mark {STATUS[next].toLowerCase()}</button>}
          {['packed', 'dispatched'].includes(o.status) && (
            <div className="delivery-box">
              <p className="tiny muted">Record delivery and its source. Only courier or buyer confirmation earns the “Delivery-confirmed” label.</p>
              <div className="row gap wrap">
                <button className="btn sm" disabled={busy} onClick={() => run(() => api(`/orders/${o.id}/status`, { method: 'POST', body: { status: 'delivered', source: 'courier' } }), 'Delivered (courier event). Invitation drafted for approval.')}>🚚 Courier delivered (sim)</button>
                <button className="btn ghost sm" disabled={busy} onClick={() => run(() => api(`/orders/${o.id}/status`, { method: 'POST', body: { status: 'delivered', source: 'buyer' } }), 'Delivered (buyer confirmed)')}>Buyer confirmed</button>
                <button className="btn ghost sm" disabled={busy} onClick={() => run(() => api(`/orders/${o.id}/status`, { method: 'POST', body: { status: 'delivered', source: 'seller' } }), 'Delivered (seller update)')}>Seller update</button>
              </div>
            </div>
          )}
          {o.shield && (
            <div className={`shield ${o.shield.status}`}>
              <b>⚠ CODShield</b>
              <p>{o.shield.summary}.</p>
              <p className="tiny">Status: <b>{{ pending: 'size-check message waiting for your approval', sent: 'message sent, waiting for buyer', buyer_confirmed: 'buyer confirmed measurements', dismissed: 'dismissed by owner' }[o.shield.status]}</b></p>
              <div className="row gap wrap">
                {o.shield.status === 'pending' && <button className="btn sm" onClick={() => { onClose(); go('approvals'); }}>Review message</button>}
                {o.shield.status === 'sent' && <button className="btn sm" onClick={() => run(() => api(`/orders/${o.id}/shield`, { method: 'POST', body: { buyerConfirmed: true, note: 'Chest 40, length 42' } }), 'Buyer confirmation recorded')}>Buyer confirmed size</button>}
                <span className="tiny muted">Was this alert useful?</span>
                <button className={`chip link ${o.shield.relevant === true ? 'pos' : ''}`} onClick={() => run(() => api(`/orders/${o.id}/shield`, { method: 'POST', body: { relevant: true } }))}>👍</button>
                <button className={`chip link ${o.shield.relevant === false ? 'neg' : ''}`} onClick={() => run(() => api(`/orders/${o.id}/shield`, { method: 'POST', body: { relevant: false } }))}>👎</button>
              </div>
            </div>
          )}
          <h4 style={{ marginTop: 16 }}>Review invitation</h4>
          {o.status !== 'delivered' && <p className="muted tiny">Opens after delivery. Every delivered order gets one, not only happy buyers.</p>}
          {o.status === 'delivered' && !o.invite && <button className="btn sm" onClick={() => run(() => api(`/orders/${o.id}/invite`, { method: 'POST' }), 'Invitation drafted for approval')}>Draft invitation</button>}
          {o.invite && (
            <div className="invite-box">
              <p className="tiny">{o.invite.sentAt ? `Sent ${fmtTime(o.invite.sentAt)} · ${o.invite.channel}` : 'Drafted, waiting for your approval'}</p>
              <div className="row gap wrap">
                <a className="btn ghost sm" href={inviteLink} target="_blank" rel="noreferrer">Open buyer link ↗</a>
                <button className="btn ghost sm" onClick={() => { navigator.clipboard?.writeText(inviteLink); toast('Link copied'); }}>Copy link</button>
              </div>
              <p className="tiny muted">One-time link tied to {o.id}. Buyer confirms the last 4 digits of the order phone.</p>
            </div>
          )}
          {r && (
            <>
              <h4 style={{ marginTop: 16 }}>Review</h4>
              <div className="review-card">
                <div className="row between"><Stars n={r.rating} /> <span className="tiny muted">{r.channel}</span></div>
                <p className="quote">“{r.text}”</p>
                {r.photoUrl && <img className="thumb" src={r.photoUrl} alt="Buyer" />}
                <Labels labels={r.labels} info={L} />
                <div className="label-explain">
                  {r.labelInfo.map((l) => (
                    <div key={l.id} className="tiny"><b>{l.name}:</b> {l.means} <span className="muted">Does not prove: {l.notProof.replace(/^Does not (prove )?/, '').replace(/^Not /, 'not ')}</span></div>
                  ))}
                </div>
                <Aspects aspects={r.analysis?.aspects} names={state.meta.aspects} />
                {r.sellerResponse && <div className="seller-resp"><b>Your public reply:</b> {r.sellerResponse.text}</div>}
              </div>
            </>
          )}
          {c && (
            <div className="row gap" style={{ marginTop: 10 }}>
              <span>Case {c.id}</span> <CaseChip status={c.status} names={state.meta.caseStates} />
              <button className="btn ghost sm" onClick={() => { onClose(); go('cases'); }}>Open cases</button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
