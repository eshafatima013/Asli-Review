import React, { useEffect } from 'react';
import { fullLink } from '../api.js';

// Guided demo: a small panel that walks through the whole story, one feature at a time.
export function tourSteps(state) {
  const demo = state.orders.find((o) => o.demoNote);
  return [
    { view: 'home', title: 'The owner dashboard', text: 'Top row: verified rating, how many buyers were invited to review, recurring problems and open complaints. The owner brief lists what to do today.' },
    { view: 'orders', title: 'Orders & proof (AsliProof)', text: `Click order ${demo?.id || 'ZQ-1042'} (Hira Aslam, kurta size M). The timeline shows the listing she saw, the packing photo and the courier delivery, each with its source.`, action: demo && { label: `Open ${demo.id}`, open: demo.id } },
    { view: 'orders', title: 'Leave a review as the buyer', text: 'This opens Hira’s one-time review link in a new tab. Give 3 stars, write "Quality achi hai lekin size bohat tight hai", type 4050 to confirm, and submit. Then come back to this tab.', action: demo?.invite && !demo.reviewId && { label: 'Open buyer review link ↗', href: fullLink(`/#/r/${demo.invite.token}`) } },
    { view: 'reviews', title: 'Verified reviews', text: 'The new review is at the top with its labels (Order-linked, Buyer-confirmed…). Hover a label to see what it proves and what it does not. The AI reading shows + fabric, − fit (tight).' },
    { view: 'gap', title: 'ExpectationGap', text: 'The listing says "Relaxed fit, true to size", but most size-M buyers say tight. Press "Confirm issue & turn on CODShield" on the size-M signal.' },
    { view: 'shield', title: 'CODShield', text: 'Press "Test order, size M". It is flagged straight away and a Roman Urdu size-check message is drafted. Try size L too: it is not flagged.' },
    { view: 'approvals', title: 'Approvals', text: 'Nothing goes to a buyer without your OK. Edit or translate the message, then "Approve & send". It appears on the simulated buyer phone.' },
    { view: 'batch', title: 'BatchWatch', text: 'Batch B-08 has stitching complaints on 5 of 13 orders; the other batch has none. Time to inspect that stock.' },
    { view: 'fair', title: 'FairFeedback', text: 'Shows if every delivered order was invited to review. Here it flags that the seller’s own pasted reviews average 5★ but invited ones 3.7★.' },
    { view: 'cases', title: 'Complaint cases', text: 'Press "Draft response" on an open case, then "Approve action & reply". It only becomes resolved when the buyer clicks "Haan, hal ho gaya".' },
    { view: 'aws', title: 'Built on AWS', text: 'Which AWS service does what: Bedrock for the AI, Lambda + API Gateway for the logic, DynamoDB for data, S3 for photos, CloudFront for the link. Finally, open the public trust page.', action: { label: 'Open public trust page ↗', href: '#/trust' } },
  ];
}

const TIMES = ['0:00', '0:15', '0:30', '0:50', '1:10', '1:30', '1:50', '2:05', '2:20', '2:35', '2:50'];

export default function Tour({ state, step, setStep, go, openOrder }) {
  const steps = tourSteps(state);
  const s = steps[step];
  useEffect(() => {
    if (s) go(s.view);
  }, [step]);
  if (!s) return null;
  return (
    <div className="beats">
      <div className="beat-grid">
        {steps.map((b, i) => (
          <button key={i} className={`beat ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => setStep(i)}>
            <span className="beat-time">{TIMES[i]}</span>
            <span className="beat-title">{i + 1}. {b.title}</span>
          </button>
        ))}
      </div>
      <div className="beat-talk">
        <p><b>Step {step + 1} talking point:</b> {s.text}</p>
        <div className="row gap wrap">
          {s.action && (s.action.href ? (
            <a className="btn sm" href={s.action.href} target="_blank" rel="noreferrer">{s.action.label}</a>
          ) : (
            <button className="btn sm" onClick={() => openOrder(s.action.open)}>{s.action.label}</button>
          ))}
          <button className="btn ghost sm" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
          {step < steps.length - 1 && <button className="btn dark sm" onClick={() => setStep(step + 1)}>Next beat →</button>}
        </div>
      </div>
    </div>
  );
}
