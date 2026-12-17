import { useState } from 'react';
import { useApp } from '../App.jsx';
import { ACTIVITIES, isOpen, today, addressee, withCivility } from '../lib/domain.js';
import { LOG_TYPES, relativeDay, monthlySeries, cumulativeSeries, dealAircraft, preferredAircraft, preferredFbos, activityLog, currentDeal, clientRows, wonThisMonth, initials } from '../lib/overview.js';
import { Empty, FormModal } from '../components/ui.jsx';
import { Icon } from '../components/Icon.jsx';
import { api } from '../lib/api.js';
import { buildSample } from '../lib/sample.js';
import { DealSheet, dealFields } from './Pipeline.jsx';
import { QuoteEditor, quoteFromDeal } from '../components/Quote.jsx';

// Overview laid out on ABDEL's model (2026-12-17): four KPI cards with a trend line, the deals
// board, the client directory, and on the right the selected client's sheet with a quick log.

const BOARD_STAGES = 4; // the last stage (flight done / sale closed) is counted in the KPI cards
const CARDS_PER_COL = 3;
const TIER = { 'Société': 'a', 'Particulier': 'b', 'Broker partenaire': 'c' };

function Spark({ values }) {
  const max = Math.max(1, ...values), min = Math.min(...values);
  const w = 56, h = 24, span = Math.max(1, max - min);
  const pts = values.map((v, i) => [values.length > 1 ? (i / (values.length - 1)) * w : w, h - 3 - ((v - min) / span) * (h - 6)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <svg className="spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={`${d} L${w} ${h} L0 ${h} Z`} className="area" />
      <path d={d} className="line" />
    </svg>
  );
}

function Kpi({ label, value, extra, series }) {
  return (
    <div className="ov-kpi">
      <span className="lbl">{label}</span>
      <div className="val"><b>{value}</b>{series && <Spark values={series} />}</div>
      {extra && <span className="ext">{extra}</span>}
    </div>
  );
}

export default function Overview() {
  const app = useApp();
  const { data, money, inCur, cur, byId, setTab, save, replaceAll, notify } = app;
  const [selId, setSelId] = useState(null);
  const [deal, setDeal] = useState(null);
  const [adding, setAdding] = useState(null);
  const [quote, setQuote] = useState(null);
  const [logForm, setLogForm] = useState(null);

  const isEmpty = ['clients', 'deals', 'flights', 'crew', 'aircraft', 'invoices'].every(k => data[k].length === 0);
  if (isEmpty) return (
    <Empty title="Aucune donnée pour l’instant"
      text="Votre CRM est vide. Commencez par ajouter un client, ou chargez des données d'exemple pour découvrir chaque écran (vous pourrez les effacer dans Réglages)."
      action="Charger les données d'exemple" onAction={async () => { await replaceAll({ ...buildSample(data.settings, data.operators), opAircraft: data.opAircraft, fbos: data.fbos }); notify("Données d'exemple chargées"); }} />
  );

  const t = today();
  const enabled = Object.keys(ACTIVITIES).filter(a => (data.settings.activities || ['broker']).includes(a));
  const act = enabled.includes('broker') ? 'broker' : (enabled[0] || 'broker');
  const deals = data.deals.filter(d => enabled.includes(d.activity));
  const open = deals.filter(isOpen);
  const won = wonThisMonth(deals, t);
  const newClients = data.clients.filter(c => String(c.createdAt || '').slice(0, 7) === t.slice(0, 7)).length;
  const sum = list => list.reduce((s, d) => s + inCur(d.amount, d.currency), 0);

  const rows = clientRows(data, enabled, t);
  const sel = byId('clients', selId) || rows.find(r => r.deal && isOpen(r.deal))?.client || rows[0]?.client || null;

  const boardDeals = deals.filter(d => d.activity === act && isOpen(d));
  const stages = ACTIVITIES[act].stages.slice(0, BOARD_STAGES);

  const newRequest = (stage = 0, clientId = '') => setAdding({ activity: act, stage, clientId, currency: cur, closeDate: '', amount: '' });

  return (
    <div className="ov">
      <h1 className="sr-only">Vue d'ensemble</h1>
      <div className="ov-main">
        <div className="ov-kpis">
          <Kpi label="Clients" value={data.clients.length}
            extra={newClients ? <span className="up">+{newClients} ce mois-ci</span> : 'aucun nouveau ce mois-ci'}
            series={cumulativeSeries(data.clients, c => c.createdAt, 6, t)} />
          <Kpi label="Demandes en cours" value={open.length} extra={`dont ${open.filter(d => d.stage === 0).length} nouvelles`}
            series={monthlySeries(deals, d => [d.createdAt], 6, t)} />
          <Kpi label="Valeur du pipeline" value={money(sum(open), cur)} extra="affaires ouvertes, montant total"
            series={monthlySeries(open, d => [d.createdAt, inCur(d.amount, d.currency)], 6, t)} />
          <Kpi label="Affaires conclues ce mois-ci" value={won.length} extra={money(sum(won), cur)}
            series={monthlySeries(deals.filter(d => !d.lost && d.stage === 4), d => [d.closeDate], 6, t)} />
        </div>

        <section className="ov-panel">
          <div className="ov-ph"><h2>Pipeline des demandes de vol</h2><button type="button" className="link" onClick={() => setTab('pipeline')}>Tout voir<Icon name="chevron" size={14} /></button></div>
          <div className="ov-board">
            {stages.map((s, i) => {
              const list = boardDeals.filter(d => d.stage === i).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
              return (
                <div key={s} className="ov-col" style={{ '--c': `var(--stage-${i})` }}>
                  <div className="ov-colh"><b>{s} <span>({list.length})</span></b>
                    <button type="button" className="icon-btn" aria-label={`Nouvelle demande : ${s}`} title="Nouvelle demande" disabled={!data.clients.length} onClick={() => newRequest(i)}><Icon name="plus" size={16} /></button>
                  </div>
                  {list.slice(0, CARDS_PER_COL).map(d => {
                    const c = byId('clients', d.clientId);
                    const ac = dealAircraft(data, d);
                    return (
                      <div key={d.id} className="ov-card" tabIndex={0} role="button" onClick={() => { setSelId(d.clientId); setDeal(d); }}>
                        <div className="top"><b>{c?.name || '—'}</b><span className="pl"><Icon name="plane" size={16} /></span></div>
                        <div className="rt">{d.title}</div>
                        {ac && <div className="ac">{ac}</div>}
                        <div className="bt"><span className="amt">{money(d.amount, d.currency)}</span><span className={'when s' + i}>{i === 3 ? 'Confirmé' : relativeDay(d.createdAt, t)}</span></div>
                      </div>
                    );
                  })}
                  {list.length > CARDS_PER_COL && <button type="button" className="more" onClick={() => setTab('pipeline')}>+{list.length - CARDS_PER_COL} autres</button>}
                  {list.length === 0 && <p className="sub none">Aucune demande</p>}
                </div>
              );
            })}
          </div>
        </section>

        <section className="ov-panel">
          <div className="ov-ph"><h2>Clients et activité</h2><button type="button" className="link" onClick={() => setTab('clients')}>Tous les clients<Icon name="chevron" size={14} /></button></div>
          <div className="scroll"><table className="ov-table">
            <thead><tr><th>Client / société</th><th>Type</th><th>Appareil préféré</th><th className="n">Vols</th><th>Dernier contact</th><th className="n">Valeur affaire</th><th>Statut</th></tr></thead>
            <tbody>{rows.slice(0, 8).map(r => (
              <tr key={r.client.id} className={'click' + (sel?.id === r.client.id ? ' on' : '')} tabIndex={0} aria-selected={sel?.id === r.client.id} onClick={() => setSelId(r.client.id)}>
                <td><b>{r.client.name}</b>{r.client.contactName && r.client.contactName !== r.client.name && <div className="sub">{r.client.contactName}</div>}</td>
                <td><span className={'tier ' + (TIER[r.client.type] || 'a')}>{r.client.type || 'Client'}</span></td>
                <td>{r.aircraft || <span className="sub">—</span>}</td>
                <td className="n">{r.flights}</td>
                <td>{r.last ? <>{relativeDay(r.last.date, t)} <span className="sub">({(LOG_TYPES[r.last.type]?.label || 'Vol').toLowerCase()})</span></> : <span className="sub">—</span>}</td>
                <td className="n">{r.deal ? money(r.deal.amount, r.deal.currency) : '—'}</td>
                <td>{r.status ? <span className={'stp s' + r.status.stage}>{r.status.label}</span> : <span className="sub">—</span>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      </div>

      {sel && <ClientSheet client={sel} app={app} t={t} enabled={enabled}
        onLog={() => setLogForm({ type: 'call', text: '' })}
        onQuote={() => { const d = currentDeal(data, sel.id, enabled); if (d && isOpen(d)) setQuote(quoteFromDeal(d)); else newRequest(0, sel.id); }}
        onRequest={() => newRequest(0, sel.id)} />}

      {logForm && sel && <LogForm client={sel} initial={logForm} onClose={() => setLogForm(null)}
        onSave={async entry => { await save('clients', { id: sel.id, activity: [entry, ...(sel.activity || [])] }); setLogForm(null); notify('Activité enregistrée'); }} />}
      {deal && <DealSheet deal={deal} onClose={() => setDeal(null)} />}
      {quote && <QuoteEditor initial={quote} onClose={() => setQuote(null)} onSaved={() => setQuote(null)} />}
      {adding && <FormModal title="Nouvelle demande de vol" fields={dealFields(data)} initial={adding} onClose={() => setAdding(null)}
        onSave={v => save('deals', { ...v, lost: false, probability: v.probability === '' ? undefined : v.probability })} />}
    </div>
  );
}

function ClientSheet({ client: c, app, t, enabled, onLog, onQuote, onRequest }) {
  const { data } = app;
  const name = addressee(c) === c.name ? withCivility(c.name, c.civility) : c.name;
  const contact = addressee(c) === c.name ? '' : withCivility(c.contactName, c.civility);
  const ac = preferredAircraft(data, c.id);
  const fbos = preferredFbos(data, c.id);
  const log = activityLog(data, c.id, t).slice(0, 4);
  const d = currentDeal(data, c.id, enabled);
  const ext = url => e => { e.preventDefault(); api.openExternal(url); };
  return (
    <aside className="ov-side" aria-label="Fiche client">
      <h2 className="cap">Fiche client et suivi rapide</h2>
      <div className="who">
        <span className="avatar" aria-hidden="true">{initials(c.contactName || c.name)}</span>
        <div><b>{contact || name}</b>{contact && <div>{name}</div>}<div className="sub">{c.type}{c.city ? ' · ' + c.city : ''}</div></div>
      </div>

      <h3>Contact rapide</h3>
      <ul className="qc">
        <li><Icon name="phone" size={15} />{c.phone ? <a href="#" onClick={ext('tel:' + c.phone.replace(/[^+\d]/g, ''))}>{c.phone}</a> : <span className="sub">téléphone à compléter</span>}</li>
        <li><Icon name="mail" size={15} />{c.email ? <a href="#" onClick={ext('mailto:' + c.email)}>{c.email}</a> : <span className="sub">e-mail à compléter</span>}</li>
        <li><Icon name="pin" size={15} />{c.city || <span className="sub">ville à compléter</span>}</li>
      </ul>

      <h3>Préférences de vol</h3>
      <dl className="prefs">
        <dt>Appareil préféré</dt><dd>{ac || <span className="sub">pas encore de vol ni de devis</span>}</dd>
        <dt>FBO utilisés</dt><dd>{fbos.length ? fbos.slice(0, 3).map(f => <div key={f.id}>{f.name}{f.airport ? ` (${f.airport})` : ''}</div>) : <span className="sub">aucun FBO lié à ses demandes</span>}</dd>
        {d && <><dt>Demande en cours</dt><dd>{d.title}</dd></>}
        {c.notes && <><dt>Notes</dt><dd>{c.notes}</dd></>}
      </dl>

      <h3>Activité récente</h3>
      {log.length === 0 ? <p className="sub">Aucune activité. Notez un appel pour commencer.</p> : (
        <ul className="log">{log.map(a => (
          <li key={a.id}><Icon name={LOG_TYPES[a.type]?.icon || 'plane'} size={15} />
            <div><b>{LOG_TYPES[a.type]?.label || 'Vol'}</b> <span className="sub">· {relativeDay(a.date, t)}{a.manual && String(a.date).length > 10 ? ' ' + new Date(a.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
              <div className="txt">{a.text}</div></div>
          </li>
        ))}</ul>
      )}

      <div className="ov-acts">
        <button type="button" className="btn" onClick={onLog}><Icon name="phone" size={16} />Noter un appel</button>
        <button type="button" className="btn" onClick={onQuote}><Icon name="file" size={16} />Envoyer un devis</button>
        <button type="button" className="btn wide" onClick={onRequest}><Icon name="plane" size={16} />Nouvelle demande de vol</button>
      </div>
    </aside>
  );
}

function LogForm({ client, initial, onSave, onClose }) {
  return <FormModal title={`Suivi : ${client.name}`} initial={initial} onClose={onClose}
    fields={[
      { key: 'type', label: 'Type', type: 'select', options: Object.entries(LOG_TYPES).map(([value, l]) => ({ value, label: l.label })) },
      { key: 'text', label: 'Résumé (ce qui a été dit, ce qui est convenu)', type: 'textarea', required: true, full: true }
    ]}
    onSave={v => onSave({ id: crypto.randomUUID(), type: v.type || 'call', text: v.text.trim(), date: new Date().toISOString() })} />;
}

