import React, { useEffect, useState } from 'react';

let pushToast = () => {};
export const toast = (text, kind = 'ok') => pushToast({ text, kind, id: Math.random() });

export function Toasts() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    pushToast = (t) => {
      setItems((x) => [...x, t]);
      setTimeout(() => setItems((x) => x.filter((y) => y.id !== t.id)), 3800);
    };
  }, []);
  return (
    <div className="toasts">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>
      ))}
    </div>
  );
}

export const Stars = ({ n, size = 14 }) => (
  <span className="stars" style={{ fontSize: size }} aria-label={`${n} out of 5`}>
    {'★★★★★'.slice(0, Math.round(n || 0))}
    <span className="off">{'★★★★★'.slice(Math.round(n || 0))}</span>
  </span>
);

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export function Section({ title, right, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && (
        <div className="card-head">
          <h3>{title}</h3>
          <div className="row gap">{right}</div>
        </div>
      )}
      {children}
    </section>
  );
}

const LABEL_ICON = { order_linked: '🔗', buyer_confirmed: '✓', delivery_confirmed: '🚚', evidence_backed: '📷', unverified: '?' };
export function Labels({ labels, info, small }) {
  return (
    <span className="labels">
      {labels.map((l) => {
        const i = info?.[l] || {};
        return (
          <span key={l} className={`label lbl-${l} ${small ? 'small' : ''}`} title={i.means ? `${i.means}\nWhat it does NOT prove: ${i.notProof}` : l}>
            {LABEL_ICON[l]} {i.name || l}
          </span>
        );
      })}
    </span>
  );
}

const ASPECT_NAMES = { fit: 'Size & fit', colour: 'Colour vs photo', fabric: 'Fabric & feel', stitching: 'Stitching', design: 'Print / embroidery', delivery: 'Delivery', packaging: 'Packaging', value: 'Price & value', service: 'Service', wrong_item: 'Wrong item' };
export function Aspects({ aspects, names = ASPECT_NAMES }) {
  if (!aspects?.length) return null;
  return (
    <span className="chips">
      {aspects.map((a) => (
        <span key={a.aspect} className={`chip ${a.polarity === 'neg' ? 'neg' : 'pos'}`} title={a.quote || ''}>
          {a.polarity === 'neg' ? '−' : '+'} {names?.[a.aspect] || a.aspect}
        </span>
      ))}
    </span>
  );
}

export const Src = ({ source }) => (source ? <span className={`src ${source}`}>{source === 'bedrock' ? 'Claude · Bedrock' : source === 'rules' ? 'offline rules' : source}</span> : null);

export function Modal({ onClose, children, wide }) {
  useEffect(() => {
    const on = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`}>
        <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
        {children}
      </div>
    </div>
  );
}

export const CaseChip = ({ status, names }) => <span className={`chip case-${status}`}>{names?.[status] || status}</span>;

export function Bar({ value, max = 100, tone = '' }) {
  return (
    <div className="bar">
      <div className={tone} style={{ width: `${Math.min(100, ((value || 0) / (max || 1)) * 100)}%` }} />
    </div>
  );
}

import { FEATURE, AWS } from './features.js';

export const AwsChip = ({ id }) => (
  <a className="aws-chip" href="#/aws" title={AWS[id]?.job} style={{ borderColor: AWS[id]?.color, color: AWS[id]?.color }}>
    AWS · {id}
  </a>
);

// Header used on every feature page: "04. CODShield — Pre-Dispatch Prevention", a headline, what it does, and its AWS services.
import { FEATURES } from './features.js';
export function FeatureHead({ id, children }) {
  const f = FEATURE[id];
  const n = String(FEATURES.findIndex((x) => x.id === id) + 1).padStart(2, '0');
  return (
    <div className="feature-head">
      <div className="grow">
        <div className="fh-kicker">{n}. {f.name} — {f.alias}</div>
        <h1 className="fh-title">{f.head}</h1>
        <p>{f.what}</p>
        <div className="row gap wrap fh-aws">
          <span className="tiny muted">Runs on:</span>
          {f.aws.map((a) => <AwsChip key={a} id={a} />)}
        </div>
      </div>
      {children && <div className="row gap wrap fh-actions">{children}</div>}
    </div>
  );
}
