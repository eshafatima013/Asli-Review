import React, { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';
import { Stars, Labels } from '../ui.jsx';

export default function Trust() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [filter, setFilter] = useState('all');
  const [prod, setProd] = useState('');
  useEffect(() => {
    api('/public/trust').then(setD).catch((e) => setErr(e.message));
  }, []);
  if (err) return <div className="loading">{err}</div>;
  if (!d) return <div className="loading">Loading…</div>;
  const s = d.stats;
  const max = Math.max(1, ...s.distribution.map((x) => x.count));
  const linked = d.reviews.filter((r) => !r.labels.includes('unverified'));
  const unlinked = d.reviews.filter((r) => r.labels.includes('unverified'));
  const shown = linked.filter((r) => (!prod || r.productId === prod) && (filter === 'all' || (filter === 'low' && r.rating <= 3) || (filter === 'photos' && r.photoUrl) || (filter === 'confirmed' && r.labels.includes('buyer_confirmed'))));
  const productTitle = Object.fromEntries(d.products.map((p) => [p.id, p.title]));
  return (
    <div className="public">
      <header className="pub-head">
        <div className="pub-logo">ZS</div>
        <div>
          <h1>{d.shopName}</h1>
          <p className="muted">{d.category} · {d.city} · {d.handle}</p>
        </div>
        <span className="pill demo">Demo data · made-up</span>
      </header>

      <section className="pub-stats">
        <div className="big-rating">
          <b>{s.average ?? '—'}</b>
          <Stars n={s.average} size={22} />
          <span>{s.verifiedReviews} order-linked reviews</span>
        </div>
        <div className="dist">
          {s.distribution.map((x) => (
            <div key={x.stars} className="dist-row">
              <span>{x.stars}★</span>
              <div className="dist-bar"><div style={{ width: `${(x.count / max) * 100}%` }} /></div>
              <span>{x.count}</span>
            </div>
          ))}
        </div>
        <div className="facts">
          <div><b>{s.coverage}%</b><span>of delivered orders invited to review ({s.invited} of {s.eligible})</span></div>
          <div><b>{s.negativeResponded ?? '—'}%</b><span>of 3★-or-lower reviews got a seller reply</span></div>
          <div><b>{s.casesResolvedConfirmed}</b><span>complaints the buyer confirmed resolved</span></div>
        </div>
      </section>

      <section className="why">
        <h3>How to read these reviews</h3>
        <p>Every review shows only the checks that were actually completed. Hover or tap a label for what it proves and what it does not. Negative reviews cannot be removed by the shop; the shop can only reply. We never show phone numbers or addresses.</p>
        <div className="legend">
          {['order_linked', 'buyer_confirmed', 'delivery_confirmed', 'evidence_backed'].map((k) => (
            <div key={k}><Labels labels={[k]} info={d.labels} small /> <span className="tiny">{d.labels[k].means} <i>{d.labels[k].notProof}</i></span></div>
          ))}
        </div>
      </section>

      <section>
        <h2>Products</h2>
        <div className="pub-products">
          {d.products.map((p) => <PubProduct key={p.id} p={p} minGroup={d.minGroup} />)}
        </div>
      </section>

      <section>
        <div className="row between wrap gap">
          <h2>Reviews</h2>
          <div className="row gap wrap">
            <div className="tabs">
              {[['all', 'All'], ['low', '3★ and below'], ['confirmed', 'Buyer-confirmed'], ['photos', 'With photos']].map(([k, l]) => <button key={k} className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>{l}</button>)}
            </div>
            <select value={prod} onChange={(e) => setProd(e.target.value)}><option value="">All products</option>{d.products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
          </div>
        </div>
        <div className="pub-reviews">
          {shown.map((r) => <PubReview key={r.id} r={r} labels={d.labels} productTitle={productTitle[r.productId]} />)}
        </div>
      </section>

      {unlinked.length > 0 && (
        <details className="unlinked">
          <summary>{unlinked.length} review{unlinked.length > 1 ? 's' : ''} not linked to an order (not counted in the rating)</summary>
          <div className="pub-reviews">{unlinked.map((r) => <PubReview key={r.id} r={r} labels={d.labels} productTitle={productTitle[r.productId]} />)}</div>
        </details>
      )}
      <p className="pub-foot">Powered by AsliReview · verified, order-linked reviews · All shop, buyer and review data on this page is made up for a hackathon demo.</p>
    </div>
  );
}

function PubProduct({ p, minGroup }) {
  const [size, setSize] = useState(p.sizes[0]);
  const [res, setRes] = useState(null);
  const multi = p.sizes.length > 1;
  useEffect(() => {
    if (multi) api(`/public/people-like-me?productId=${p.id}&size=${encodeURIComponent(size)}`).then(setRes).catch(() => {});
  }, [size]);
  return (
    <div className="pub-product">
      <img src={p.image} alt={p.title} />
      <div>
        <b>{p.title}</b>
        <div className="tiny">{p.avg ? <><Stars n={p.avg} size={12} /> {p.avg} · {p.n} verified</> : 'No verified reviews yet'}</div>
        <div className="chips">
          {p.themes.map((t) => <span key={t.aspect} className={`chip ${t.neg && t.neg >= t.pos ? 'neg' : 'pos'}`}>{t.label}: +{t.pos} / −{t.neg}</span>)}
        </div>
        {p.notes.map((n, i) => <div key={i} className="known">ⓘ {n}</div>)}
        {multi && (
          <div className="plm-box">
            <span className="tiny"><b>People like me:</b> my size is </span>
            <select value={size} onChange={(e) => setSize(e.target.value)}>{p.sizes.map((s) => <option key={s}>{s}</option>)}</select>
            {res && (res.enough ? <p className="tiny">{res.n} verified size-{size} buyers: {res.tight} tight · {res.trueFit} true to size · {res.loose} loose</p> : <p className="tiny muted">Fewer than {minGroup} size-{size} reviews with fit info. Shown only for groups of {minGroup}+ to protect privacy.</p>)}
          </div>
        )}
      </div>
    </div>
  );
}

function PubReview({ r, labels, productTitle }) {
  return (
    <div className="pub-review">
      {r.photoUrl && <img src={r.photoUrl} alt="Buyer photo" />}
      <div className="grow">
        <div className="row between"><Stars n={r.rating} /><span className="tiny muted">{fmtDate(r.createdAt)}</span></div>
        <b>{r.displayName}</b> <span className="tiny muted">· {productTitle}{r.size && r.size !== 'One size' ? ` · size ${r.size}` : ''}</span>
        {r.text ? <p>“{r.text}”</p> : <p className="muted tiny">Buyer chose not to publish their words.</p>}
        <Labels labels={r.labels} info={labels} small />
        {r.via === 'seller_entry' && <div className="tiny muted">Entered by the shop from a {r.labels.includes('unverified') ? 'message' : 'chat with the buyer'}</div>}
        {r.sellerResponse && <div className="seller-resp"><b>Shop replied:</b> {r.sellerResponse.text}</div>}
        {r.resolution && <div className={`res res-${r.resolution.status}`}>{r.resolution.status === 'resolved' ? '✓ ' : ''}{r.resolution.label}</div>}
      </div>
    </div>
  );
}
