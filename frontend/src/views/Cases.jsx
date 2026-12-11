import React, { useEffect, useState } from 'react';
import { api, fmtTime, fullLink } from '../api.js';
import { Section, Stars, Aspects, Src, CaseChip } from '../ui.jsx';

const COLS = ['open', 'proposed', 'action_taken', 'unconfirmed', 'resolved'];

export default function Cases({ state, act, openOrder }) {
  const m = state.caseMetrics;
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Complaint cases · ResolutionLoop</h1>
          <p className="muted">A complaint is not finished because you replied. It is resolved only when the buyer confirms. The original review always stays visible.</p>
        </div>
        <div className="kpi-mini">
          <b>{m.confirmationRate ?? '—'}%</b>
          <span className="tiny muted">buyer-confirmed resolved, of cases with action taken</span>
        </div>
      </div>
      <div className="kanban">
        {COLS.map((col) => {
          const items = state.cases.filter((c) => c.status === col);
          return (
            <div key={col} className={`col col-${col}`}>
              <div className="col-head">{state.meta.caseStates[col]} <span>{items.length}</span></div>
              {items.map((c) => <CaseCard key={c.id} c={c} state={state} act={act} openOrder={openOrder} />)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CaseCard({ c, state, act, openOrder }) {
  const r = state.reviews.find((x) => x.id === c.reviewId);
  const o = state.orders.find((x) => x.id === c.orderId);
  const [action, setAction] = useState(c.proposal?.action || 'explanation');
  const [reply, setReply] = useState(c.proposal?.reply || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setAction(c.proposal?.action || 'explanation');
    setReply(c.proposal?.reply || '');
  }, [c.proposal?.at]);
  const run = async (fn, ok) => {
    setBusy(true);
    await act(fn, ok);
    setBusy(false);
  };
  if (!r || !o) return null;
  return (
    <div className="case">
      <div className="row between">
        <b>{c.id}</b>
        <a className="tiny" onClick={() => openOrder(o.id)} style={{ cursor: 'pointer' }}>{o.id}</a>
      </div>
      <div className="tiny muted">{o.buyer.name} · {o.productTitle} · {o.variant.size}</div>
      <div><Stars n={r.rating} size={12} /></div>
      <p className="quote small">“{r.text}”</p>
      <Aspects aspects={r.analysis?.aspects?.filter((a) => a.polarity === 'neg')} names={state.meta.aspects} />
      {c.lastBuyerNote !== undefined && c.status === 'open' && c.reopened && <div className="tiny warn-text">Buyer said not resolved{c.lastBuyerNote ? `: “${c.lastBuyerNote}”` : ''}</div>}
      {c.status === 'open' && (
        <button className="btn sm" disabled={busy} onClick={() => run(() => api(`/cases/${c.id}/propose`, { method: 'POST' }), 'Proposal drafted')}>{busy ? 'Drafting…' : '✨ Draft response'}</button>
      )}
      {c.status === 'proposed' && (
        <div className="proposal">
          <div className="row between"><span className="tiny"><b>Suggested:</b> {c.proposal?.reason}</span><Src source={c.proposal?.source} /></div>
          <select value={action} onChange={(e) => setAction(e.target.value)}>
            {Object.entries(state.meta.actions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
          <button className="btn sm" disabled={busy} onClick={() => run(() => api(`/cases/${c.id}/approve`, { method: 'POST', body: { action, reply } }), 'Approved. Reply and follow-up are in Approvals.')}>Approve action & reply</button>
          <p className="tiny muted">Posts your reply under the review (the review itself is not changed) and drafts the WhatsApp messages for approval.</p>
        </div>
      )}
      {c.status === 'action_taken' && (
        <div className="tiny">
          <p><b>{state.meta.actions[c.actionTaken?.action]}</b> · {fmtTime(c.actionTaken?.at)}</p>
          <p>{c.followUp?.sentAt ? `Follow-up sent ${fmtTime(c.followUp.sentAt)}` : 'Follow-up waiting in Approvals'}</p>
          <div className="row gap wrap">
            {c.followUp?.sentAt && <a className="btn ghost sm" href={fullLink(`/#/f/${c.followUp.token}`)} target="_blank" rel="noreferrer">Buyer's link ↗</a>}
            <button className="btn ghost sm" onClick={() => run(() => api(`/cases/${c.id}/unconfirmed`, { method: 'POST' }), 'Marked unconfirmed')}>No reply</button>
          </div>
        </div>
      )}
      {['resolved', 'unconfirmed'].includes(c.status) && c.actionTaken && <p className="tiny"><b>{state.meta.actions[c.actionTaken.action]}</b></p>}
      <details className="tiny">
        <summary>History ({c.history.length})</summary>
        <ul>{c.history.map((h, i) => <li key={i}><span className="muted">{fmtTime(h.at)}</span> {h.text}</li>)}</ul>
      </details>
    </div>
  );
}
