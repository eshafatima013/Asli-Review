import React, { useEffect, useState } from 'react';
import { api, fmtDate, resizeImage } from '../api.js';
import { Labels, Aspects } from '../ui.jsx';

export default function ReviewForm({ token }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [last4, setLast4] = useState('');
  const [photo, setPhoto] = useState(null);
  const [usualSize, setUsualSize] = useState('');
  const [fitPref, setFitPref] = useState('');
  const [consentQuote, setConsentQuote] = useState(true);
  const [consentPhoto, setConsentPhoto] = useState(false);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api(`/public/review/${token}`).then(setD).catch((e) => setErr(e.message));
  }, [token]);
  if (err && !d) return <div className="loading">{err}</div>;
  if (!d) return <div className="loading">Loading…</div>;
  if (d.alreadyReviewed && !done) return <div className="public narrow"><div className="thanks"><h2>Shukriya!</h2><p>A review was already submitted for order {d.orderId}. Each link works once.</p><a href="#/trust">See the shop's trust page</a></div></div>;
  if (done)
    return (
      <div className="public narrow">
        <div className="thanks">
          <div className="big-check">✓</div>
          <h2>Shukriya, {d.firstName}!</h2>
          <p>Your review is linked to order {d.orderId}. It will appear on the shop's public page with these checks:</p>
          <Labels labels={done.labels} info={Object.fromEntries(done.labelInfo.map((l) => [l.id, l]))} />
          <div className="label-explain left">{done.labelInfo.map((l) => <div key={l.id} className="tiny"><b>{l.name}:</b> {l.means}</div>)}</div>
          {done.analysis?.aspects?.length > 0 && <div><p className="tiny muted">What we understood:</p><Aspects aspects={done.analysis.aspects} /></div>}
          {done.rating <= 3 && <p className="tiny">The shop has been asked to look into this. You will get a message asking if your issue was resolved.</p>}
          <a className="btn" href="#/trust">See the trust page</a>
        </div>
      </div>
    );
  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      setDone(await api(`/public/review/${token}`, { method: 'POST', body: { rating, text, last4, photo, tags: { usualSize, fitPref }, consent: { quote: consentQuote, photo: consentPhoto } } }));
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };
  const isSized = d.size && !['One size', 'Unstitched'].includes(d.size);
  return (
    <div className="public narrow">
      <div className="pub-head">
        <div className="pub-logo">ZS</div>
        <div>
          <h2>{d.shopName}</h2>
          <p className="tiny muted">Review for order {d.orderId}{d.deliveredAt ? ` · delivered ${fmtDate(d.deliveredAt)}` : ''}</p>
        </div>
      </div>
      <div className="review-form card">
        <div className="snap">
          <img src={d.product.image} alt={d.product.title} />
          <div>
            <b>{d.product.title}</b>
            <div className="tiny">Size {d.size}</div>
            <div className="tiny muted">What you were shown: “{d.product.text}”</div>
          </div>
        </div>
        <p>Salam {d.firstName}! Aap ka tajurba kaisa raha? <span className="muted">Good or bad, every honest review helps.</span></p>
        <div className="star-pick">
          {[1, 2, 3, 4, 5].map((n) => <button key={n} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)} aria-label={`${n} stars`}>★</button>)}
        </div>
        <textarea rows={4} placeholder="Roman Urdu, اردو or English. e.g. Quality achi hai lekin size thora tight hai" value={text} onChange={(e) => setText(e.target.value)} />
        <label className="btn ghost sm upload">📷 {photo ? 'Change photo' : 'Add a photo of what you received (optional)'}<input type="file" accept="image/*" hidden onChange={async (e) => e.target.files?.[0] && setPhoto(await resizeImage(e.target.files[0]))} /></label>
        {photo && <img className="review-photo" src={photo} alt="Your photo" />}
        {isSized && (
          <details>
            <summary className="tiny">Help people like you (optional)</summary>
            <div className="row gap wrap">
              <label className="tiny">My usual size <input className="mini" value={usualSize} onChange={(e) => setUsualSize(e.target.value)} placeholder="M" /></label>
              <label className="tiny">I like a <select value={fitPref} onChange={(e) => setFitPref(e.target.value)}><option value="">—</option><option value="slim">slim</option><option value="regular">regular</option><option value="relaxed">relaxed</option></select> fit</label>
            </div>
            <p className="tiny muted">Used only in group stats of 5+ buyers. Never shown with your name.</p>
          </details>
        )}
        <div className="confirm-box">
          <label className="tiny"><b>Confirm it's you</b> (adds the “Buyer-confirmed” label): last 4 digits of the phone on this order ({d.phoneHint})</label>
          <input className="mini" inputMode="numeric" maxLength={4} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
        </div>
        <label className="tiny"><input type="checkbox" checked={consentQuote} onChange={(e) => setConsentQuote(e.target.checked)} /> Show my words on the shop's public page (first name and city only)</label>
        {photo && <label className="tiny"><input type="checkbox" checked={consentPhoto} onChange={(e) => setConsentPhoto(e.target.checked)} /> Show my photo publicly</label>}
        {err && <div className="warn-box">{err}</div>}
        <button className="btn full" disabled={!rating || busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit review'}</button>
        <p className="tiny muted center">Demo: made-up shop and order. No real WhatsApp message was sent.</p>
      </div>
    </div>
  );
}
