import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function FollowUp({ token }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(null);
  useEffect(() => {
    api(`/public/followup/${token}`).then(setD).catch((e) => setErr(e.message));
  }, [token]);
  if (err && !d) return <div className="loading">{err}</div>;
  if (!d) return <div className="loading">Loading…</div>;
  const answer = async (resolved) => {
    try {
      setDone(await api(`/public/followup/${token}`, { method: 'POST', body: { resolved, note } }));
    } catch (e) {
      setErr(e.message);
    }
  };
  if (done || d.answered)
    return <div className="public narrow"><div className="thanks"><div className="big-check">✓</div><h2>Shukriya!</h2><p>{done ? (done.status === 'resolved' ? 'Glad it is sorted. Your review now shows “Customer-confirmed resolved”.' : 'Sorry it is not fixed yet. The shop has been told and the case is open again.') : 'You already answered this.'}</p><a href="#/trust">See the trust page</a></div></div>;
  return (
    <div className="public narrow">
      <div className="card review-form">
        <h2>{d.shopName}</h2>
        <p className="tiny muted">About your review: “{d.review}”</p>
        {d.action && <p>The shop says they did: <b>{d.action}</b></p>}
        {d.reply && <div className="seller-resp">{d.reply}</div>}
        <h3>Kya aap ka masla hal ho gaya?</h3>
        <textarea rows={2} placeholder="Optional note" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="row gap">
          <button className="btn grow" onClick={() => answer(true)}>Haan, hal ho gaya</button>
          <button className="btn ghost grow" onClick={() => answer(false)}>Nahi, abhi bhi masla hai</button>
        </div>
        {err && <div className="warn-box">{err}</div>}
        <p className="tiny muted">Your original review stays as you wrote it either way.</p>
      </div>
    </div>
  );
}
