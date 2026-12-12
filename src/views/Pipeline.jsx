import { useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { useApp } from '../App.jsx';
import { ACTIVITIES, WON_STAGE, CURRENCIES, dealProbability, isOpen, formatDate, today, convert, formatMoney } from '../lib/domain.js';
import { api } from '../lib/api.js';
import { OQ_STATUS, Stars } from './Operators.jsx';
import { Head, Modal, FormModal } from '../components/ui.jsx';
import { QuoteEditor, quoteFromDeal } from '../components/Quote.jsx';
import QuoteSearch from './QuoteSearch.jsx';

// Pipeline cards are filled by stage (ABDEL, 2026-12-08: « garder cette nuance de couleurs »):
// light pink → red → dark red → near-black, white text on dark cards. Colours live in the
// --stage-N tokens of styles.css and are used only by the board, so other style changes leave them alone.
export const STAGE_COLORS = [0, 1, 2, 3, 4].map(i => [`var(--stage-${i})`, `var(--stage-${i}-ink)`]);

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
    { key: 'depFboId', label: 'FBO au départ', type: 'select', blank: true, options: fboOptions(data) },
    { key: 'arrFboId', label: 'FBO à l’arrivée', type: 'select', blank: true, options: fboOptions(data) },
    { key: 'note', label: 'Note', type: 'textarea' }
  ];
}

const fboOptions = data => [...data.fbos].sort((a, b) => (a.city || '').localeCompare(b.city || '', 'fr') || a.name.localeCompare(b.name, 'fr'))
  .map(f => ({ value: f.id, label: `${f.city || '?'} · ${f.airport || ''} · ${f.name}` }));

function FboLine({ label, fbo }) {
  if (!fbo) return null;
  return (
    <div style={{ fontSize: 13, marginTop: 4 }}>{label} : <b>{fbo.name}</b> ({[fbo.airport, fbo.city].filter(Boolean).join(', ')})
      {fbo.phone && <a href="#" style={{ color: 'inherit', marginLeft: 8, whiteSpace: 'nowrap' }} onClick={e => { e.preventDefault(); api.openExternal('tel:' + fbo.phone.replace(/[^+\d]/g, '')); }}>{fbo.phone}</a>}
      {fbo.email && <a href="#" style={{ color: 'inherit', marginLeft: 8 }} onClick={e => { e.preventDefault(); api.openExternal('mailto:' + fbo.email); }}>{fbo.email}</a>}
      {fbo.fees && <div style={{ opacity: .75 }}>Tarifs : {fbo.fees}</div>}
    </div>
  );
}

export function DealSheet({ deal, onClose }) {
  const app = useApp();
  const { data, save, byId, money, native, cur } = app;
  const [edit, setEdit] = useState(false);
  const [quote, setQuote] = useState(null);
  const [oq, setOq] = useState(null);
  const d = data.deals.find(x => x.id === deal.id) || deal;
  const act = ACTIVITIES[d.activity];
  const next = act.stages[d.stage + 1];
  const client = byId('clients', d.clientId);
  const quotes = data.quotes.filter(q => q.dealId === d.id);
  const p = dealProbability(d);

  if (edit) return <FormModal title="Modifier l'affaire" fields={dealFields(data)} initial={{ ...d, probability: d.probability ?? '' }} onClose={() => setEdit(false)}
    onSave={v => save('deals', { ...v, probability: v.probability === '' ? undefined : v.probability })} onDelete={async () => { await app.remove('deals', d.id); onClose(); }} />;
  // Saving (with or without the PDF) closes the whole window and goes back to the board (ABDEL).
  if (quote) return <QuoteEditor initial={quote} onClose={() => setQuote(null)} onSaved={() => { setQuote(null); onClose(); }} />;
  const oqs = d.operatorQuotes || [];
  const saveOq = list => save('deals', { id: d.id, operatorQuotes: list });
  if (oq) return <FormModal title={oq.id ? 'Modifier la cotation' : 'Ajouter une cotation opérateur'} initial={oq} onClose={() => setOq(null)}
    fields={[
      { key: 'operatorId', label: 'Opérateur', type: 'select', required: true, blank: true, full: true, options: [...data.operators].sort((a, b) => (b.myRating || 0) - (a.myRating || 0) || a.name.localeCompare(b.name, 'fr')).map(o => ({ value: o.id, label: `${o.name}${o.city ? ' · ' + o.city : ''}${o.myRating ? ' · ' + '★'.repeat(o.myRating) : ''}` })) },
      { key: 'aircraft', label: 'Appareil proposé' },
      { key: 'status', label: 'Statut', type: 'select', options: OQ_STATUS },
      { key: 'price', label: 'Prix de l\u2019opérateur', type: 'number' },
      { key: 'currency', label: 'Devise', type: 'select', options: Object.entries(CURRENCIES).map(([k, c]) => ({ value: k, label: `${c.label} (${c.symbol})` })) },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'note', label: 'Note (conditions, validité, repositionnement…)', type: 'textarea' }
    ]}
    onSave={v => saveOq(v.id ? oqs.map(x => x.id === v.id ? v : x) : [...oqs, { ...v, id: crypto.randomUUID() }])}
    onDelete={oq.id ? () => saveOq(oqs.filter(x => x.id !== oq.id)) : null} />;
  const requestMail = o => {
    const subject = `Demande de cotation : ${d.title}`;
    const body = `Bonjour,\n\nPourriez-vous nous adresser votre meilleure cotation pour le vol suivant :\n- Trajet : ${d.title}\n- Date : ${formatDate(d.closeDate, true)}\n${d.note ? '- Précisions : ' + d.note + '\n' : ''}\nMerci de préciser l'appareil, le prix total et sa validité.\n\nCordialement,\n${data.settings.company.name}`;
    api.openExternal(`mailto:${o.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  };

  return (
    <Modal title={d.title} kicker={`${act.label} · ${client?.name || 'client inconnu'}`} onClose={onClose} className="deal">
      <div className="big">{native(d.amount, d.currency)}{d.currency !== cur && <span className="alt">≈ {money(d.amount, d.currency)}</span>}</div>
      <div className="steps">{act.stages.map((s, i) => <div key={s} className={i <= d.stage ? 'on' : ''}>{s}</div>)}</div>
      {d.lost && <p className="warn">Affaire marquée perdue</p>}
      <div className="facts">
        <div>{d.stage === WON_STAGE ? 'Conclue le' : 'Échéance'}<b>{formatDate(d.closeDate, true)}</b></div>
        <div>Probabilité<b>{p} %</b></div>
        <div>Pondéré<b>{native(d.amount * p / 100, d.currency)}</b></div>
      </div>
      {d.note && <p style={{ margin: '16px 0 0' }}>{d.note}</p>}
      {(d.depFboId || d.arrFboId) && <div style={{ marginTop: 12 }}><FboLine label="Départ" fbo={byId('fbos', d.depFboId)} /><FboLine label="Arrivée" fbo={byId('fbos', d.arrFboId)} /></div>}
      {quotes.length > 0 && <p className="sub" style={{ marginBottom: 0 }}>Devis : {quotes.map(q => <a key={q.id} href="#" style={{ color: 'inherit', marginRight: 12 }} onClick={e => { e.preventDefault(); setQuote(q); }}>{q.number} ({q.status})</a>)}</p>}
      {d.activity === 'broker' && <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}><b style={{ fontSize: 15, fontWeight: 600 }}>Cotations opérateurs</b><span className="spacer" /><button className="btn ghost small" disabled={!data.operators.length} onClick={() => setOq({ status: 'Demandée', currency: d.currency, date: today() })}><Icon name="plus" size={16} />Ajouter</button></div>
        {oqs.length === 0 ? <p className="sub" style={{ margin: '8px 0 0', fontSize: 13 }}>Aucune cotation. Ajoutez les opérateurs sollicités et leurs prix pour comparer et calculer votre marge.</p> :
          <table style={{ marginTop: 8, fontSize: 13 }}><tbody>{[...oqs].sort((a, b) => (Number(a.price) || 9e15) - (Number(b.price) || 9e15)).map(x => {
            const o = byId('operators', x.operatorId);
            const margin = x.price ? convert(d.amount, d.currency, x.currency || d.currency, data.settings.rates) - Number(x.price) : null;
            return (
              <tr key={x.id} className="click" tabIndex={0} style={{ fontWeight: x.status === 'Retenue' ? 600 : 400 }} onClick={() => setOq(x)}>
                <td>{o?.name || 'Opérateur supprimé'} {o?.myRating ? <Stars value={o.myRating} /> : null}<div className="sub">{x.aircraft || 'appareil ?'} · {x.status}</div></td>
                <td className="n">{x.price ? formatMoney(x.price, x.currency, { compact: false }) : '—'}{margin != null && <div className="sub" style={{ color: margin < 0 ? 'var(--bad)' : undefined }}>marge {formatMoney(margin, x.currency, { compact: false })}</div>}</td>
                <td style={{ textAlign: 'right' }}>
                  {o?.email && x.status === 'Demandée' && <button className="btn ghost small" onClick={e => { e.stopPropagation(); requestMail(o); }}>E-mail</button>}
                  {x.status !== 'Retenue' && x.price ? <button className="btn ghost small" style={{ marginLeft: 4 }} onClick={e => { e.stopPropagation(); saveOq(oqs.map(y => y.id === x.id ? { ...y, status: 'Retenue' } : y.status === 'Retenue' ? { ...y, status: 'Reçue' } : y)); }}>Retenir</button> : null}
                </td>
              </tr>
            );
          })}</tbody></table>}
        <p className="sub" style={{ margin: '8px 0 0' }}>Marge = montant de l'affaire ({native(d.amount, d.currency)}) moins le prix de l'opérateur.</p>
      </div>}
      <div className="acts">
        {next && !d.lost && <button className="btn" onClick={() => save('deals', { id: d.id, stage: d.stage + 1, ...(d.stage + 1 === WON_STAGE ? { closeDate: today() } : {}) })}>Passer à : {next}<Icon name="chevron" size={16} /></button>}
        {d.activity !== 'sale' && <button className="btn ghost" onClick={() => setQuote(quoteFromDeal(d))}>Créer un devis PDF</button>}
        <button className="btn ghost" onClick={() => setEdit(true)}>Modifier</button>
        {d.stage < WON_STAGE && <button className="btn ghost" onClick={() => save('deals', { id: d.id, lost: !d.lost })}>{d.lost ? 'Rouvrir' : 'Marquer perdue'}</button>}
      </div>
    </Modal>
  );
}

export default function Pipeline() {
  const { data, save, money, inCur, byId } = useApp();
  const enabled = Object.keys(ACTIVITIES).filter(k => (data.settings.activities || ['broker']).includes(k));
  const [act0, setAct] = useState(enabled[0] || 'broker');
  const act = enabled.includes(act0) ? act0 : (enabled[0] || 'broker');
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
      <Head title="Devis" kpis={[
        { value: money(total(openDeals), data.settings.displayCurrency), label: 'demandes en cours' },
        { value: money(openDeals.reduce((s, d) => s + inCur(d.amount, d.currency) * dealProbability(d) / 100, 0), data.settings.displayCurrency), label: 'montant pondéré' },
        { value: openDeals.filter(d => d.closeDate && d.closeDate <= monthEnd).length, label: 'à conclure ce mois-ci' }
      ]} />
      <QuoteSearch />
      <h2 style={{ margin: '32px 0 12px', fontSize: 20 }}>Demandes en cours</h2>
      <div className="bar">
        {enabled.length > 1 && <div className="seg">{enabled.map(k => <button key={k} aria-pressed={k === act} onClick={() => setAct(k)}>{ACTIVITIES[k].label}</button>)}</div>}
        <input className="search" placeholder="Rechercher une affaire ou un client" value={q} onChange={e => setQ(e.target.value)} />
        <label className="sub" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={showLost} onChange={e => setShowLost(e.target.checked)} />Afficher les affaires perdues</label>
        <span className="spacer" />
        <button className="btn" disabled={!data.clients.length} onClick={() => setAdding(true)}><Icon name="plus" size={16} />Nouvelle demande</button>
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
                <div key={d.id} className="card" tabIndex={0} draggable onDragStart={e => e.dataTransfer.setData('text/plain', d.id)} onClick={() => setOpen(d)}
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
      {data.clients.length === 0 && <p className="sub">Ajoutez d'abord un client (onglet Clients) pour créer une demande.</p>}
      {open && <DealSheet deal={open} onClose={() => setOpen(null)} />}
      {adding && <FormModal title="Nouvelle demande" fields={dealFields(data)} initial={{ activity: act, stage: 0, currency: data.settings.displayCurrency, closeDate: '', amount: '' }}
        onClose={() => setAdding(false)} onSave={v => save('deals', { ...v, lost: false, probability: v.probability === '' ? undefined : v.probability })} />}
    </>
  );
}
