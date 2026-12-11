import React from 'react';
import { api, fmtTime } from '../api.js';
import { Section, Empty, FeatureHead, toast } from '../ui.jsx';

export default function Shield({ state, act, openOrder, go }) {
  const A = state.meta.aspects;
  const issues = state.issues.filter((i) => i.status === 'confirmed');
  const flagged = state.orders.filter((o) => o.shield);
  const k12 = state.products.find((p) => p.id === 'K12');
  const testOrder = async (size) => {
    const o = await act(() => api('/orders', { method: 'POST', body: { productId: 'K12', size, buyerName: 'Test Buyer', phone: '+923005550199', city: 'Lahore', payment: 'COD' } }));
    if (!o) return;
    toast(o.shield ? `⚠ ${o.id} flagged: ${o.shield.summary}` : `${o.id} created, no known issue for size ${size}`, o.shield ? 'warn' : 'ok');
    openOrder(o.id);
  };
  return (
    <div className="page">
      <FeatureHead id="shield"><button className="btn" onClick={() => testOrder('M')}>🛡 Simulate New Size M Order</button></FeatureHead>
      <div className="grid-2">
        <Section title="1. Known issues you confirmed">
          {!issues.length && (
            <Empty>
              None yet. CODShield only acts on problems <b>you</b> confirm. Go to <a href="#/gap">ExpectationGap</a> and press “Confirm issue & turn on CODShield” on the size-M signal.
            </Empty>
          )}
          {issues.map((i) => (
            <div key={i.id} className="alert done">
              <div>
                <b>{state.products.find((p) => p.id === i.productId)?.title}{i.variant ? ` · size ${i.variant}` : ''}: {A[i.aspect]}{i.direction ? ` (${i.direction})` : ''}</b>
                <p>{i.count} of {i.n} verified reviews · confirmed {fmtTime(i.confirmedAt)}</p>
              </div>
            </div>
          ))}
        </Section>
        <Section title="2. Try it: create a test order">
          <p>Create an order for the {k12?.title}. If its size matches a confirmed issue, it is flagged instantly and a polite size-check message is drafted for your approval.</p>
          <div className="row gap wrap" style={{ marginTop: 10 }}>
            {k12?.sizes.map((s) => <button key={s} className={`btn ${s === 'M' ? '' : 'ghost'} sm`} onClick={() => testOrder(s)}>Test order, size {s}</button>)}
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>Nothing is sent until you approve it in <a href="#/approvals">Approvals</a>.</p>
        </Section>
      </div>
      <Section title={`3. Flagged orders (${flagged.length})`}>
        {!flagged.length && <Empty>No orders flagged yet.</Empty>}
        <table className="table compact">
          <tbody>
            {flagged.map((o) => (
              <tr key={o.id} onClick={() => openOrder(o.id)}>
                <td><b>{o.id}</b></td>
                <td>{o.buyer.name}</td>
                <td>{o.productTitle} · size {o.variant.size}</td>
                <td className="tiny">{o.shield.summary}</td>
                <td><span className={`chip ${o.shield.status === 'pending' ? 'neg' : 'pos'}`}>{{ pending: 'Message waiting for approval', sent: 'Message sent', buyer_confirmed: 'Buyer confirmed size', dismissed: 'Dismissed' }[o.shield.status]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {flagged.some((o) => o.shield.status === 'pending') && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => go('approvals')}>Review messages in Approvals →</button>}
      </Section>
    </div>
  );
}
