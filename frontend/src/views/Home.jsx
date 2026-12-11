import React, { useEffect, useState } from 'react';
import { api, ago, fullLink, DRAFT_TYPE } from '../api.js';
import { Section, Stars, Labels, Aspects, Src, Empty } from '../ui.jsx';

export default function Home({ state, go, openOrder, act }) {
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const loadBrief = async (force) => {
    setLoading(true);
    try {
      setBrief(await api(`/brief${force ? '?force=1' : ''}`));
    } catch {}
    setLoading(false);
  };
  useEffect(() => {
    loadBrief(false);
  }, []);

  const t = state.trust;
  const signals = state.gap.flatMap((g) => g.signals);
  const newSignals = signals.filter((s) => !s.issue);
  const batchAlerts = state.batch.flatMap((p) => p.batches.filter((b) => b.alert).map((b) => ({ ...b, title: p.title })));
  const demoOrder = state.orders.find((o) => o.demoNote && !o.reviewId);
  const L = state.meta.labels;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Assalam o Alaikum 👋</h1>
          <p className="muted">Every review here is tied to a real order. Here is what your verified buyers are telling you.</p>
        </div>
      </div>

      <div className="kpis">
        <button className="kpi" onClick={() => go('reviews')}>
          <span className="kpi-label">Verified rating</span>
          <span className="kpi-value">{t.average ?? '—'}★</span>
          <span className="kpi-sub">{t.verifiedReviews} order-linked reviews{t.unlinkedReviews ? ` · ${t.unlinkedReviews} not linked` : ''}</span>
        </button>
        <button className={`kpi ${t.coverage < 90 ? 'warn' : ''}`} onClick={() => go('insights')}>
          <span className="kpi-label">Invitation coverage</span>
          <span className="kpi-value">{t.coverage ?? '—'}%</span>
          <span className="kpi-sub">{t.invited} of {t.eligible} delivered orders invited</span>
        </button>
        <button className={`kpi ${newSignals.length ? 'warn' : ''}`} onClick={() => go('insights')}>
          <span className="kpi-label">Recurring signals</span>
          <span className="kpi-value">{signals.length + batchAlerts.length}</span>
          <span className="kpi-sub">{newSignals.length} need your review</span>
        </button>
        <button className={`kpi ${state.caseMetrics.open ? 'bad' : ''}`} onClick={() => go('cases')}>
          <span className="kpi-label">Open complaint cases</span>
          <span className="kpi-value">{state.caseMetrics.open}</span>
          <span className="kpi-sub">{state.caseMetrics.confirmationRate ?? '—'}% buyer-confirmed resolved</span>
        </button>
        <button className={`kpi ${state.drafts.length ? 'warn' : ''}`} onClick={() => go('approvals')}>
          <span className="kpi-label">Waiting for approval</span>
          <span className="kpi-value">{state.drafts.length}</span>
          <span className="kpi-sub">messages drafted, none sent</span>
        </button>
      </div>

      <div className="grid-2">
        <Section className="briefing" title={<>Owner brief <Src source={brief?.source} /></>} right={<button className="btn ghost sm" disabled={loading} onClick={() => loadBrief(true)}>{loading ? 'Thinking…' : '↻ Refresh'}</button>}>
          {!brief ? (
            <p className="muted">Reading your verified reviews…</p>
          ) : (
            <>
              <div className="headline">{brief.headline}</div>
              <ul className="actions">
                {brief.actions.map((a, i) => (
                  <li key={i}>
                    <span className="ai-ic">{{ product: '▦', quality: '⚠', customer: '☎', trust: '✓', growth: '↗' }[a.type] || '•'}</span>
                    <div>
                      <b>{a.title}</b>
                      <p>{a.why}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="tiny muted" style={{ marginTop: 10 }}>Counts are computed by code from order-linked reviews; AI only words the brief.</p>
            </>
          )}
        </Section>

        <div className="stack">
          {demoOrder && (
            <Section title="Live demo" className="demo-card">
              <p>
                <b>{demoOrder.id}</b> ({demoOrder.productTitle}, size {demoOrder.variant.size}) was just delivered to {demoOrder.buyer.name}. Open the review link as the buyer:
              </p>
              <div className="row gap wrap" style={{ marginTop: 8 }}>
                <a className="btn sm" href={fullLink(`/#/r/${demoOrder.invite?.token}`)} target="_blank" rel="noreferrer">Open buyer review link ↗</a>
                <button className="btn ghost sm" onClick={() => openOrder(demoOrder.id)}>See evidence timeline</button>
              </div>
              <p className="tiny muted" style={{ marginTop: 6 }}>Phone confirmation digits for this made-up buyer: <b>{demoOrder.buyer.phone.slice(-4)}</b></p>
            </Section>
          )}
          <Section title="Signals" right={<button className="btn ghost sm" onClick={() => go('insights')}>Open insights</button>}>
            {!signals.length && !batchAlerts.length && <Empty>No recurring issues in verified reviews.</Empty>}
            <div className="alerts">
              {signals.slice(0, 3).map((s) => (
                <div key={s.id} className={`alert ${s.issue?.status === 'confirmed' ? 'done' : ''}`}>
                  <div>
                    <b>{s.productTitle}{s.variant ? ` · size ${s.variant}` : ''}: {state.meta.aspects[s.aspect]}{s.direction ? ` (${s.direction})` : ''}</b>
                    <p>{s.count} of {s.n} verified reviews · {s.issue ? (s.issue.status === 'confirmed' ? 'confirmed, CODShield on' : s.issue.status) : 'needs your review'}</p>
                  </div>
                </div>
              ))}
              {batchAlerts.map((b) => (
                <div key={b.batch} className="alert lvl-high">
                  <div>
                    <b>BatchWatch · {b.title}</b>
                    <p>{b.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>

      <div className="grid-2">
        <Section title="Latest reviews" right={<button className="btn ghost sm" onClick={() => go('reviews')}>All reviews</button>}>
          <div className="list">
            {state.reviews.slice(0, 5).map((r) => (
              <div key={r.id} className="list-row" onClick={() => r.orderId && openOrder(r.orderId)}>
                <div className="row between">
                  <span><Stars n={r.rating} /> <b>{r.displayName}</b></span>
                  <span className="tiny muted">{ago(r.createdAt)}</span>
                </div>
                <p className="quote">“{r.text}”</p>
                <div className="row gap wrap">
                  <Labels labels={r.labels} info={L} small />
                  <Aspects aspects={r.analysis?.aspects} names={state.meta.aspects} />
                </div>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Waiting for your approval" right={<button className="btn ghost sm" onClick={() => go('approvals')}>Approvals</button>}>
          {!state.drafts.length && <Empty>Nothing waiting. Every message goes through here before it reaches a buyer.</Empty>}
          {state.drafts.slice(0, 4).map((d) => (
            <div key={d.id} className="mini-draft">
              <b>{DRAFT_TYPE[d.type]}</b> → {d.toName} <span className="muted">({d.orderId})</span>
              <p>{d.text.replace('{link}', '[link]').slice(0, 140)}…</p>
            </div>
          ))}
          <h5>Activity</h5>
          <ul className="activity">
            {state.activity.slice(0, 6).map((a) => (
              <li key={a.id} className={`act-${a.kind}`}>
                <span className="muted tiny">{ago(a.at)}</span> {a.text}
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
