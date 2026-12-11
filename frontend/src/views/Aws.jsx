import React from 'react';
import { STATIC } from '../api.js';
import { AWS, FEATURES } from '../features.js';

const Box = ({ id, sub }) => (
  <div className="arch-box" style={{ borderColor: AWS[id].color }}>
    <b style={{ color: AWS[id].color }}>{AWS[id].name}</b>
    <span>{sub}</span>
  </div>
);

export default function Aws({ state }) {
  const live = state.ai.mode === 'bedrock';
  return (
    <div className="page">
      <div className="feature-head">
        <div className="fh-icon">☁</div>
        <div>
          <h1>Built on AWS</h1>
          <p>AsliReview runs on six AWS services. Each one has a real job, shown below.</p>
        </div>
      </div>

      <div className={`mode-banner ${STATIC ? '' : live ? 'ok' : ''}`}>
        {STATIC ? (
          <>
            <b>This online demo is in offline demo mode.</b> It runs completely inside your browser (GitHub Pages) with made-up data, so it makes <b>no AWS calls</b>: the AI part uses a built-in Roman Urdu rules engine instead of Bedrock, and data is kept in your browser instead of DynamoDB. The deployed version uses the exact same code on AWS, created by <code>scripts/deploy.sh</code>.
          </>
        ) : (
          <>
            <b>Right now:</b> AI = {live ? `Claude on Amazon Bedrock (${state.ai.model}, ${state.ai.region})` : 'offline rules (no AWS credentials found)'} · data = {state.storage === 'dynamodb' ? 'Amazon DynamoDB' : 'local file'} · photos = {state.photoStorage === 's3' ? 'Amazon S3' : 'inline'}.
          </>
        )}
      </div>

      <section className="card">
        <h3>How a request flows</h3>
        <div className="arch">
          <div className="arch-col">
            <div className="arch-box user"><b>Owner</b><span>dashboard</span></div>
            <div className="arch-box user"><b>Buyer</b><span>review link, trust page</span></div>
          </div>
          <div className="arch-arrow">→</div>
          <div className="arch-col"><Box id="CloudFront" sub="one HTTPS link" /></div>
          <div className="arch-arrow">→</div>
          <div className="arch-col">
            <Box id="S3" sub="web app files" />
            <Box id="API Gateway" sub="/api/* requests" />
          </div>
          <div className="arch-arrow">→</div>
          <div className="arch-col"><Box id="Lambda" sub="all business logic" /></div>
          <div className="arch-arrow">→</div>
          <div className="arch-col">
            <Box id="Bedrock" sub="AI: reads reviews, drafts messages" />
            <Box id="DynamoDB" sub="orders, reviews, cases" />
            <Box id="S3" sub="packing & buyer photos" />
          </div>
        </div>
      </section>

      <section className="card table-card">
        <table className="table aws-table">
          <thead><tr><th>AWS service</th><th>Its job in AsliReview</th><th>Used by</th><th>Code</th></tr></thead>
          <tbody>
            {Object.entries(AWS).map(([id, a]) => (
              <tr key={id}>
                <td><b style={{ color: a.color }}>{a.name}</b></td>
                <td>{a.job}</td>
                <td className="tiny">{FEATURES.filter((f) => f.aws.includes(id)).map((f) => f.name).join(', ') || 'Whole app'}</td>
                <td className="tiny"><code>{a.code}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Example: one review, step by step</h3>
        <ol className="flow-steps">
          <li>The buyer opens the review link. <b>CloudFront</b> serves the page from <b>S3</b>.</li>
          <li>They submit "Quality achi hai lekin size bohat tight hai". The request goes through <b>API Gateway</b> to <b>Lambda</b>.</li>
          <li>Lambda checks the order in <b>DynamoDB</b> and computes the labels (Order-linked, Buyer-confirmed…). This is plain code, not AI.</li>
          <li>Lambda asks <b>Bedrock (Claude)</b> what the review says: + fabric, − fit (tight). If Bedrock is unavailable, the rules engine answers instead.</li>
          <li>The review and any photo are saved (<b>DynamoDB</b>, photo in <b>S3</b>). Lambda recounts the size-M pattern and, if a complaint, opens a case.</li>
        </ol>
        <p className="tiny muted">Cost: everything is pay-per-use. Nothing runs when there are no orders or reviews.</p>
      </section>
    </div>
  );
}
