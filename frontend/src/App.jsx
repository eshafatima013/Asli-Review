import React, { useCallback, useEffect, useState } from 'react';
import { api, STATIC } from './api.js';
import { FEATURES } from './features.js';
import { Toasts, toast } from './ui.jsx';
import Home from './views/Home.jsx';
import Orders from './views/Orders.jsx';
import OrderModal from './views/OrderModal.jsx';
import Reviews from './views/Reviews.jsx';
import { GapPage, BatchPage, FairPage } from './views/Insights.jsx';
import Start from './views/Start.jsx';
import Aws from './views/Aws.jsx';
import Shield from './views/Shield.jsx';
import Tour from './views/Tour.jsx';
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

const ALIAS = { insights: 'gap' };

function OwnerApp({ hash }) {
  const raw = (hash.match(/^#\/(\w+)/) || [])[1] || 'start';
  const view = ALIAS[raw] || raw;
  const [tourStep, setTourStep] = useState(() => (localStorage.getItem('ar-tour') != null ? +localStorage.getItem('ar-tour') : null));
  useEffect(() => {
    if (tourStep == null) localStorage.removeItem('ar-tour');
    else localStorage.setItem('ar-tour', String(tourStep));
  }, [tourStep]);
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [openOrder, setOpenOrder] = useState(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneOrder, setPhoneOrder] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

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

  const NAV2 = [
    ['start', 'Start here'],
    ['home', 'Dashboard'],
    ...FEATURES.filter((f) => !f.external).map((f, i) => [f.id, `${i + 1}. ${f.name}`]),
    ['aws', '☁ Built on AWS'],
    ['products', 'Listings'],
  ];
  return (
    <div className={`app2 ${phoneOpen ? 'with-phone' : ''}`}>
      <header className="topbar2">
        <a className="logo" href="#/start"><span className="logo-star">★</span> AsliReview</a>
        <div className="tb-mid">
          <span className="pill demo" title="Every buyer, phone number, order and review in this demo is made up">Synthetic demo data</span>
          {STATIC ? (
            <a className="pill offline" href="#/aws" title="This online demo runs in your browser and makes no AWS calls. Click to see the AWS architecture.">Offline demo mode · no AWS calls</a>
          ) : (
            <a className={`pill ai ${state.ai.mode}`} href="#/aws" title={state.ai.lastError || ''}>AI: {state.ai.mode === 'bedrock' ? 'Claude on Amazon Bedrock' : 'offline rules'} · {state.storage === 'dynamodb' ? 'DynamoDB' : 'local data'}</a>
          )}
        </div>
        <div className="tb-right">
          <button className="btn ghost sm" onClick={() => setPhoneOpen((v) => !v)}>📱 {phoneOpen ? 'Hide' : 'Buyer'} phone</button>
          <a className="btn" href="#/trust" target="_blank" rel="noreferrer">Public Trust Page</a>
          <button className="hamburger" aria-label="Menu" onClick={() => setMenuOpen((v) => !v)}>☰</button>
        </div>
      </header>
      <nav className={`navbar2 ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)}>
        {NAV2.map(([id, label]) => (
          <a key={id} href={`#/${id}`} className={`${view === id ? 'active' : ''} ${id === 'aws' ? 'aws' : ''}`}>
            {label}
            {id === 'approvals' && pending > 0 && <span className="badge">{pending}</span>}
            {id === 'cases' && openCases > 0 && <span className="badge red">{openCases}</span>}
          </a>
        ))}
      </nav>
      <main className="main2">
        <section className="demo-guide">
          <div className="demo-bar">
            <button className="db-title" onClick={() => setTourStep(tourStep == null ? 0 : null)}><span className="db-play">▶</span> 3-Minute Hackathon Demo Guide</button>
            <span className="db-sub">· Optional step-by-step presenter cues</span>
            <div className="db-actions">
              <button onClick={() => window.confirm('Reset all demo data?') && act(() => api('/demo/reset', { method: 'POST' }), 'Demo data reset')}>↺ Reset Demo</button>
              <button className="db-strong" onClick={() => setTourStep(tourStep == null ? 0 : null)}>{tourStep == null ? 'Show 11 Demo Beats' : 'Hide Demo Beats'}</button>
            </div>
          </div>
          {tourStep != null && <Tour state={state} step={tourStep} setStep={setTourStep} onClose={() => setTourStep(null)} go={ctx.go} openOrder={setOpenOrder} />}
        </section>
        {view === 'start' && <Start {...ctx} startTour={() => setTourStep(0)} />}
        {view === 'home' && <Home {...ctx} />}
        {view === 'gap' && <GapPage {...ctx} />}
        {view === 'shield' && <Shield {...ctx} />}
        {view === 'batch' && <BatchPage {...ctx} />}
        {view === 'fair' && <FairPage {...ctx} />}
        {view === 'aws' && <Aws {...ctx} />}
        {view === 'orders' && <Orders {...ctx} />}
        {view === 'reviews' && <Reviews {...ctx} />}
        {view === 'cases' && <Cases {...ctx} />}
        {view === 'approvals' && <Approvals {...ctx} />}
        {view === 'products' && <Products {...ctx} />}
      </main>
      <footer className="footer2">
        <span>AsliReview — Karobar, Redefined</span>
        <span>Synthetic demo data · Owner approval required for customer outreach · <a href="#/aws">Built on AWS</a></span>
      </footer>
      {phoneOpen && <Phone state={state} orderId={phoneOrder} setOrderId={setPhoneOrder} onClose={() => setPhoneOpen(false)} />}
      {openOrder && <OrderModal id={openOrder} {...ctx} onClose={() => setOpenOrder(null)} />}
      <Toasts />
    </div>
  );
}
