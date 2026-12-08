import { useApp } from '../App.jsx';
import { ACTIVITIES, WON_STAGE, monthKeys } from '../lib/domain.js';
import { Head, HBar } from '../components/ui.jsx';

// One accent per chart: the leading bar is red, the others stay grey.
const lead = (v, max) => v > 0 && v === max ? 'var(--s1)' : 'var(--s4)';

export default function Growth() {
  const { data, money, inCur, cur } = useApp();
  const year = new Date().getFullYear().toString();
  const won = data.deals.filter(d => d.stage === WON_STAGE && !d.lost);
  const wonYear = won.filter(d => (d.closeDate || '').startsWith(year));
  const byAct = Object.keys(ACTIVITIES).map(a => [a, wonYear.filter(d => d.activity === a).reduce((s, d) => s + inCur(d.amount, d.currency), 0), wonYear.filter(d => d.activity === a).length]);
  const max = Math.max(...byAct.map(x => x[1]));
  const sixMonthsAgo = monthKeys(6)[0];
  const newClients = data.clients.filter(c => (c.createdAt || '').slice(0, 7) >= sixMonthsAgo).length;
  const flightsWon = won.filter(d => d.activity !== 'sale');
  const avg = flightsWon.length ? flightsWon.reduce((s, d) => s + inCur(d.amount, d.currency), 0) / flightsWon.length : 0;
  const closed = data.deals.filter(d => d.stage === WON_STAGE || d.lost);
  const winRate = closed.length ? Math.round(won.length / closed.length * 100) : null;
  const clientTotals = data.clients.map(c => [c.name, won.filter(d => d.clientId === c.id).reduce((s, d) => s + inCur(d.amount, d.currency), 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const cmax = Math.max(1, ...clientTotals.map(x => x[1]));

  return (
    <>
      <Head title="Croissance" kpis={[
        { value: newClients, label: 'nouveaux clients en 6 mois' },
        { value: money(avg, cur), label: 'montant moyen par vol conclu' },
        { value: winRate == null ? '—' : winRate + ' %', label: 'taux de réussite des affaires closes' }
      ]} />
      <div className="grid">
        <section className="panel"><h2>Affaires conclues en {year}, par activité</h2>
          {byAct.map(([a, v, n]) => <HBar key={a} label={ACTIVITIES[a].label} value={v} max={max} color={lead(v, max)} text={`${money(v, cur)} · ${n}`} />)}
          <p className="sub">Pour la vente d'appareils, c'est le montant de l'affaire saisi (prix ou commission, selon ce que vous enregistrez).</p></section>
        <section className="panel"><h2>Meilleurs clients <span className="sub">· affaires conclues</span></h2>
          {clientTotals.length === 0 ? <p className="sub">Pas encore d'affaire conclue.</p> : clientTotals.map(([n, v]) => <HBar key={n} label={n} value={v} max={cmax} color={lead(v, cmax)} text={money(v, cur)} />)}</section>
      </div>
    </>
  );
}
