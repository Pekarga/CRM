import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './lib/api.js';
import { convert, formatMoney, CURRENCIES } from './lib/domain.js';
import Overview from './views/Overview.jsx';
import Pipeline from './views/Pipeline.jsx';
import Clients from './views/Clients.jsx';
import Planning from './views/Planning.jsx';
import Crew from './views/Crew.jsx';
import Finance from './views/Finance.jsx';
import Growth from './views/Growth.jsx';
import Fleet from './views/Fleet.jsx';
import Operators from './views/Operators.jsx';
import Fbos from './views/Fbos.jsx';
import { QUOTE_STATUS_OLD } from './components/Quote.jsx';
import { DIRECTORY_VERSION, mergeDirectory } from './lib/directory.js';
import logoUrl from './assets/logo.png';
import Settings from './views/Settings.jsx';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const TABS = [
  ['overview', "Vue d'ensemble", Overview], ['pipeline', 'Devis', Pipeline], ['operators', 'Opérateurs', Operators], ['fbo', 'FBO', Fbos], ['clients', 'Clients', Clients],
  ['planning', 'Planning', Planning], ['crew', 'Équipages', Crew], ['finance', 'Suivi des devis', Finance],
  ['growth', 'Croissance', Growth], ['fleet', 'Flotte', Fleet], ['settings', 'Réglages', Settings]
];

export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    api.all().then(async d => {
      // Add the operator directory and its fleets once per directory version, without touching
      // anything the user changed: existing operators only get fields that are still empty.
      if ((d.settings.directoryVersion || 0) < DIRECTORY_VERSION) d = await api.replaceAll(mergeDirectory(d));
      // Quote statuses were renamed in 0.5.0 (Brouillon → Devis, Accepté → Validé).
      if (d.quotes.some(q => QUOTE_STATUS_OLD[q.status])) d = await api.replaceAll({ ...d, quotes: d.quotes.map(q => QUOTE_STATUS_OLD[q.status] ? { ...q, status: QUOTE_STATUS_OLD[q.status] } : q) });
      setData(d);
    }).catch(e => setLoadError(String(e.message || e)));
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);

  const run = useCallback(async p => { try { setData(await p); } catch (e) { setToast('Erreur : ' + (e.message || e)); throw e; } }, []);

  const ctx = useMemo(() => {
    if (!data) return null;
    const cur = data.settings.displayCurrency;
    const rates = data.settings.rates;
    return {
      data, tab, setTab, notify: setToast,
      cur,
      // Amount converted into the display currency.
      inCur: (amount, from = 'EUR') => convert(amount, from || 'EUR', cur, rates),
      money: (amount, from = 'EUR') => formatMoney(convert(amount, from || 'EUR', cur, rates), cur),
      native: (amount, currency) => formatMoney(amount, currency || 'EUR'),
      save: (collection, item) => run(api.upsert(collection, item)),
      remove: (collection, id) => run(api.remove(collection, id)),
      setSettings: patch => run(api.settings(patch)),
      replaceAll: d => run(api.replaceAll(d)),
      reload: () => api.all().then(setData),
      byId: (collection, id) => data[collection].find(x => x.id === id)
    };
  }, [data, tab, run]);

  if (loadError) return <div className="empty"><h2>Impossible d'ouvrir les données</h2><p>{loadError}</p></div>;
  if (!ctx) return <div className="empty">Chargement…</div>;
  const View = TABS.find(t => t[0] === tab)[2];

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <div className="top">
          <div className="brand"><img src={logoUrl} alt="One Sky, Many Worlds" className="logo-img" /><span className="sub" style={{ fontWeight: 600 }}>CRM</span></div>
          <nav className="tabs" role="tablist">
            {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>)}
          </nav>
          <div className="seg" title="Devise d'affichage des totaux">
            {Object.entries(CURRENCIES).map(([k, c]) => <button key={k} aria-pressed={ctx.cur === k} onClick={() => ctx.setSettings({ displayCurrency: k })}>{c.symbol}</button>)}
          </div>
        </div>
        <main><View /></main>
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </Ctx.Provider>
  );
}
