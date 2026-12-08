import { aircraftLabel } from './Planning.jsx';
import { useApp } from '../App.jsx';
import { ACTIVITIES, isOpen, dealProbability, invoiceStatus, crewAlerts, formatDate, today, addDays } from '../lib/domain.js';
import { Head, HBar, Empty } from '../components/ui.jsx';
import { buildSample } from '../lib/sample.js';
import { Route } from '../components/Route.jsx';

const ACT_COLOR = { broker: 'var(--s1)', operator: 'var(--s1)', sale: 'var(--s2)' };

export default function Overview() {
  const { data, money, inCur, cur, byId, setTab, replaceAll, notify } = useApp();
  const isEmpty = ['clients', 'deals', 'flights', 'crew', 'aircraft', 'invoices'].every(k => data[k].length === 0);
  if (isEmpty) return (
    <Empty title="Aucune donnée pour l’instant"
      text="Votre CRM est vide. Commencez par ajouter un client, ou chargez des données d'exemple pour découvrir chaque écran (vous pourrez les effacer dans Réglages)."
      action="Charger les données d'exemple" onAction={async () => { await replaceAll({ ...buildSample(data.settings, data.operators), opAircraft: data.opAircraft, fbos: data.fbos }); notify("Données d'exemple chargées"); }} />
  );

  const enabled = data.settings.activities || ['broker'];
  const open = data.deals.filter(d => isOpen(d) && enabled.includes(d.activity));
  const late = data.invoices.filter(i => invoiceStatus(i) === 'En retard');
  const t = today(), week = addDays(t, 7);
  const upcoming = data.flights.filter(f => f.date >= t && f.status !== 'Annulé').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const byAct = Object.keys(ACTIVITIES).filter(a => enabled.includes(a)).map(a => [a, open.filter(d => d.activity === a)]);
  const maxN = Math.max(1, ...byAct.map(x => x[1].length));
  const alerts = crewAlerts(data.crew, data.flights);
  const toChase = data.quotes.filter(q => q.status === 'Devis' || q.status === 'Envoyé');

  return (
    <>
      <Head title="Vue d'ensemble" kpis={[
        { value: open.length, label: 'affaires en cours' },
        { value: money(open.reduce((s, d) => s + inCur(d.amount, d.currency) * dealProbability(d) / 100, 0), cur), label: 'montant pondéré' },
        { value: upcoming.filter(f => f.date <= week).length, label: 'vols dans les 7 jours' },
        { value: money(late.reduce((s, i) => s + inCur(i.amount, i.currency), 0), cur), label: 'factures en retard', tag: late.length || null }
      ]} />
      <div className="grid">
        <section className="panel"><h2>Affaires ouvertes par activité</h2>
          {byAct.map(([a, l]) => <HBar key={a} label={ACTIVITIES[a].label} value={l.length} max={maxN} color={ACT_COLOR[a]} text={`${l.length} · ${money(l.reduce((s, d) => s + inCur(d.amount, d.currency), 0), cur)}`} />)}
          <p className="sub">Longueur des barres : nombre d'affaires. Montants convertis dans la devise choisie en haut.</p>
        </section>
        <section className="panel"><h2>Prochains vols</h2>
          {upcoming.length === 0 ? <p className="sub">Aucun vol planifié.</p> : <ul className="list">{upcoming.slice(0, 5).map(f => (
            <li key={f.id} className="click" tabIndex={0} onClick={() => setTab('planning')}><span className="when">{formatDate(f.date)}</span><div><Route from={f.from} to={f.to} /><div className="sub">{byId('clients', f.clientId)?.name} · {aircraftLabel(data, f.aircraftId) || '—'}</div></div><span className="sub">{f.time}</span></li>
          ))}</ul>}
        </section>
        <section className="panel"><h2>À traiter</h2>
          <ul className="list">
            {late.map(i => <li key={i.id} className="click" tabIndex={0} onClick={() => setTab('finance')}><span className="when crit">{i.number.slice(-4)}</span><div>{byId('clients', i.clientId)?.name}<div className="sub">facture échue le {formatDate(i.dueDate)}</div></div><b>{money(i.amount, i.currency)}</b></li>)}
            {toChase.map(q => <li key={q.id} className="click" tabIndex={0} onClick={() => setTab('finance')}><span className="when">Devis</span><div>{q.route}<div className="sub">{byId('clients', q.clientId)?.name} · devis client à valider</div></div><span className="sub">{q.number}</span></li>)}
            {alerts.map((a, i) => <li key={'a' + i} className="click" tabIndex={0} onClick={() => setTab('crew')}><span className={'when ' + (a.level === 'critical' ? 'crit' : 'warn')}>{a.date ? formatDate(a.date) : 'Heures'}</span><div>{a.name}<div className="sub">{a.label}</div></div><span /></li>)}
          </ul>
          {late.length + toChase.length + alerts.length === 0 && <p className="sub">Rien en attente.</p>}
        </section>
      </div>
    </>
  );
}
