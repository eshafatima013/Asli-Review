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
          <a className="logo" href="#/start"><span className="logo-star">★</span> AsliReview</a>
          <span className="shop">{state.settings.shopName} · {state.settings.city}</span>
        </div>
        <div className="top-right">
          <span className="pill demo" title="Every buyer, phone number, order and review in this demo is made up">Demo data · made-up</span>
          {STATIC && <a className="pill offline" href="#/aws" title="This online demo runs in your browser and makes no AWS calls. Click to see the AWS architecture.">Offline demo mode · no AWS calls</a>}
          <span className={`pill ai ${state.ai.mode}`} title={state.ai.lastError || (state.ai.mode === 'bedrock' ? `Model: ${state.ai.model} (${state.ai.region})` : 'Rules engine for Roman Urdu / Urdu / English')}>
            AI: {state.ai.mode === 'bedrock' ? 'Claude on Amazon Bedrock' : 'offline rules'}
          </span>
          <span className="pill store" title="Where records and photos are stored">{state.storage === 'dynamodb' ? 'DynamoDB' : state.storage === 'local-file' ? 'Local file' : 'Browser demo'} · {state.photoStorage === 's3' ? 'S3 photos' : 'inline photos'}</span>
          <a className="btn ghost sm" href="#/aws">☁ AWS</a>
          <a className="btn sm" href="#/trust" target="_blank" rel="noreferrer">Public Trust Page</a>
          <button className="btn ghost sm" onClick={() => setPhoneOpen((v) => !v)}>📱 {phoneOpen ? 'Hide' : 'Buyer'} phone</button>
        </div>
      </header>
      <nav className="sidenav">
        <a href="#/start" className={view === 'start' ? 'active' : ''}><span className="ic">⌂</span>Start here</a>
        <a href="#/home" className={view === 'home' ? 'active' : ''}><span className="ic">◉</span>Dashboard</a>
        <button className="nav-tour" onClick={() => setTourStep(0)}>▶ Guided demo</button>
        <div className="nav-group">Features</div>
        {FEATURES.map((f, i) =>
          f.external ? (
            <a key={f.id} href="#/trust" target="_blank" rel="noreferrer"><span className="ic">{i + 1}</span>{f.name} ↗</a>
          ) : (
            <a key={f.id} href={`#/${f.id}`} className={view === f.id ? 'active' : ''}>
              <span className="ic">{i + 1}</span>
              {f.name}
              {f.id === 'approvals' && pending > 0 && <span className="badge">{pending}</span>}
              {f.id === 'cases' && openCases > 0 && <span className="badge red">{openCases}</span>}
            </a>
          )
        )}
        <div className="nav-group">More</div>
        <a href="#/aws" className={`aws-nav ${view === 'aws' ? 'active' : ''}`}><span className="ic">☁</span>Built on AWS</a>
        <a href="#/products" className={view === 'products' ? 'active' : ''}><span className="ic">▦</span>Product listings</a>
        <div className="nav-foot">
          <p className="tiny muted"><b>Owner approves every message.</b> WhatsApp is simulated: nothing is sent to a real number.</p>
        </div>
      </nav>
      <main className="main">
        <div className="demo-bar">
          <button className="db-title" onClick={() => setTourStep(0)}><span className="db-play">▶</span> 3-Minute Hackathon Demo Guide</button>
          <span className="db-sub">· Optional step-by-step presenter cues</span>
          <div className="db-actions">
            <button onClick={() => window.confirm('Reset all demo data?') && act(() => api('/demo/reset', { method: 'POST' }), 'Demo data reset')}>↺ Reset Demo</button>
            <button className="db-strong" onClick={() => setTourStep(tourStep == null ? 0 : null)}>{tourStep == null ? 'Show 11 Demo Steps' : 'Hide Demo Steps'}</button>
          </div>
        </div>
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
      {phoneOpen && <Phone state={state} orderId={phoneOrder} setOrderId={setPhoneOrder} onClose={() => setPhoneOpen(false)} />}
      {openOrder && <OrderModal id={openOrder} {...ctx} onClose={() => setOpenOrder(null)} />}
      {tourStep != null && <Tour state={state} step={tourStep} setStep={setTourStep} onClose={() => setTourStep(null)} go={ctx.go} openOrder={setOpenOrder} />}
      <Toasts />
    </div>
  );
}
