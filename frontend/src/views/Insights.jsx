import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Section, Src, Bar, Empty, toast } from '../ui.jsx';

export default function Insights({ state, act }) {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Insights</h1>
          <p className="muted">ExpectationGap compares what each listing promised with what verified buyers report. Code counts; AI reads the language and suggests wording. You decide.</p>
        </div>
      </div>
      {state.gap.filter((g) => g.n).map((g) => <GapCard key={g.productId} g={g} state={state} act={act} />)}
      <div className="grid-2">
        <BatchWatch state={state} />
        <Fair state={state} act={act} />
      </div>
      <PeopleLikeMe state={state} />
    </div>
  );
}

function GapCard({ g, state, act }) {
  const A = state.meta.aspects;
  const maxA = Math.max(1, ...g.aspects.map((a) => a.pos + a.neg));
  const hasFit = g.variants.length > 1 || g.variants.some((v) => v.tight + v.loose + v.trueFit > 0);
  return (
    <Section title={<>{g.title} <span className="muted tiny">· {g.n} verified reviews · {g.avg}★</span></>}>
      <div className="gap-grid">
        <div>
          <h5>What the listing promises</h5>
          <ul className="claims">
            {g.claims.map((c, i) => (
              <li key={i}><span className="chip">{A[c.aspect]}</span> “{c.claim}”</li>
            ))}
          </ul>
        </div>
        <div>
          <h5>What verified buyers report</h5>
          <div className="aspect-bars">
            {g.aspects.map((a) => (
              <div key={a.aspect} className="aspect-bar">
                <span>{a.label}</span>
                <div className="pn">
                  <div className="p" style={{ width: `${(a.pos / maxA) * 100}%` }} title={`${a.pos} positive`} />
                  <div className="n" style={{ width: `${(a.neg / maxA) * 100}%` }} title={`${a.neg} negative`} />
                </div>
                <span className="tiny"><span className="pos-t">+{a.pos}</span> <span className="neg-t">−{a.neg}</span></span>
              </div>
            ))}
          </div>
        </div>
        {hasFit && (
          <div>
            <h5>Fit by size</h5>
            <table className="table compact">
              <thead><tr><th>Size</th><th>Reviews</th><th>Tight</th><th>True</th><th>Loose</th></tr></thead>
              <tbody>
                {g.variants.map((v) => (
                  <tr key={v.size} className={v.n && v.tight / v.n >= 0.4 ? 'hot' : ''}>
                    <td><b>{v.size}</b></td><td>{v.n}</td><td>{v.tight}</td><td>{v.trueFit}</td><td>{v.loose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {g.signals.length > 0 && <h5>Recurring signals</h5>}
      <div className="signals">
        {g.signals.map((s) => <Signal key={s.id} s={s} state={state} act={act} />)}
      </div>
    </Section>
  );
}

function Signal({ s, state, act }) {
  const [text, setText] = useState(s.fix.listingAddition || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setText(s.fix.listingAddition || '');
  }, [s.fix.listingAddition]);
  const st = s.issue?.status;
  const ai = async () => {
    setBusy(true);
    await act(() => api('/signals/ai', { method: 'POST', body: { signalId: s.id } }), 'Suggestion ready');
    setBusy(false);
  };
  return (
    <div className={`signal ${st || 'new'}`}>
      <div className="row between wrap gap">
        <div>
          <b>{state.meta.aspects[s.aspect]}{s.variant ? ` · size ${s.variant}` : ''}{s.direction ? ` · ${s.direction}` : ''}</b>
          <span className={`chip ${st === 'confirmed' ? 'pos' : st === 'dismissed' ? '' : 'neg'}`}>{st === 'confirmed' ? 'Confirmed · CODShield on' : st === 'dismissed' ? 'Dismissed' : 'Needs owner review'}</span>
        </div>
        <div className="sig-count"><b>{s.count}</b> of {s.n} <span className="tiny muted">verified reviews ({s.rate}%)</span></div>
      </div>
      <Bar value={s.count} max={s.n} tone="neg" />
      <p>{s.fix.explanation} <Src source={s.fix.source} /></p>
      <div className="examples">
        {s.examples.map((e) => <span key={e.reviewId} className="ex" title={e.reviewId}>“{e.quote}” <span className="muted">{e.rating}★ · {e.reviewId}</span></span>)}
      </div>
      {s.fix.opsFix && <p className="tiny"><b>Ops fix:</b> {s.fix.opsFix}</p>}
      {s.kind === 'listing' && (
        <div className="fix-box">
          <label className="tiny"><b>Add to listing</b> (old orders keep the version their buyer saw)</label>
          <div className="row gap">
            <input className="grow" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn ghost sm" disabled={busy} onClick={ai}>{busy ? 'Asking…' : '✨ Suggest with AI'}</button>
            <button className="btn sm" disabled={!text.trim() || s.issue?.fix?.appliedAt} onClick={() => act(() => api('/signals/apply', { method: 'POST', body: { signalId: s.id, listingAddition: text } }), 'Listing updated')}>{s.issue?.fix?.appliedAt ? `Applied (v${s.issue.fix.listingVersion})` : 'Update listing'}</button>
          </div>
        </div>
      )}
      <div className="row gap" style={{ marginTop: 8 }}>
        {st !== 'confirmed' && (
          <button className="btn sm" onClick={async () => { const r = await act(() => api('/signals/confirm', { method: 'POST', body: { signalId: s.id } })); if (r) toast(`Confirmed. CODShield will flag new ${s.variant ? `size-${s.variant} ` : ''}orders${r.flagged?.length ? ` (${r.flagged.join(', ')} flagged now)` : ''}.`); }}>
            ✓ Confirm issue{['fit', 'colour', 'fabric', 'design'].includes(s.aspect) ? ' & turn on CODShield' : ''}
          </button>
        )}
        {!st && <button className="btn ghost sm" onClick={() => act(() => api('/signals/dismiss', { method: 'POST', body: { signalId: s.id } }), 'Dismissed')}>Not an issue</button>}
        {st && <button className="btn ghost sm" onClick={() => act(() => api('/signals/reopen', { method: 'POST', body: { signalId: s.id } }), 'Reopened')}>Undo</button>}
      </div>
    </div>
  );
}

function BatchWatch({ state }) {
  const items = state.batch.filter((p) => p.batches.length > 1 || p.batches.some((b) => b.alert));
  return (
    <Section title="BatchWatch · quality by production batch">
      {!items.length && <Empty>No batch data yet.</Empty>}
      {items.map((p) => (
        <div key={p.productId} className="batch">
          <b>{p.title}</b>
          <table className="table compact">
            <thead><tr><th>Batch</th><th>Delivered</th><th>Quality complaints</th><th>Rate</th></tr></thead>
            <tbody>
              {p.batches.map((b) => (
                <tr key={b.batch} className={b.alert ? 'hot' : ''}>
                  <td><b>{b.batch}</b></td><td>{b.orders}</td><td>{b.complaints}</td><td>{b.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          {p.batches.filter((b) => b.alert).map((b) => <div key={b.batch} className="alert lvl-high"><p><b>⚠ {b.message}</b> Orders: {b.orderIds.join(', ')}</p></div>)}
        </div>
      ))}
      <p className="tiny muted">Shows order and complaint counts behind every alert. A “possible quality problem” signal for inspection, not a verdict.</p>
    </Section>
  );
}

function Fair({ state, act }) {
  const f = state.fair;
  const toInvite = f.uninvited.filter((u) => !u.queued);
  return (
    <Section title="FairFeedback · how reviews are collected">
      <div className="fair-grid">
        <div><b>{f.eligible}</b><span>delivered orders</span></div>
        <div><b>{f.invited}</b><span>invited ({f.coverage}%)</span></div>
        <div><b>{f.responses}</b><span>reviews via invite ({f.responseRate}%)</span></div>
        <div><b>{f.sellerEntered}</b><span>seller-entered</span></div>
      </div>
      <Bar value={f.coverage} tone={f.coverage < 90 ? 'warn' : 'ok'} />
      {f.flags.map((x, i) => <div key={i} className="alert"><p>{x}</p></div>)}
      {f.uninvited.length > 0 && (
        <>
          <p className="tiny" style={{ marginTop: 8 }}>Not invited: {f.uninvited.map((u) => `${u.id}${u.queued ? ' (draft waiting)' : ''}`).join(', ')}</p>
          {toInvite.length > 0 && (
            <button className="btn sm" onClick={() => act(async () => { for (const u of toInvite) await api(`/orders/${u.id}/invite`, { method: 'POST' }); }, `${toInvite.length} invitations drafted for approval`)}>
              Draft invitations for all {toInvite.length}
            </button>
          )}
        </>
      )}
      <p className="tiny muted">These numbers are shown on your public trust page, so buyers can see you invite everyone.</p>
    </Section>
  );
}

function PeopleLikeMe({ state }) {
  const [pid, setPid] = useState('K12');
  const p = state.products.find((x) => x.id === pid);
  const [size, setSize] = useState('M');
  const [pref, setPref] = useState('');
  const [res, setRes] = useState(null);
  useEffect(() => {
    api(`/public/people-like-me?productId=${pid}&size=${encodeURIComponent(size)}${pref ? `&fitPref=${pref}` : ''}`).then(setRes).catch(() => setRes(null));
  }, [pid, size, pref, state.reviews.length]);
  return (
    <Section title="People like me · preview of what buyers see">
      <div className="row gap wrap">
        <select value={pid} onChange={(e) => { setPid(e.target.value); setSize(state.products.find((x) => x.id === e.target.value).sizes[0]); }}>{state.products.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
        <select value={size} onChange={(e) => setSize(e.target.value)}>{p.sizes.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={pref} onChange={(e) => setPref(e.target.value)}><option value="">Any fit preference</option><option value="slim">Prefer slim</option><option value="regular">Prefer regular</option><option value="relaxed">Prefer relaxed</option></select>
      </div>
      {res && (res.enough ? (
        <p className="plm">Of <b>{res.n}</b> verified buyers of size <b>{size}</b>{pref ? ` who prefer a ${pref} fit` : ''}: <b className="neg-t">{res.tight} found it tight</b>, <b className="pos-t">{res.trueFit} true to size</b>, {res.loose} loose.</p>
      ) : (
        <p className="plm muted">Only {res.n} matching verified reviews. We show groups of {res.min}+ only, so no individual can be identified.</p>
      ))}
    </Section>
  );
}
