import { useMemo, useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { today, formatDate, DEFAULT_QUOTE_LINES } from '../lib/domain.js';
import { matchAircraft, suggestAirports, airportLabel, RANGE_MARGIN } from '../lib/search.js';
import { ModelCard } from './Fleet.jsx';
import { QuoteEditor } from '../components/Quote.jsx';

const km = n => n.toLocaleString('fr-FR');
const NM = 1.852;

function AirportInput({ label, value, onChange, id }) {
  const list = useMemo(() => suggestAirports(value), [value]);
  return (
    <label className="qs-field">{label}
      <input list={id} value={value} onChange={e => onChange(e.target.value)} placeholder="Ville, code OACI ou IATA" />
      <datalist id={id}>{list.map(a => <option key={a.code} value={`${a.city || a.name} (${a.code})`}>{a.name} · {a.country}</option>)}</datalist>
    </label>
  );
}

const Tag = ({ v }) => <span className={v === 'oui' ? 'pill-ok' : v === 'non' ? 'pill-no' : 'pill-q'}>{v}</span>;

// Step 1 of a quote: trip and passengers, then the operators whose aircraft fit, best first.
export default function QuoteSearch() {
  const { data } = useApp();
  const [f, setF] = useState({ from: '', to: '', date: '', pax: '', wifi: false, lav: false, catering: false });
  const [shown, setShown] = useState(12);
  const [quote, setQuote] = useState(null);
  const set = (k, v) => { setF(o => ({ ...o, [k]: v })); setShown(12); };
  const pax = Number(f.pax) || 0;
  const res = useMemo(() => (f.from && f.to ? matchAircraft(data, { ...f, pax }) : null), [data, f, pax]);
  const results = res?.results || [];
  const nonStop = results.filter(r => r.nonStop === true).length;

  const route = res?.dep && res?.arr ? `${res.dep.city || res.dep.name} (${res.dep.code}) – ${res.arr.city || res.arr.name} (${res.arr.code})` : `${f.from} – ${f.to}`;
  const askMail = r => {
    const subject = `Demande de cotation : ${route}${f.date ? ' le ' + formatDate(f.date, true) : ''}`;
    const body = `Bonjour,\n\nPourriez-vous nous adresser votre meilleure cotation pour le vol suivant :\n- Trajet : ${route}\n- Date : ${f.date ? formatDate(f.date, true) : 'à préciser'}\n- Passagers : ${pax || 'à préciser'}\n- Appareil souhaité : ${r.type.label}${r.aircraft.registration ? ' (' + r.aircraft.registration + ')' : ''}\n${f.wifi ? '- Wi-Fi à bord souhaité\n' : ''}${f.lav ? '- Toilettes fermées souhaitées\n' : ''}${f.catering ? '- Catering à bord souhaité\n' : ''}\nMerci de préciser le prix total, sa validité et la disponibilité.\n\nCordialement,\n${data.settings.company.name}`;
    api.openExternal(`mailto:${r.op.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  };
  const makeQuote = r => setQuote({
    date: today(), validityDays: 7, currency: data.settings.displayCurrency, status: 'Devis',
    route, flightDate: f.date, passengers: pax || '', aircraftLabel: `${r.type.label} ou équivalent`,
    // The operator stays out of the printed remarks: the client should not see who flies.
    operatorId: r.op.id, opAircraftId: r.aircraft.id, notes: f.catering ? 'Catering à bord inclus.' : '',
    lines: DEFAULT_QUOTE_LINES.map(([label]) => ({ label, amount: '' }))
  });

  return (
    <section className="panel">
      <h2 style={{ marginTop: 0 }}>Nouveau devis</h2>
      <div className="qs-form">
        <AirportInput id="qs-from" label="Départ" value={f.from} onChange={v => set('from', v)} />
        <AirportInput id="qs-to" label="Arrivée" value={f.to} onChange={v => set('to', v)} />
        <label className="qs-field" style={{ maxWidth: 170 }}>Date<input type="date" value={f.date} onChange={e => set('date', e.target.value)} /></label>
        <label className="qs-field" style={{ maxWidth: 120 }}>Passagers<input type="number" min="1" value={f.pax} onChange={e => set('pax', e.target.value)} /></label>
        <div className="qs-checks">
          <label><input type="checkbox" checked={f.wifi} onChange={e => set('wifi', e.target.checked)} /> Wi-Fi</label>
          <label><input type="checkbox" checked={f.lav} onChange={e => set('lav', e.target.checked)} /> Toilettes fermées</label>
          <label><input type="checkbox" checked={f.catering} onChange={e => set('catering', e.target.checked)} /> Catering</label>
        </div>
      </div>
      {res && (!res.dep || !res.arr) && <p className="warn">{!res.dep ? `Aéroport de départ introuvable : « ${f.from} ».` : `Aéroport d'arrivée introuvable : « ${f.to} ».`} Essayez le code OACI (ex. LFPB) ou le nom de la ville.</p>}
      {res?.dist != null && <>
        <p style={{ margin: '10px 0' }}><b>{airportLabel(res.dep)}</b> → <b>{airportLabel(res.arr)}</b> : <b>{km(res.dist)} km</b> <span className="sub">({km(Math.round(res.dist / NM))} NM, à vol d'oiseau)</span></p>
        <p className="sub" style={{ margin: '0 0 12px' }}>{results.length} appareil(s) pour {pax || '?'} passager(s){f.wifi || f.lav ? ', selon vos critères' : ''}, dont {nonStop} sans escale (rayon d'action supérieur à la distance + {Math.round((RANGE_MARGIN - 1) * 100)} % de marge). Classés par vol sans escale, puis par distance entre la base de l'opérateur et le départ.
          {f.catering ? ' Le catering se commande auprès de l’opérateur : à confirmer dans la demande de cotation.' : ''}</p>
        <div className="ac-grid">{results.slice(0, shown).map(r => (
          <ModelCard key={r.aircraft.id} a={r.aircraft} need={res.dist} extra={<>
            <div style={{ margin: '2px 0 6px' }}><b>{r.op.name}</b><div className="sub">Base : {r.base ? airportLabel(r.base) : [r.op.city, r.op.country].filter(Boolean).join(', ') || 'inconnue'}{r.reposition != null ? ` · ${km(r.reposition)} km du départ` : ''}</div></div>
            <div className="sub" style={{ marginBottom: 6 }}>
              {r.nonStop === true ? <span className="pill-ok">Sans escale</span> : r.nonStop === false ? <span className="pill-no">Escale nécessaire</span> : <span className="pill-q">Rayon à compléter</span>}
              {' · '}Wi-Fi <Tag v={r.wifiOk} /> · Toilettes fermées <Tag v={r.lavOk} />{f.catering ? <> · Catering <Tag v="à confirmer" /></> : null}{r.paxUnknown ? ' · places à confirmer' : ''}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
              <button className="btn small" onClick={() => makeQuote(r)}>Créer le devis</button>
              {r.op.email ? <button className="btn ghost small" onClick={() => askMail(r)}>Demander une cotation</button>
                : r.op.phone ? <button className="btn ghost small" onClick={() => api.openExternal('tel:' + r.op.phone.replace(/[^+\d]/g, ''))}>Appeler {r.op.phone}</button>
                  : <span className="sub">contact à compléter</span>}
            </div>
          </>} />
        ))}</div>
        {results.length > shown && <button className="btn ghost" onClick={() => setShown(n => n + 12)}>Afficher plus ({results.length - shown} restants)</button>}
        {results.length === 0 && <p className="sub">Aucun appareil de l'annuaire ne correspond. Réduisez les critères ou ajoutez des appareils dans Flotte.</p>}
      </>}
      {!res && <p className="sub">Indiquez le départ, l'arrivée et le nombre de passagers : les opérateurs dont un appareil convient s'affichent ici, avec photo, rayon d'action, Wi-Fi, toilettes et contact.</p>}
      {quote && <QuoteEditor initial={quote} onClose={() => setQuote(null)} />}
    </section>
  );
}
