import { useState } from 'react';
import { useApp } from '../App.jsx';
import { ACTIVITIES, WON_STAGE, CURRENCIES, dealProbability, isOpen, formatDate, today } from '../lib/domain.js';
import { Head, Modal, FormModal } from '../components/ui.jsx';
import { QuoteEditor, quoteFromDeal } from '../components/Quote.jsx';

export const STAGE_COLORS = [['var(--s0)', '#1c1b19'], ['var(--s1)', '#f3efe6'], ['var(--s2)', '#fff'], ['var(--s3)', '#f3efe6'], ['var(--s4)', '#1c1b19']];

export function dealFields(data) {
  return [
    { key: 'title', label: 'Intitulé (ex. Paris – Genève, 4 pax)', required: true, full: true },
    { key: 'activity', label: 'Activité', type: 'select', options: Object.entries(ACTIVITIES).map(([k, a]) => ({ value: k, label: a.label })) },
    { key: 'clientId', label: 'Client', type: 'select', required: true, blank: true, options: data.clients.map(c => ({ value: c.id, label: c.name })) },
    { key: 'amount', label: 'Montant', type: 'number', required: true },
    { key: 'currency', label: 'Devise', type: 'select', options: Object.entries(CURRENCIES).map(([k, c]) => ({ value: k, label: `${c.label} (${c.symbol})` })) },
    { key: 'stage', label: 'Étape', type: 'select', numeric: true, options: v => ACTIVITIES[v.activity || 'broker'].stages.map((s, i) => ({ value: i, label: s })) },
    { key: 'closeDate', label: 'Échéance', type: 'date' },
    { key: 'probability', label: 'Probabilité (%), vide = selon l’étape', type: 'number' },
    { key: 'note', label: 'Note', type: 'textarea' }
  ];
}

export function DealSheet({ deal, onClose }) {
  const app = useApp();
  const { data, save, byId, money, native, cur } = app;
  const [edit, setEdit] = useState(false);
  const [quote, setQuote] = useState(null);
  const d = data.deals.find(x => x.id === deal.id) || deal;
  const act = ACTIVITIES[d.activity];
  const next = act.stages[d.stage + 1];
  const client = byId('clients', d.clientId);
  const quotes = data.quotes.filter(q => q.dealId === d.id);
  const p = dealProbability(d);

  if (edit) return <FormModal title="Modifier l'affaire" fields={dealFields(data)} initial={{ ...d, probability: d.probability ?? '' }} onClose={() => setEdit(false)}
    onSave={v => save('deals', { ...v, probability: v.probability === '' ? undefined : v.probability })} onDelete={async () => { await app.remove('deals', d.id); onClose(); }} />;
  if (quote) return <QuoteEditor initial={quote} onClose={() => setQuote(null)} />;

  return (
    <Modal title={d.title} kicker={`${act.label} · ${client?.name || 'client inconnu'}`} onClose={onClose} className="deal">
      <div className="big">{native(d.amount, d.currency)}{d.currency !== cur && <span style={{ fontSize: 15, opacity: .7, marginLeft: 10 }}>≈ {money(d.amount, d.currency)}</span>}</div>
      <div className="steps">{act.stages.map((s, i) => <div key={s} className={i <= d.stage ? 'on' : ''}>{s}</div>)}</div>
      {d.lost && <p className="warn" style={{ color: '#ffb4a3' }}>Affaire marquée perdue.</p>}
      <div className="facts">
        <div>{d.stage === WON_STAGE ? 'Conclue le' : 'Échéance'}<b>{formatDate(d.closeDate, true)}</b></div>
        <div>Probabilité<b>{p} %</b></div>
        <div>Pondéré<b>{native(d.amount * p / 100, d.currency)}</b></div>
      </div>
      {d.note && <p style={{ margin: '14px 0 0' }}>{d.note}</p>}
      {quotes.length > 0 && <p className="sub" style={{ color: 'inherit', opacity: .8, marginBottom: 0 }}>Devis : {quotes.map(q => <a key={q.id} href="#" style={{ color: 'inherit', marginRight: 10 }} onClick={e => { e.preventDefault(); setQuote(q); }}>{q.number} ({q.status})</a>)}</p>}
      <div className="acts">
        {next && !d.lost && <button className="btn" onClick={() => save('deals', { id: d.id, stage: d.stage + 1, ...(d.stage + 1 === WON_STAGE ? { closeDate: today() } : {}) })}>Passer à : {next} ›</button>}
        {d.activity !== 'sale' && <button className="btn ghost" onClick={() => setQuote(quoteFromDeal(d))}>Créer un devis PDF</button>}
        <button className="btn ghost" onClick={() => setEdit(true)}>Modifier</button>
        {d.stage < WON_STAGE && <button className="btn ghost" onClick={() => save('deals', { id: d.id, lost: !d.lost })}>{d.lost ? 'Rouvrir' : 'Marquer perdue'}</button>}
      </div>
    </Modal>
  );
}

export default function Pipeline() {
  const { data, save, money, inCur, byId } = useApp();
  const [act, setAct] = useState('broker');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [showLost, setShowLost] = useState(false);
  const [over, setOver] = useState(null);

  const deals = data.deals.filter(d => d.activity === act && (showLost || !d.lost) && (!q || (d.title + ' ' + (byId('clients', d.clientId)?.name || '')).toLowerCase().includes(q.toLowerCase())));
  const openDeals = deals.filter(isOpen);
  const total = list => list.reduce((s, d) => s + inCur(d.amount, d.currency), 0);
  const monthEnd = today().slice(0, 7) + '-31';

  return (
    <>
      <Head title="Pipeline" kpis={[
        { value: money(total(openDeals), data.settings.displayCurrency), label: 'pipeline ouvert' },
        { value: money(openDeals.reduce((s, d) => s + inCur(d.amount, d.currency) * dealProbability(d) / 100, 0), data.settings.displayCurrency), label: 'montant pondéré' },
        { value: openDeals.filter(d => d.closeDate && d.closeDate <= monthEnd).length, label: 'à conclure ce mois-ci' }
      ]} />
      <div className="bar">
        <div className="seg">{Object.entries(ACTIVITIES).map(([k, a]) => <button key={k} aria-pressed={k === act} onClick={() => setAct(k)}>{a.label}</button>)}</div>
        <input className="search" placeholder="Rechercher une affaire ou un client" value={q} onChange={e => setQ(e.target.value)} />
        <label className="sub" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={showLost} onChange={e => setShowLost(e.target.checked)} />Afficher les affaires perdues</label>
        <span className="spacer" />
        <button className="btn" disabled={!data.clients.length} onClick={() => setAdding(true)}>+ Nouvelle affaire</button>
      </div>
      <div className="board">
        {ACTIVITIES[act].stages.map((s, i) => {
          const list = deals.filter(d => d.stage === i);
          return (
            <div key={s} className={'col' + (over === i ? ' over' : '')} style={{ '--c': STAGE_COLORS[i][0] }}
              onDragOver={e => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(null)}
              onDrop={e => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); if (id) save('deals', { id, stage: i }); }}>
              <div className="colh"><b>{s}</b><span>{list.length} · {money(total(list), data.settings.displayCurrency)}</span></div>
              {list.map(d => (
                <div key={d.id} className="card" draggable onDragStart={e => e.dataTransfer.setData('text/plain', d.id)} onClick={() => setOpen(d)}
                  style={{ '--c': STAGE_COLORS[i][0], '--t': STAGE_COLORS[i][1], opacity: d.lost ? .45 : 1 }}>
                  <small>{i === WON_STAGE ? 'Conclue le' : 'Échéance'} {formatDate(d.closeDate)}</small>
                  <h3>{d.title}</h3>
                  <small>{byId('clients', d.clientId)?.name}</small>
                  <div className="row"><span className="amt">{money(d.amount, d.currency)}</span><span className="chip">{d.lost ? 'Perdue' : dealProbability(d) + ' %'}</span></div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {data.clients.length === 0 && <p className="sub">Ajoutez d'abord un client (onglet Clients) pour créer une affaire.</p>}
      {open && <DealSheet deal={open} onClose={() => setOpen(null)} />}
      {adding && <FormModal title="Nouvelle affaire" fields={dealFields(data)} initial={{ activity: act, stage: 0, currency: data.settings.displayCurrency, closeDate: '', amount: '' }}
        onClose={() => setAdding(false)} onSave={v => save('deals', { ...v, lost: false, probability: v.probability === '' ? undefined : v.probability })} />}
    </>
  );
}
