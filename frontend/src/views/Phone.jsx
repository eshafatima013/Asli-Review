import React, { useEffect, useRef } from 'react';
import { fmtTime, withLink } from '../api.js';

function linkify(text) {
  const parts = String(text).split(/(https?:\/\/\S+)/g);
  return parts.map((p, i) => (/^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noreferrer">{p}</a> : p));
}

export default function Phone({ state, orderId, setOrderId, onClose }) {
  const withMsgs = [...new Set(state.messages.map((m) => m.orderId))];
  const recent = withMsgs
    .map((id) => state.orders.find((o) => o.id === id))
    .filter(Boolean)
    .sort((a, b) => {
      const la = state.messages.filter((m) => m.orderId === a.id).at(-1)?.at || '';
      const lb = state.messages.filter((m) => m.orderId === b.id).at(-1)?.at || '';
      return lb.localeCompare(la);
    });
  const current = state.orders.find((o) => o.id === orderId) || recent[0];
  const msgs = current ? state.messages.filter((m) => m.orderId === current.id || (m.phone === current.buyer.phone && !m.orderId)) : [];
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs.length, current?.id]);
  return (
    <aside className="phone-wrap">
      <div className="phone">
        <div className="phone-top">
          <select value={current?.id || ''} onChange={(e) => setOrderId(e.target.value)}>
            {current && !recent.includes(current) && <option value={current.id}>{current.buyer.name} · {current.id}</option>}
            {recent.map((o) => <option key={o.id} value={o.id}>{o.buyer.name} · {o.id}</option>)}
          </select>
          <button className="x" onClick={onClose}>✕</button>
        </div>
        <div className="wa-head">
          <div className="wa-av">ZS</div>
          <div>
            <b>Zarq Studio</b>
            <span>Buyer's view · simulated WhatsApp</span>
          </div>
        </div>
        <div className="wa-body">
          <div className="wa-note">Demo: messages are simulated, not sent to a real number</div>
          {!msgs.length && <div className="wa-note">No messages to this buyer yet</div>}
          {msgs.map((m) => (
            <div key={m.id} className={`wa-msg ${m.dir === 'out' ? 'in' : 'out'}`}>
              <p>{linkify(withLink(m.text, m.link))}</p>
              <span className="t">{fmtTime(m.at)}</span>
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="wa-foot">Tap a link to open it as this buyer</div>
      </div>
    </aside>
  );
}
