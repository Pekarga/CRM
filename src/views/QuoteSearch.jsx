import { useId, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { today, formatDate, CIVILITIES } from '../lib/domain.js';
import { matchAircraft, suggestAirports, airportLabel, RANGE_MARGIN, filterResults, filterChoices, NO_FILTERS } from '../lib/search.js';
import { EMPTY_REQUEST, validateRequest, buildRequest, findClient, clientOptions, fillFromClient, requestClient, legLines, legFrom, allLegs, legPax, maxPax } from '../lib/request.js';
import { ModelCard } from './Fleet.jsx';
import { QuoteEditor, quoteBase } from '../components/Quote.jsx';
import { SearchSelect } from '../components/SearchSelect.jsx';
import { estimateFlight, linesFromEstimate } from '../lib/estimate.js';

const km = n => n.toLocaleString('fr-FR');
const NM = 1.852;
const RANGE_LABEL = k => `Au moins ${km(k)} km`;
const REPO_LABEL = k => `À moins de ${km(k)} km du départ`;

const Req = () => <span className="req" aria-hidden="true">*</span>;

function AirportInput({ label, value, onChange, id, error }) {
  const list = useMemo(() => suggestAirports(value), [value]);
  return (
    <label className="rf-field"><span>{label} <Req /></span>
      <input list={id} value={value} onChange={e => onChange(e.target.value)} placeholder="Ville, aéroport ou code" aria-invalid={!!error} required />
      <datalist id={id}>{list.map(a => <option key={a.code} value={`${a.city || a.name} (${a.code})`}>{a.name} · {a.country}</option>)}</datalist>
      {error && <span className="rf-err">{error}</span>}
    </label>
  );
}

// « Nom du client »: free text, with every client of the directory in a scrollable list that
// narrows as you type. Picking one fills the e-mail, phone and civility (ABDEL 2026-12-14).
function ClientPicker({ clients, value, onType, onPick, invalid }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [q, setQ] = useState(null); // null: list shows everyone until something is typed
  const list = useMemo(() => clientOptions(clients, q ?? ''), [clients, q]);
  const pick = c => { onPick(c); setOpen(false); setQ(null); setActive(-1); };
  const key = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, list.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && open && list[active]) { e.preventDefault(); pick(list[active]); }
    else if (e.key === 'Escape') setOpen(false);
  };
  return (
    <div className="ss-box cp">
      <input role="combobox" aria-expanded={open} aria-controls={id} aria-autocomplete="list" aria-label="Nom du client" autoComplete="off"
        value={value} placeholder="Nom du client" aria-invalid={invalid}
        onFocus={() => { setOpen(true); setQ(null); }} onBlur={() => setOpen(false)} onKeyDown={key}
        onChange={e => { onType(e.target.value); setQ(e.target.value); setOpen(true); setActive(-1); }} />
      <button type="button" tabIndex={-1} className="cp-arrow" aria-label="Afficher tous les clients" onMouseDown={e => { e.preventDefault(); setQ(null); setOpen(o => !o); e.currentTarget.previousSibling.focus(); }}><Icon name="chevron" size={14} /></button>
      {open && <ul className="ss-list cp-list" id={id} role="listbox">
        {list.length ? <>
          <li className="cp-count" aria-hidden="true">{list.length} client{list.length > 1 ? 's' : ''}{q ? ' trouvé' + (list.length > 1 ? 's' : '') : ''}</li>
          {list.map((c, i) => <li key={c.id} role="option" aria-selected={i === active} onMouseDown={e => { e.preventDefault(); pick(c); }} onMouseEnter={() => setActive(i)}>
            <b>{c.name}</b>{[c.contactName, c.email, c.phone].filter(Boolean).length ? <span className="sub">{[c.contactName, c.email, c.phone].filter(Boolean).join(' · ')}</span> : null}
          </li>)}
        </> : <li className="ss-none">{String(value).trim() ? 'Nouveau client : il sera ajouté à la rubrique Clients.' : 'Aucun client pour l’instant.'}</li>}
      </ul>}
    </div>
  );
}

const Tag = ({ v }) => <span className={v === 'oui' ? 'pill-ok' : v === 'non' ? 'pill-no' : 'pill-q'}>{v}</span>;

// Step 1 of a quote: trip and passengers, then the operators whose aircraft fit, best first.
export default function QuoteSearch() {
  const { data, save, notify } = useApp();
  const resultsRef = useRef(null);
  const [f, setF] = useState(EMPTY_REQUEST);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [shown, setShown] = useState(12);
  const [quote, setQuote] = useState(null);
  const set = (k, v) => { setF(o => ({ ...o, [k]: v })); setShown(12); if (errors[k] || (k === 'email' || k === 'phone')) setErrors(e => ({ ...e, [k]: undefined, contact: undefined })); };
  const pax = maxPax(f);
  const isMulti = f.trip === 'multi';
  const stopsKey = isMulti ? JSON.stringify(f.legs.map((l, i) => ({ from: l.from == null ? '' : legFrom(f, i), to: l.to })).filter(l => l.to.trim())) : '';
  const res = useMemo(() => (f.from && f.to ? matchAircraft(data, { from: f.from, to: f.to, stops: stopsKey ? JSON.parse(stopsKey) : [], pax, wifi: f.wifi, lav: f.lav }) : null), [data, f.from, f.to, stopsKey, pax, f.wifi, f.lav]);
  const setLeg = (i, k, v) => { setF(o => ({ ...o, legs: o.legs.map((l, j) => j === i ? { ...l, [k]: v } : l) })); setShown(12); setErrors(e => ({ ...e, ['leg' + i]: undefined, ['legFrom' + i]: undefined, ['legPax' + i]: undefined, ['legDate' + i]: undefined, legs: undefined })); };
  // A new leg starts where the previous one landed (from: null follows it until edited).
  const addLeg = () => setF(o => ({ ...o, legs: [...o.legs, { from: null, to: '', date: '', pax: null }] }));
  const removeLeg = i => setF(o => ({ ...o, legs: o.legs.filter((_, j) => j !== i) }));
  const setTrip = k => { setF(o => ({ ...o, trip: k, legs: k === 'multi' && !o.legs.length ? [{ from: null, to: '', date: '', pax: null }] : o.legs })); setErrors({}); };
  const all = res?.results || [];
  const [flt, setFlt] = useState(NO_FILTERS);
  const setFilter = (k, v) => { setFlt(o => ({ ...o, [k]: v })); setShown(12); };
  const choices = useMemo(() => filterChoices(all), [all]);
  const results = useMemo(() => filterResults(all, flt), [all, flt]);
  const filtered = Object.values(flt).some(Boolean);
  const nonStop = all.filter(r => r.nonStop === true).length;
  const isReturn = f.trip === 'return';
  const known = f.name || f.email || f.phone ? findClient(data.clients, f) : null;
  const picked = useRef(null);
  const pickClient = c => { picked.current = c; setF(o => fillFromClient(o, c)); setErrors(e => ({ ...e, name: undefined, email: undefined, contact: undefined })); };
  // Typing a name that is already in the directory fills the empty contact fields too; typing
  // another name after a pick clears the contact details that came from the picked client.
  const typeName = v => {
    set('name', v);
    const p = picked.current;
    if (p && v.trim() !== p.name) {
      picked.current = null;
      setF(o => ({ ...o, email: o.email === (p.email || '') ? '' : o.email, phone: o.phone === (p.phone || '') ? '' : o.phone, civility: o.civility === (p.civility || '') ? '' : o.civility }));
    }
    const c = v.trim() && clientOptions(data.clients).find(x => x.name.trim().toLowerCase() === v.trim().toLowerCase());
    if (c) { picked.current = c; setF(o => ({ ...o, email: o.email || c.email || '', phone: o.phone || c.phone || '', civility: o.civility || c.civility || '' })); }
  };
  // A client typed here goes to the Clients section as soon as it is used (request or quote).
  const ensureClient = async () => {
    if (saved?.clientId) return saved.clientId;
    const r = requestClient(f, data.clients);
    if (!r) return known?.id || '';
    if (r.isNew || Object.keys(r.client).length > 1) await save('clients', r.client);
    if (r.isNew) notify(`Client « ${r.client.name} » ajouté à la rubrique Clients.`);
    return r.client.id;
  };

  const route0 = res?.dep && res?.arr ? `${res.dep.city || res.dep.name} (${res.dep.code}) – ${res.arr.city || res.arr.name} (${res.arr.code})` : `${f.from} – ${f.to}`;
  const ap = a => `${a.city || a.name} (${a.code})`;
  const route = isReturn ? `${route0} – ${res?.dep ? ap(res.dep) : f.from}`
    : isMulti ? `${route0}${(res?.legs || []).slice(1).map((l, i) => {
      const prev = res.legs[i].to, from = l.from ? ap(l.from) : legFrom(f, i);
      return (l.from && prev && l.from.code === prev.code ? '' : ' / ' + from) + ' – ' + (l.to ? ap(l.to) : f.legs[i]?.to || '?');
    }).join('')}` : route0;
  const when = isMulti ? 'voir les étapes' : `${f.date ? formatDate(f.date, true) : 'à préciser'}${isReturn ? `, retour le ${f.returnDate ? formatDate(f.returnDate, true) : 'à préciser'}` : ''}`;

  const submit = async e => {
    e.preventDefault();
    const errs = validateRequest(f);
    setErrors(errs);
    if (Object.keys(errs).length) return notify(Object.values(errs)[0]);
    const r = buildRequest(f, data.clients, { dep: res?.dep, arr: res?.arr, currency: data.settings.displayCurrency });
    await save('clients', r.client);
    await save('deals', r.deal);
    setSaved({ dealId: r.deal.id, clientId: r.client.id, title: r.deal.title, isNew: r.isNew, name: r.isNew ? r.client.name : data.clients.find(c => c.id === r.client.id)?.name });
    // « Choisir l'appareil » (ABDEL): once saved, go straight to the aircraft list.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const reset = () => { picked.current = null; setF(EMPTY_REQUEST); setErrors({}); setSaved(null); setShown(12); };

  const askMail = r => {
    const subject = `Demande de cotation : ${route}${f.date ? ' le ' + formatDate(f.date, true) : ''}`;
    const body = `Bonjour,\n\nPourriez-vous nous adresser votre meilleure cotation pour le vol suivant :\n- Trajet : ${route}${isReturn ? ' (aller-retour)' : ''}\n${isMulti ? '- Étapes :\n' + legLines(f).map(l => '   • ' + l).join('\n') + '\n' : '- Date : ' + when + '\n'}- Passagers : ${pax ? pax + (isMulti && allLegs(f).some(l => l.pax !== pax) ? ' au maximum (voir chaque étape)' : '') : 'à préciser'}\n- Appareil souhaité : ${r.type.label}${r.aircraft.registration ? ' (' + r.aircraft.registration + ')' : ''}\n${f.wifi ? '- Wi-Fi à bord souhaité\n' : ''}${f.lav ? '- Toilettes fermées souhaitées\n' : ''}${f.catering ? '- Catering à bord souhaité\n' : ''}${f.details.trim() ? '- Précisions : ' + f.details.trim() + '\n' : ''}\nMerci de préciser le prix total, sa validité et la disponibilité.\n\nCordialement,\n${data.settings.company.name}`;
    api.openExternal(`mailto:${r.op.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  };
  // Legs of the trip as airport pairs, for the flight-time estimate.
  const tripLegs = () => {
    const legs = (res?.legs || []).filter(l => l.from && l.to).map(l => [l.from, l.to]);
    return isReturn && res?.dep && res?.arr ? [...legs, [res.arr, res.dep]] : legs;
  };
  const makeQuote = async r => {
    const clientId = await ensureClient();
    const currency = data.settings.displayCurrency;
    // Positioning from the operator's base (else the closest operator base with this type), as in the quote editor.
    const b = quoteBase({ operatorId: r.op.id, opAircraftId: r.aircraft.id }, data, tripLegs()[0]?.[0], r.aircraft.typeKey);
    const estimate = estimateFlight(data, { opAircraftId: r.aircraft.id, operatorId: r.op.id, typeKey: r.aircraft.typeKey }, tripLegs(), currency, { pax, base: b.airport, baseFrom: b.from, dates: allLegs(f).map(l => l.date).filter(Boolean) });
    setQuote({
    date: today(), validityDays: 7, currency: data.settings.displayCurrency, status: 'Devis',
    dealId: saved?.dealId, clientId,
    route, flightDate: f.date, passengers: pax || '', aircraftLabel: `${r.type.label} ou équivalent`,
    // The operator stays out of the printed remarks: the client should not see who flies.
    operatorId: r.op.id, opAircraftId: r.aircraft.id,
    // Ready for the validated quotation (FR-EN): aircraft and one line per leg.
    registration: r.aircraft.registration || '', capacity: r.seats || '',
    legs: (() => {
      return allLegs(f).map(l => ({ ...l, pax: l.pax || '' }));
    })(),
    notes: [isMulti && `Multi-destinations : ${legLines(f).join(' ; ')}.`, isReturn && `Aller-retour${f.returnDate ? ', retour le ' + formatDate(f.returnDate, true) : ''}.`, f.catering && 'Catering à bord inclus.'].filter(Boolean).join(' '),
    lines: linesFromEstimate(estimate),
    ...(estimate?.commission ? { commission: estimate.commission } : {}),
    estimate: estimate || undefined
  });
  };

  return (
    <section className="panel rf">
      <form onSubmit={submit} noValidate>
        <div className="rf-head">
          <h2>Planifier un vol</h2>
          <div className="rf-trip" role="group" aria-label="Type de trajet">
            {[['oneway', 'Aller simple'], ['return', 'Aller-retour'], ['multi', 'Multi-destinations']].map(([k, l]) => <button type="button" key={k} aria-pressed={f.trip === k} onClick={() => setTrip(k)}>{l}</button>)}
          </div>
        </div>
        <h3 className="rf-sec">Le vol</h3>
        <div className="rf-grid">
          {isMulti ? <>
            <div className="rf-leg">
              <AirportInput id="qs-from" label="Départ 1" value={f.from} onChange={v => set('from', v)} error={errors.from} />
              <AirportInput id="qs-to" label="Destination 1" value={f.to} onChange={v => set('to', v)} error={errors.to} />
              <label className="rf-field"><span>Date 1</span><input type="date" value={f.date} onChange={e => set('date', e.target.value)} /></label>
              <PaxField f={f} set={set} errors={errors} label="Passagers 1" />
              <span />
            </div>
            {f.legs.map((l, i) => <div key={i} className="rf-leg">
              <AirportInput id={'qs-legfrom' + i} label={`Départ ${i + 2}`} value={l.from ?? legFrom(f, i)} onChange={v => setLeg(i, 'from', v)} error={errors['legFrom' + i]} />
              <AirportInput id={'qs-leg' + i} label={`Destination ${i + 2}`} value={l.to} onChange={v => setLeg(i, 'to', v)} error={errors['leg' + i]} />
              <label className="rf-field"><span>Date {i + 2}</span><input type="date" min={(i ? f.legs[i - 1].date : f.date) || undefined} value={l.date} onChange={e => setLeg(i, 'date', e.target.value)} aria-invalid={!!errors['legDate' + i]} />{errors['legDate' + i] && <span className="rf-err">{errors['legDate' + i]}</span>}</label>
              <label className="rf-field"><span>Passagers {i + 2} <Req /></span><input type="number" min="1" max="400" value={l.pax ?? legPax(f, i)} onChange={e => setLeg(i, 'pax', e.target.value)} aria-invalid={!!errors['legPax' + i]} />{errors['legPax' + i] && <span className="rf-err">{errors['legPax' + i]}</span>}</label>
              <button type="button" className="btn ghost small rf-leg-x" aria-label={`Retirer l’étape ${i + 2}`} onClick={() => removeLeg(i)}>Retirer</button>
            </div>)}
            <div className="rf-leg-add"><button type="button" className="btn ghost small" onClick={addLeg}><Icon name="plus" size={16} />Ajouter une étape</button>{errors.legs && <span className="rf-err" style={{ marginLeft: 12 }}>{errors.legs}</span>}</div>
          </> : <>
            <AirportInput id="qs-from" label="Départ" value={f.from} onChange={v => set('from', v)} error={errors.from} />
            <AirportInput id="qs-to" label="Destination" value={f.to} onChange={v => set('to', v)} error={errors.to} />
            <label className="rf-field"><span>Date de départ</span><input type="date" value={f.date} onChange={e => set('date', e.target.value)} /></label>
            {isReturn
              ? <label className="rf-field"><span>Date de retour</span><input type="date" min={f.date || undefined} value={f.returnDate} onChange={e => set('returnDate', e.target.value)} aria-invalid={!!errors.returnDate} />{errors.returnDate && <span className="rf-err">{errors.returnDate}</span>}</label>
              : <PaxField f={f} set={set} errors={errors} />}
            {isReturn && <PaxField f={f} set={set} errors={errors} />}
          </>}
          <div className="rf-field"><span>Options à bord</span>
            <div className="qs-checks">
              <label><input type="checkbox" checked={f.wifi} onChange={e => set('wifi', e.target.checked)} /> Wi-Fi</label>
              <label><input type="checkbox" checked={f.lav} onChange={e => set('lav', e.target.checked)} /> Toilettes fermées</label>
              <label><input type="checkbox" checked={f.catering} onChange={e => set('catering', e.target.checked)} /> Catering</label>
            </div>
          </div>
        </div>
        <h3 className="rf-sec">Client</h3>
        <div className="rf-grid rf-3">
          <div className="rf-field"><span>Nom complet <Req /></span><span className="civ-row"><select className="civ" aria-label="Civilité du client" value={f.civility || known?.civility || ''} onChange={e => set('civility', e.target.value)}><option value="">Civilité</option>{CIVILITIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select><ClientPicker clients={data.clients} value={f.name} invalid={!!errors.name} onType={typeName} onPick={pickClient} /></span>
            {errors.name && <span className="rf-err">{errors.name}</span>}</div>
          <label className="rf-field"><span>E-mail</span><input type="email" value={f.email} onChange={e => set('email', e.target.value)} placeholder="client@exemple.com" aria-invalid={!!(errors.email || errors.contact)} />{errors.email && <span className="rf-err">{errors.email}</span>}</label>
          <label className="rf-field"><span>Téléphone</span><input type="tel" value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="+225 …" aria-invalid={!!errors.contact} /></label>
        </div>
        {errors.contact && <p className="rf-err" style={{ margin: '8px 0 0' }}>{errors.contact}</p>}
        {known && !saved && <p className="sub" style={{ margin: '8px 0 0' }}>Client déjà dans l'annuaire : <b>{known.name}</b>{[known.email, known.phone].filter(Boolean).length ? ` (${[known.email, known.phone].filter(Boolean).join(' · ')})` : ''}. La demande lui sera rattachée.</p>}
        <label className="rf-field" style={{ marginTop: 16 }}><span>Précisions (facultatif)</span>
          <textarea rows={3} value={f.details} onChange={e => set('details', e.target.value)} placeholder="Besoins spécifiques, bagages, animaux, horaires…" />
        </label>
        <div className="rf-foot">
          <p className="sub"><Req /> Champ obligatoire. Indiquez au moins un e-mail ou un téléphone.<br />La demande est ajoutée aux demandes en cours (étape 1), le client à l'annuaire s'il est nouveau, puis la liste des appareils s'affiche.</p>
          {saved ? <button type="button" className="btn rf-btn ghost" onClick={reset}>Nouvelle demande</button>
            : <button type="submit" className="btn rf-btn">Choisir l'appareil</button>}
        </div>
        {saved && <p className="rf-ok">Demande « {saved.title} » enregistrée pour {saved.name}{saved.isNew ? ' (nouveau client, ajouté à la rubrique Clients)' : ''}. Choisissez un appareil ci-dessous pour créer le devis.</p>}
      </form>
      {res && (!res.dep || !res.arr) && <p className="warn">{!res.dep ? `Aéroport de départ introuvable : « ${f.from} ».` : `Aéroport d'arrivée introuvable : « ${f.to} ».`} Essayez le code OACI (ex. LFPB) ou le nom de la ville.</p>}
      {res?.dist != null && <>
        <h3 className="rf-sec" style={{ marginTop: 24, scrollMarginTop: 16 }} ref={resultsRef}>Appareils disponibles</h3>
        {res.legs.length > 1
          ? <div style={{ margin: '12px 0' }}>{res.legs.map((l, i) => l.from && l.to ? <div key={i}><b>{airportLabel(l.from)}</b> → <b>{airportLabel(l.to)}</b> : <b>{km(l.dist)} km</b>{l.dist === res.dist ? <span className="sub"> (plus longue étape, sert au calcul sans escale)</span> : null}</div> : null)}</div>
          : <p style={{ margin: '12px 0' }}><b>{airportLabel(res.dep)}</b> → <b>{airportLabel(res.arr)}</b> : <b>{km(res.dist)} km</b> <span className="sub">({km(Math.round(res.dist / NM))} NM, à vol d'oiseau)</span></p>}
        {res.missingStop && <p className="warn">Destination introuvable : « {res.missingStop} ». Essayez le code OACI ou le nom de la ville.</p>}
        <p className="sub" style={{ margin: '0 0 12px' }}>{all.length} appareil(s) pour {pax || '?'} passager(s){f.wifi || f.lav ? ', selon vos critères' : ''}, dont {nonStop} sans escale (rayon d'action supérieur à la distance + {Math.round((RANGE_MARGIN - 1) * 100)} % de marge). Classés par vol sans escale, puis par distance entre la base de l'opérateur et le départ.
          {f.catering ? ' Le catering se commande auprès de l’opérateur : à confirmer dans la demande de cotation.' : ''}</p>
        {all.length > 0 && <div className="flt" role="group" aria-label="Filtrer les appareils">
          <SearchSelect label="Pays de l'opérateur" all="Tous les pays" value={flt.country} onChange={v => setFilter('country', v)}
            options={choices.countries.map(c => ({ value: c.value, label: `${c.label} (${c.n})` }))} />
          <SearchSelect label="Compagnie" all="Toutes les compagnies" value={flt.operatorId} onChange={v => setFilter('operatorId', v)}
            options={choices.operators.filter(o => !flt.country || all.some(r => r.op.id === o.value && r.op.country === flt.country)).map(o => ({ value: o.value, label: `${o.label} (${o.n})` }))} />
          <SearchSelect label="Rayon d'action" all="Tous" value={flt.range} onChange={v => setFilter('range', v)} custom={RANGE_LABEL} placeholder="Ex. 5000 (km minimum)"
            options={[{ value: 'nonstop', label: 'Sans escale pour ce vol' }, ...[2000, 4000, 6000, 8000, 10000].map(k => ({ value: String(k), label: RANGE_LABEL(k) }))]} />
          <SearchSelect label="Positionnement" all="Peu importe" value={flt.reposition} onChange={v => setFilter('reposition', v)} custom={REPO_LABEL} placeholder="Ex. 800 (km maximum)"
            options={[{ value: '50', label: 'Déjà sur place (moins de 50 km)' }, ...[500, 1000, 2000, 3000].map(k => ({ value: String(k), label: REPO_LABEL(k) }))]} />
          {filtered && <button type="button" className="btn ghost small flt-reset" onClick={() => { setFlt(NO_FILTERS); setShown(12); }}>Effacer les filtres</button>}
        </div>}
        {filtered && <p className="sub" style={{ margin: '0 0 12px' }}><b>{results.length}</b> appareil(s) sur {all.length} avec ces filtres.</p>}
        <div className="ac-grid">{results.slice(0, shown).map(r => (
          <ModelCard key={r.aircraft.id} a={r.aircraft} need={res.dist} extra={<>
            <div style={{ margin: '2px 0 8px' }}><b>{r.op.name}</b><div className="sub">Base : {r.base ? airportLabel(r.base) : [r.op.city, r.op.country].filter(Boolean).join(', ') || 'inconnue'}{r.reposition != null ? ` · ${km(r.reposition)} km du départ` : ''}</div></div>
            <div className="sub" style={{ marginBottom: 8 }}>
              {r.nonStop === true ? <span className="pill-ok">Sans escale</span> : r.nonStop === false ? <span className="pill-no">Escale nécessaire</span> : <span className="pill-q">Rayon à compléter</span>}
              {' · '}Wi-Fi <Tag v={r.wifiOk} /> · Toilettes fermées <Tag v={r.lavOk} />{f.catering ? <> · Catering <Tag v="à confirmer" /></> : null}{r.paxUnknown ? ' · places à confirmer' : ''}
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <button className="btn small" onClick={() => makeQuote(r)}>Créer le devis</button>
              {r.op.email ? <button className="btn ghost small" onClick={() => askMail(r)}>Demander une cotation</button>
                : r.op.phone ? <button className="btn ghost small" onClick={() => api.openExternal('tel:' + r.op.phone.replace(/[^+\d]/g, ''))}>Appeler {r.op.phone}</button>
                  : <span className="sub">contact à compléter</span>}
            </div>
          </>} />
        ))}</div>
        {results.length > shown && <button className="btn ghost" onClick={() => setShown(n => n + 12)}>Afficher plus ({results.length - shown} restants)</button>}
        {results.length === 0 && filtered && all.length > 0 && <p className="sub">Aucun appareil avec ces filtres. Élargissez le positionnement ou le rayon, ou effacez les filtres.</p>}
        {all.length === 0 && <p className="sub">Aucun appareil de l'annuaire ne correspond. Réduisez les critères ou ajoutez des appareils dans Flotte.</p>}
      </>}
      {!res && <p className="sub" style={{ marginTop: 16 }}>Dès que le départ et la destination sont saisis, les appareils d'opérateurs qui conviennent s'affichent ici, avec photo, rayon d'action, Wi-Fi, toilettes et contact.</p>}
      {quote && <QuoteEditor initial={quote} onClose={() => setQuote(null)} />}
    </section>
  );
}

function PaxField({ f, set, errors, label = 'Passagers' }) {
  return (
    <label className="rf-field"><span>{label} <Req /></span>
      <input type="number" min="1" max="400" value={f.pax} onChange={e => set('pax', e.target.value)} aria-invalid={!!errors.pax} />
      {errors.pax && <span className="rf-err">{errors.pax}</span>}
    </label>
  );
}
