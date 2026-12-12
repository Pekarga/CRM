import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './lib/api.js';
import { convert, formatMoney, CURRENCIES, crewAlerts } from './lib/domain.js';
import { Icon } from './components/Icon.jsx';
import Overview from './views/Overview.jsx';
import Pipeline from './views/Pipeline.jsx';
import Clients from './views/Clients.jsx';
import Planning from './views/Planning.jsx';
import Crew from './views/Crew.jsx';
// The live map (Leaflet + country outlines) loads only when its screen opens.
const JetsAround = lazy(() => import('./views/JetsAround.jsx'));
import Finance from './views/Finance.jsx';
import Growth from './views/Growth.jsx';
import Fleet from './views/Fleet.jsx';
import Operators from './views/Operators.jsx';
import Fbos from './views/Fbos.jsx';
import { QUOTE_STATUS_OLD } from './components/Quote.jsx';
import { DIRECTORY_VERSION, mergeDirectory } from './lib/directory.js';
import logoUrl from './assets/logo.png';
import iconUrl from './assets/icon.png';
import Settings from './views/Settings.jsx';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const TABS = [
  ['overview', "Vue d'ensemble", Overview, 'home'], ['pipeline', 'Devis', Pipeline, 'search'], ['finance', 'Suivi des devis', Finance, 'file'], ['clients', 'Clients', Clients, 'users'],
  ['operators', 'Opérateurs', Operators, 'building'], ['fleet', 'Flotte', Fleet, 'plane'], ['fbo', 'FBO', Fbos, 'pin'],
  ['planning', 'Planning', Planning, 'calendar'], ['crew', 'Équipages', Crew, 'badge'], ['jets', 'Jet autour de moi', JetsAround, 'radar'],
  ['growth', 'Croissance', Growth, 'chart'], ['settings', 'Réglages', Settings, 'settings']
];
// Sections of the side menu, in the order a broker uses them.
const GROUPS = [
  ['Courtage', ['overview', 'pipeline', 'finance', 'clients']],
  ['Annuaire', ['operators', 'fleet', 'fbo']],
  ['Exploitation', ['planning', 'crew', 'jets']],
  ['Pilotage', ['growth']]
];
const TAB_KEY = 'onesky-tab';

export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(() => { try { const t = localStorage.getItem(TAB_KEY); return TABS.some(x => x[0] === t) ? t : 'overview'; } catch { return 'overview'; } });
  useEffect(() => { try { localStorage.setItem(TAB_KEY, tab); } catch { /* ignore */ } document.querySelector('main')?.scrollTo(0, 0); }, [tab]);
  // Rows and cards that open a record are focusable: Enter or Space opens them like a click.
  useEffect(() => {
    const k = e => { const el = e.target; if ((e.key === 'Enter' || e.key === ' ') && el instanceof HTMLElement && el.matches('.click, .card')) { e.preventDefault(); el.click(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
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

  const badges = {
    finance: data.quotes.filter(q => q.status === 'Devis' || q.status === 'Envoyé').length,
    crew: crewAlerts(data.crew, data.flights).length
  };
  const NavItem = ([k, label, , icon]) => (
    <button key={k} className="nav-item" aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)} title={label}>
      <Icon name={icon} /><span className="nav-label">{label}</span>
      {badges[k] ? <span className="nav-badge" aria-label={`${badges[k]} à traiter`}>{badges[k]}</span> : null}
    </button>
  );
  const byKey = k => TABS.find(t => t[0] === k);

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <aside className="side">
          <button type="button" className="brand" onClick={() => setTab('overview')} title="Vue d'ensemble" aria-label="One Sky, Many Worlds : retour à la vue d'ensemble"><img src={logoUrl} alt="" className="logo-img" /><img src={iconUrl} alt="" className="logo-icon" /></button>
          <nav className="nav" aria-label="Menu principal">
            {GROUPS.map(([g, keys]) => (
              <div className="nav-group" key={g}><div className="nav-title">{g}</div>{keys.map(k => NavItem(byKey(k)))}</div>
            ))}
          </nav>
          <div className="side-foot">
            {NavItem(byKey('settings'))}
            <div className="cur-block">
              <span className="nav-title" id="cur-label">Devise d'affichage</span>
              <div className="seg" role="group" aria-labelledby="cur-label">
                {Object.entries(CURRENCIES).map(([k, c]) => <button key={k} aria-pressed={ctx.cur === k} title={c.label} onClick={() => ctx.setSettings({ displayCurrency: k })}>{c.symbol}</button>)}
              </div>
            </div>
            <div className="app-version" title="Version de l'application">One Sky CRM v{__APP_VERSION__}</div>
          </div>
        </aside>
        <main><Suspense fallback={<div className="empty">Chargement…</div>}><View /></Suspense></main>
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </Ctx.Provider>
  );
}
