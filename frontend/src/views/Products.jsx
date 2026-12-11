import React, { useEffect, useState } from 'react';
import { api, fmtDate, rs, resizeImage } from '../api.js';
import { Section, Src } from '../ui.jsx';

export default function Products({ state, act }) {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Listings</h1>
          <p className="muted">Every edit creates a new listing version. Orders keep a snapshot of the version their buyer saw, so later disputes compare against the right promise.</p>
        </div>
      </div>
      <div className="products">
        {state.products.map((p) => <Product key={p.id} p={p} state={state} act={act} />)}
      </div>
    </div>
  );
}

function Product({ p, act }) {
  const [listing, setListing] = useState(p.listing);
  const [batch, setBatch] = useState(p.currentBatch);
  useEffect(() => {
    setListing(p.listing);
  }, [p.version]);
  const upload = async (e) => {
    const f = e.target.files?.[0];
    if (f) act(async () => api(`/products/${p.id}`, { method: 'POST', body: { image: await resizeImage(f, 1000) } }), 'Listing photo updated');
  };
  return (
    <Section title={<>{p.id} · {p.title} <span className="muted tiny">{rs(p.price)} · v{p.version}</span></>}>
      <div className="product">
        <div>
          <img src={p.image} alt={p.title} />
          <label className="btn ghost sm upload">Upload real photo<input type="file" accept="image/*" hidden onChange={upload} /></label>
        </div>
        <div className="grow">
          <textarea rows={4} value={listing} onChange={(e) => setListing(e.target.value)} style={{ width: '100%' }} />
          <div className="row gap wrap">
            <button className="btn sm" disabled={listing.trim() === p.listing} onClick={() => act(() => api(`/products/${p.id}`, { method: 'POST', body: { listing } }), 'Saved as a new version')}>Save new version</button>
            <span className="tiny">Sizes: {p.sizes.join(', ')}</span>
            <span className="tiny">Batch for new orders:</span>
            <input className="mini" value={batch} onChange={(e) => setBatch(e.target.value)} />
            <button className="btn ghost sm" disabled={batch === p.currentBatch} onClick={() => act(() => api(`/products/${p.id}`, { method: 'POST', body: { currentBatch: batch } }), 'Batch updated')}>Set</button>
          </div>
          <h5>Checkable claims <Src source={p.claimsSource} /></h5>
          <div className="chips">{p.claims.map((c, i) => <span key={i} className="chip">{c.aspect}: “{c.claim}”</span>)}</div>
          <details className="tiny">
            <summary>Version history ({p.versions?.length || 1})</summary>
            <ul>{(p.versions || []).map((v) => <li key={v.version}><b>v{v.version}</b> · {fmtDate(v.at)}{v.reason ? ` · ${v.reason}` : ''}<br /><span className="muted">{v.listing}</span></li>)}</ul>
          </details>
        </div>
      </div>
    </Section>
  );
}
