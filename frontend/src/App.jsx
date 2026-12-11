import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { Toasts, toast } from './ui.jsx';
import Home from './views/Home.jsx';
import Orders from './views/Orders.jsx';
import OrderModal from './views/OrderModal.jsx';
import Reviews from './views/Reviews.jsx';
import Insights from './views/Insights.jsx';
import Cases from './views/Cases.jsx';
import Approvals from './views/Approvals.jsx';
import Products from './views/Products.jsx';
import Phone from './views/Phone.jsx';
import Trust from './views/Trust.jsx';
import ReviewForm from './views/ReviewForm.jsx';
import FollowUp from './views/FollowUp.jsx';

function useHash() {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const on = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();
  if (hash.startsWith('#/trust')) return <Trust />;
  let m = hash.match(/^#\/r\/([\w-]+)/);
  if (m) return <ReviewForm token={m[1]} />;
  m = hash.match(/^#\/f\/([\w-]+)/);
  if (m) return <FollowUp token={m[1]} />;
  return <OwnerApp hash={hash} />;
}

const NAV = [
  ['home', 'Overview', '◉'],
  ['orders', 'Orders · AsliProof', '▤'],
  ['reviews', 'Reviews', '★'],
  ['insights', 'Insights', '◎'],
  ['cases', 'Complaint cases', '⟳'],
  ['approvals', 'Approvals', '✉'],
  ['products', 'Listings', '▦'],
];

function OwnerApp({ hash }) {
  const view = (hash.match(/^#\/(\w+)/) || [])[1] || 'home';
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [openOrder, setOpenOrder] = useState(null);
  const [phoneOpen, setPhoneOpen] = useState(window.innerWidth > 1280);
  const [phoneOrder, setPhoneOrder] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setState(await api('/state'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  const act = useCallback(
    async (fn, ok) => {
      try {
        const r = await fn();
        if (ok) toast(ok);
        await refresh();
        return r;
      } catch (e) {
        toast(e.message, 'error');
        return null;
      }
    },
    [refresh]
  );

  if (!state)
    return (
      <div className="loading">
        <div className="logo big">AsliReview</div>
        <p>{error ? `Can't reach the server: ${error}` : 'Loading…'}</p>
      </div>
    );

  const showPhone = (orderId) => {
    setPhoneOrder(orderId);
    setPhoneOpen(true);
  };
  const ctx = { state, refresh, act, openOrder: setOpenOrder, go: (v) => (window.location.hash = `#/${v}`), showPhone };
  const pending = state.drafts.length;
  const openCases = state.caseMetrics.open;

  return (
    <div className={`shell ${phoneOpen ? 'with-phone' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <span className="logo">AsliReview</span>
          <span className="shop">{state.settings.shopName} · {state.settings.city}</span>
        </div>
        <div className="top-right">
          <span className="pill demo" title="Every buyer, phone number, order and review in this demo is made up">Demo data · made-up</span>
          <span className={`pill ai ${state.ai.mode}`} title={state.ai.lastError || (state.ai.mode === 'bedrock' ? `Model: ${state.ai.model} (${state.ai.region})` : 'Rules engine for Roman Urdu / Urdu / English')}>
            AI: {state.ai.mode === 'bedrock' ? 'Claude on Amazon Bedrock' : 'offline rules'}
          </span>
          <span className="pill store" title="Where records and photos are stored">{state.storage === 'dynamodb' ? 'DynamoDB' : state.storage === 'local-file' ? 'Local file' : 'Browser demo'} · {state.photoStorage === 's3' ? 'S3 photos' : 'inline photos'}</span>
          <a className="btn ghost sm" href="#/trust" target="_blank" rel="noreferrer">Public trust page ↗</a>
          <button className="btn ghost sm" onClick={() => setPhoneOpen((v) => !v)}>{phoneOpen ? 'Hide' : 'Show'} buyer phone</button>
          <button className="btn ghost sm" onClick={() => window.confirm('Reset all demo data?') && act(() => api('/demo/reset', { method: 'POST' }), 'Demo data reset')}>
            Reset demo
          </button>
        </div>
      </header>
      <nav className="sidenav">
        {NAV.map(([id, label, icon]) => (
          <a key={id} href={`#/${id}`} className={view === id ? 'active' : ''}>
            <span className="ic">{icon}</span>
            {label}
            {id === 'approvals' && pending > 0 && <span className="badge">{pending}</span>}
            {id === 'cases' && openCases > 0 && <span className="badge red">{openCases}</span>}
          </a>
        ))}
        <div className="nav-foot">
          <p className="tiny muted"><b>Owner approves every message.</b> WhatsApp is simulated in this demo: nothing is sent to a real number.</p>
        </div>
      </nav>
      <main className="main">
        {view === 'home' && <Home {...ctx} />}
        {view === 'orders' && <Orders {...ctx} />}
        {view === 'reviews' && <Reviews {...ctx} />}
        {view === 'insights' && <Insights {...ctx} />}
        {view === 'cases' && <Cases {...ctx} />}
        {view === 'approvals' && <Approvals {...ctx} />}
        {view === 'products' && <Products {...ctx} />}
      </main>
      {phoneOpen && <Phone state={state} orderId={phoneOrder} setOrderId={setPhoneOrder} onClose={() => setPhoneOpen(false)} />}
      {openOrder && <OrderModal id={openOrder} {...ctx} onClose={() => setOpenOrder(null)} />}
      <Toasts />
    </div>
  );
}
