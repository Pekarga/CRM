import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
// Icon shown on a category button when the open module is in another category.
const GROUP_ICONS = { Courtage: 'file', Annuaire: 'building', Exploitation: 'plane', Pilotage: 'chart' };
const TAB_KEY = 'onesky-tab';
const GROUP_NAMES = GROUPS.map(g => g[0]);

// Keyboard in the module menus, as in a native menu: ↑ ↓ move, Début/Fin jump, ← → open the
// neighbouring category, Échap closes and returns to its button. ↓ on a closed button opens it.
function menuKeys(e, open, setOpen, root) {
  if (!root) return;
  const focusBtn = g => root.querySelector(`[data-group="${g}"]`)?.focus();
  if (!open) {
    const g = e.target instanceof HTMLElement ? e.target.dataset.group : null;
    if (g && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setOpen(g); }
    return;
  }
  const items = [...root.querySelectorAll('.mod-menu .nav-item')];
  const i = items.indexOf(document.activeElement);
  const to = n => { e.preventDefault(); items[(n + items.length) % items.length]?.focus(); };
  if (e.key === 'Escape') { e.preventDefault(); setOpen(false); focusBtn(open); }
  else if (e.key === 'ArrowDown') to(i + 1);
  else if (e.key === 'ArrowUp') to(i < 0 ? items.length - 1 : i - 1);
  else if (e.key === 'Home') to(0);
  else if (e.key === 'End') to(items.length - 1);
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const n = GROUP_NAMES.indexOf(open) + (e.key === 'ArrowRight' ? 1 : -1);
    setOpen(GROUP_NAMES[(n + GROUP_NAMES.length) % GROUP_NAMES.length]);
  }
  else if (e.key === 'Tab') setOpen(false);
}

export default function App() {
  const [data, setData] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  // The module menu closes on a click outside it; opening it puts focus on the current module.
  useEffect(() => {
    if (!menuOpen) return;
    const out = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', out);
    (menuRef.current?.querySelector('.mod-menu [aria-current=page]') || menuRef.current?.querySelector('.mod-menu .nav-item'))?.focus();
    return () => document.removeEventListener('mousedown', out);
  }, [menuOpen]);
  const [tab, setTab] = useState(() => { try { const t = localStorage.getItem(TAB_KEY); return TABS.some(x => x[0] === t) ? t : 'overview'; } catch { return 'overview'; } });
  useEffect(() => { try { localStorage.setItem(TAB_KEY, tab); } catch { /* ignore */ } document.querySelector('main')?.scrollTo(0, 0); }, [tab]);
  // Commands from the native menu bar (Réglages… ⌘, and the modules ⌘1 to ⌘9).
  useEffect(() => window.aerodesk?.onNavigate?.(t => { if (TABS.some(x => x[0] === t)) { setTab(t); setMenuOpen(false); } }), []);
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
    <button key={k} type="button" role="menuitem" className="nav-item" aria-current={tab === k ? 'page' : undefined} onClick={() => { setTab(k); setMenuOpen(false); }}>
      <Icon name={icon} /><span className="nav-label">{label}</span>
      {badges[k] ? <span className="nav-badge" aria-label={`${badges[k]} à traiter`}>{badges[k]}</span> : null}
    </button>
  );
  const byKey = k => TABS.find(t => t[0] === k);
  const current = byKey(tab);

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <header className="topbar">
          <button type="button" className="brand" onClick={() => { setTab('overview'); setMenuOpen(false); }} title="Vue d'ensemble" aria-label="One Sky, Many Worlds : retour à la vue d'ensemble"><img src={iconUrl} alt="" className="logo-icon" /></button>
          <div className="top-main">
            <div className="top-title"><strong>One Sky CRM</strong><span>One Sky, Many Worlds</span></div>
            <nav className="mod-wrap" ref={menuRef} aria-label="Menu principal" onKeyDown={e => menuKeys(e, menuOpen, setMenuOpen, menuRef.current)}>
              {GROUPS.map(([g, keys]) => {
                const open = menuOpen === g;
                const here = keys.includes(tab) ? byKey(tab) : null;
                const count = keys.reduce((n, k) => n + (badges[k] || 0), 0);
                return (
                  <div className="mod-cat" key={g}>
                    <button type="button" className="mod-btn" data-group={g} aria-haspopup="menu" aria-expanded={open} aria-current={here ? 'true' : undefined} aria-controls={`mod-${g}`} onClick={() => setMenuOpen(open ? false : g)}>
                      <Icon name={here ? here[3] : GROUP_ICONS[g]} /><span className="mod-current">{g}{here ? <span className="mod-sub"> · {here[1]}</span> : null}</span>
                      {count && !open ? <span className="mod-dot" aria-label={`${count} à traiter`}>{count}</span> : null}
                      <Icon name="down" size={16} />
                    </button>
                    {open && (
                      <div className="mod-menu" id={`mod-${g}`} role="menu" aria-label={g}>
                        {keys.map(k => NavItem(byKey(k)))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
          <div className="top-right">
            <div className="top-links">
              <div className="cur-block">
                <span className="top-label" id="cur-label">Devise</span>
                <div className="seg" role="group" aria-labelledby="cur-label">
                  {Object.entries(CURRENCIES).map(([k, c]) => <button key={k} type="button" aria-pressed={ctx.cur === k} title={c.label} onClick={() => ctx.setSettings({ displayCurrency: k })}>{c.symbol}</button>)}
                </div>
              </div>
              <button type="button" className="top-link" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => { setTab('settings'); setMenuOpen(false); }}><Icon name="settings" size={16} />Réglages</button>
            </div>
            <div className="app-version" title="Version de l'application">One Sky CRM v{__APP_VERSION__}</div>
          </div>
        </header>
        <main><Suspense fallback={<div className="empty">Chargement…</div>}><View /></Suspense></main>
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </Ctx.Provider>
  );
}
