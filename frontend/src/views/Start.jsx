import React from 'react';
import { STATIC, fullLink } from '../api.js';
import { FEATURES } from '../features.js';
import { AwsChip } from '../ui.jsx';

export default function Start({ state, startTour, go }) {
  const demo = state.orders.find((o) => o.demoNote);
  return (
    <div className="page start">
      <div className="hero">
        <div>
          <h1>AsliReview</h1>
          <p className="hero-sub">Real reviews, linked to real orders, for small Instagram and WhatsApp sellers in Pakistan.</p>
          <p>A buyer can see which reviews come from actual orders. The seller learns what keeps going wrong (like "size M runs tight") and fixes it before the next parcel ships.</p>
          <div className="row gap wrap" style={{ marginTop: 14 }}>
            <button className="btn big" onClick={startTour}>▶ Start the 3-minute demo (11 beats)</button>
            <button className="btn ghost big" onClick={() => go('aws')}>☁ Where AWS is used</button>
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>Demo shop "{state.settings.shopName}" and all buyers, orders and reviews are made up.</p>
        </div>
        <div className="hero-steps">
          <b>How it works</b>
          <ol>
            <li><b>Order delivered</b> → buyer gets a one-time review link</li>
            <li><b>Buyer reviews</b> in Roman Urdu → AI reads it, labels show which checks passed</li>
            <li><b>Patterns found</b> → "7 of 10 size-M buyers say tight"</li>
            <li><b>Owner approves a fix</b> → next size-M order gets a size check</li>
            <li><b>Trust page</b> shows buyers the honest picture</li>
          </ol>
        </div>
      </div>

      {STATIC && (
        <div className="mode-banner">
          <b>You are using the free online demo.</b> It runs fully in your browser with made-up data and the offline AI rules, so it makes no AWS calls. The same code deploys to AWS (Bedrock, Lambda, API Gateway, DynamoDB, S3, CloudFront) with one command. <a href="#/aws">See how →</a>
        </div>
      )}

      <h2>The features, and where to find them</h2>
      <div className="feature-grid">
        {FEATURES.map((f, i) => (
          <a key={f.id} className="feature-card" href={f.external ? '#/trust' : `#/${f.id}`} target={f.external ? '_blank' : undefined} rel="noreferrer">
            <div className="row between">
              <span className="fc-num">{i + 1}</span>
              <span className="fc-icon">{f.icon}</span>
            </div>
            <h3>{f.name}</h3>
            <span className="fc-alias">{f.alias}</span>
            <p>{f.what}</p>
            <div className="row gap wrap">{f.aws.map((a) => <AwsChip key={a} id={a} />)}</div>
            <span className="fc-go">Open {f.external ? '↗' : '→'}</span>
          </a>
        ))}
        <a className="feature-card aws-card" href="#/aws">
          <div className="row between"><span className="fc-num">☁</span></div>
          <h3>Built on AWS</h3>
          <span className="fc-alias">Architecture</span>
          <p>Which AWS service does what, in plain English, with a diagram.</p>
          <span className="fc-go">Open →</span>
        </a>
      </div>
      {demo && !demo.reviewId && (
        <p className="tiny muted">Quick try: <a href={fullLink(`/#/r/${demo.invite?.token}`)} target="_blank" rel="noreferrer">open Hira's review link</a> (confirmation digits 4050).</p>
      )}
    </div>
  );
}
