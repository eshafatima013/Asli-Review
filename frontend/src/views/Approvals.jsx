import React, { useEffect, useState } from 'react';
import { api, fmtTime, withLink, DRAFT_TYPE } from '../api.js';
import { Section, Src, Empty } from '../ui.jsx';

export default function Approvals({ state, act, showPhone }) {
  const invites = state.drafts.filter((d) => d.type === 'invite').length;
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Approvals</h1>
          <p className="muted">AI drafts, you decide. Nothing reaches a buyer until you press Send. WhatsApp is <b>simulated</b> in this demo: messages appear in the buyer phone panel, not on a real number.</p>
        </div>
        {invites > 1 && <button className="btn" onClick={() => act(() => api('/drafts/send-all', { method: 'POST', body: { type: 'invite' } }), `${invites} invitations sent`)}>Send all {invites} review invitations</button>}
      </div>
      {!state.drafts.length && <Empty>Nothing waiting for approval.</Empty>}
      <div className="drafts">
        {state.drafts.map((d) => <Draft key={d.id} d={d} act={act} showPhone={showPhone} />)}
      </div>
      <Section title="Sent & dismissed">
        <table className="table compact">
          <tbody>
            {state.sent.map((d) => (
              <tr key={d.id} onClick={() => showPhone(d.orderId)}>
                <td className="tiny muted">{fmtTime(d.sentAt)}</td>
                <td>{DRAFT_TYPE[d.type]}</td>
                <td>{d.toName} <span className="muted tiny">{d.orderId}</span></td>
                <td><span className={`chip ${d.status === 'sent' ? 'pos' : ''}`}>{d.status === 'sent' ? 'Sent (simulated)' : 'Dismissed'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}

function Draft({ d, act, showPhone }) {
  const [text, setText] = useState(d.text);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setText(d.text);
  }, [d.text]);
  const run = async (body, ok) => {
    setBusy(true);
    await act(() => api(`/drafts/${d.id}`, { method: 'POST', body }), ok);
    setBusy(false);
  };
  return (
    <div className={`draft-card t-${d.type}`}>
      <div className="row between wrap gap">
        <div><b>{DRAFT_TYPE[d.type]}</b> → {d.toName} <span className="muted tiny">{d.to.slice(0, 6)}••• · {d.orderId}</span></div>
        <Src source={d.source} />
      </div>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      {d.link && <p className="tiny muted">Link: {withLink('{link}', d.link)}</p>}
      <div className="row gap wrap">
        <button className="btn" disabled={busy} onClick={async () => { await run({ action: 'send', text }, 'Sent (simulated WhatsApp)'); showPhone(d.orderId); }}>Approve & send</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => run({ action: 'polish', text, language: 'roman_urdu' }, 'Rewritten')}>✨ Polish (Roman Urdu)</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => run({ action: 'polish', text, language: 'urdu' }, 'Rewritten')}>اردو</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => run({ action: 'polish', text, language: 'english' }, 'Rewritten')}>English</button>
        <button className="btn ghost sm" disabled={busy} onClick={() => run({ action: 'dismiss' }, 'Dismissed')}>Dismiss</button>
      </div>
    </div>
  );
}
