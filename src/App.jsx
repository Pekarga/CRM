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
import { OPERATOR_SEED } from './lib/operators-seed.js';
import Settings from './views/Settings.jsx';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const TABS = [
  ['overview', "Vue d'ensemble", Overview], ['pipeline', 'Pipeline', Pipeline], ['operators', 'Opérateurs', Operators], ['clients', 'Clients', Clients],
  ['planning', 'Planning', Planning], ['crew', 'Équipages', Crew], ['finance', 'Finance', Finance],
  ['growth', 'Croissance', Growth], ['fleet', 'Flotte', Fleet], ['settings', 'Réglages', Settings]
];

export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    api.all().then(async d => {
      // First launch of a version with the directory: add the starting list of operators once.
      if (!d.settings.operatorsSeeded) {
        const ids = new Set(d.operators.map(o => o.name.toLowerCase()));
        const add = OPERATOR_SEED.filter(o => !ids.has(o.name.toLowerCase())).map(o => ({ ...o, id: crypto.randomUUID(), createdAt: new Date().toISOString() }));
        d = await api.replaceAll({ ...d, operators: [...d.operators, ...add], settings: { ...d.settings, operatorsSeeded: true } });
      }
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
          <div className="brand"><div className="logo"><svg width="17" height="17" viewBox="0 0 24 24"><path d="M2 13l8-2 5-8h2l-2 8 5 1 2-3h2l-1 5 1 5h-2l-2-3-5 1 2 8h-2l-5-8-8-2z" fill="var(--pillink)" /></svg></div>AeroDesk</div>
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
