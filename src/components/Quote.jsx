import { useState } from 'react';
import { Icon } from './Icon.jsx';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { CURRENCIES, DEFAULT_QUOTE_LINES, quoteTotal, quoteLinesTotal, quoteRevenue, quoteVisas, quoteOptions, today, formatMoney, CIVILITIES, quoteCivility, convertQuote } from '../lib/domain.js';
import { countries, countryEn } from '../lib/countries.js';
import { quoteHtml } from '../lib/quotePdf.js';
import { validatedQuoteHtml, pdfDecor, quoteRef, withModelCompany } from '../lib/quoteValidatedPdf.js';
import { Modal, ConfirmButton } from './ui.jsx';
import { estimateFlight, linesFromEstimate, estimateNote, routeLegs, itineraryLegs, fillEmptyLines, POSITIONING_LABEL } from '../lib/estimate.js';
import { findAirport, operatorBase, airportLabel, nearestOperatorBase } from '../lib/search.js';
import { TYPE_BY_KEY, matchType } from '../lib/aircraft-types.js';

// Two steps since 0.10.0 (ABDEL): « Devis client » then « Devis validé ». Older statuses stay
// readable: Envoyé and Refusé count as client quotes, Effectué as validated.
export const QUOTE_STATUS = ['Devis', 'Validé'];
export const STATUS_LABEL = { 'Devis': 'Devis client', 'Validé': 'Devis validé', 'Envoyé': 'Envoyé (ancien)', 'Effectué': 'Effectué (ancien)', 'Refusé': 'Refusé (ancien)' };
export const isValidated = q => q.status === 'Validé' || q.status === 'Effectué';
export const QUOTE_STATUS_OLD = { 'Brouillon': 'Devis', 'Accepté': 'Validé' };

export async function exportQuotePdf(q, data, notify) {
  const client = data.clients.find(c => c.id === q.clientId);
  if (isValidated(q)) {
    const company = withModelCompany(data.settings.company || {});
    const full = { ...q, ...validatedDefaults(q, data) };
    const ref = full.ref;
    const file = `Cotation_${ref.replace(/\//g, '-')}_FR-EN ${client?.name || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
    const path = await api.savePdf(validatedQuoteHtml(full, { client, company, quotes: data.quotes }), file, pdfDecor(company));
    if (path) notify('Cotation enregistrée : ' + path);
    return;
  }
  const file = `${q.number} ${client?.name || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
  const path = await api.savePdf(quoteHtml(q, { client, company: data.settings.company }), file);
  if (path) notify('Devis enregistré : ' + path);
}

// Builds a new quote from a deal, with the usual lines split from the deal amount.
export function quoteFromDeal(deal) {
  return {
    dealId: deal.id, clientId: deal.clientId, date: today(), validityDays: 7, currency: deal.currency || 'EUR',
    route: deal.title, flightDate: deal.closeDate, aircraftLabel: '', passengers: '', status: 'Devis', notes: '',
    lines: DEFAULT_QUOTE_LINES.map(([label, share]) => ({ label, amount: Math.round((Number(deal.amount) || 0) * share) }))
  };
}

// Aircraft of a quote: the operator aircraft chosen in the search, else the fleet aircraft or the
// catalogue type named in « Appareil ».
export function quoteAircraft(q, data) {
  const label = String(q.aircraftLabel || '').toLowerCase();
  const hasReg = a => a.registration && label.includes(String(a.registration).toLowerCase());
  const opAc = (data.opAircraft || []).find(a => a.id === q.opAircraftId) || (label && (data.opAircraft || []).find(hasReg)) || null;
  const own = !opAc && label ? (data.aircraft || []).find(hasReg) : null;
  const type = TYPE_BY_KEY[opAc?.typeKey] || matchType(q.aircraftLabel) || matchType(own?.type) || null;
  return { opAc, own, type, registration: opAc?.registration || own?.registration || '', seats: own?.seats || type?.seats || '' };
}

// Price estimate of a quote from the prices operators charged before (see lib/estimate.js).
export function quoteEstimate(q, data) {
  const { opAc, type } = quoteAircraft(q, data);
  const legs = q.legs?.length ? itineraryLegs(q.legs) : [];
  const pax = Math.max(Number(q.passengers) || 0, ...(q.legs || []).map(l => Number(l.pax) || 0));
  const trip = legs.length ? legs : routeLegs(q.route);
  const b = quoteBase(q, data, trip[0]?.[0], type?.key);
  const dates = (q.legs || []).map(l => l.date).filter(Boolean);
  if (!dates.length && q.flightDate) dates.push(q.flightDate);
  return estimateFlight(data, { opAircraftId: opAc?.id, operatorId: q.operatorId || opAc?.operatorId, typeKey: type?.key }, trip, q.currency || 'EUR', { pax, base: b.airport, baseFrom: b.from, dates });
}

// Base of the aircraft for the positioning: the one typed on the quote, else the operator's base,
// else the closest base of an operator of the directory flying this type (or category).
export function quoteBase(q, data, dep, typeKey) {
  const typed = String(q.positioningBase || '').trim();
  if (typed) return { airport: findAirport(typed), typed: true, from: 'saisie' };
  const opId = q.operatorId || quoteAircraft(q, data).opAc?.operatorId;
  const op = opId && (data.operators || []).find(o => o.id === opId);
  const own = op ? operatorBase(op) : null;
  if (own) return { airport: own, typed: false, from: `base de l’opérateur ${op.name}`, label: 'base de l’opérateur' };
  if (dep === undefined) {
    const { type } = quoteAircraft(q, data);
    const legs = q.legs?.length ? itineraryLegs(q.legs) : [];
    dep = (legs.length ? legs : routeLegs(q.route))[0]?.[0];
    typeKey = type?.key;
  }
  const near = nearestOperatorBase(data, dep, typeKey);
  if (near) return { airport: near.airport, typed: false, from: `base la plus proche d’un opérateur de l’annuaire avec ce ${near.match === 'type' ? 'type' : 'type de catégorie'} (${near.op.name})`, label: `${near.op.name}, le plus proche` };
  return { airport: null, typed: false };
}

export function QuoteEditor({ initial, onClose, onSaved = onClose }) {
  const { data, save, remove, notify } = useApp();
  const [q, setQ] = useState(() => {
    const q0 = { lines: [], ...initial };
    // Immatriculation and capacity come from the chosen aircraft when they are still empty.
    const ac = quoteAircraft(q0, data);
    if (!q0.registration && ac.registration) q0.registration = ac.registration;
    if (!q0.capacity && ac.seats) q0.capacity = ac.seats;
    // A new quote without prices starts with the automatic estimate (ABDEL, 0.24.0).
    if (!q0.id && !quoteLinesTotal(q0) && !q0.estimate) {
      const e = quoteEstimate(q0, data);
      if (e?.total) return { ...q0, lines: linesFromEstimate(e), estimate: e, ...withCommission(q0, e) };
      if (e) return { ...q0, estimate: e };
    }
    // A quote estimated before 0.29.0 only had the aircraft line: its empty fee, tax and catering lines
    // are filled now, the amounts already typed stay (ABDEL: « les autres champs ne sont pas automatisés »).
    if (q0.estimate?.source === 'public' && !q0.estimate.extras) {
      const e = quoteEstimate(q0, data);
      if (e?.source === 'public') {
        const est = { ...e, total: q0.estimate.total, perHour: q0.estimate.perHour, positioning: q0.estimate.positioning };
        return { ...q0, lines: fillEmptyLines(q0.lines, est), estimate: est };
      }
    }
    // An estimated quote without a positioning line (before 0.32.0) gets it on opening.
    if (q0.estimate?.perHour && !(q0.lines || []).some(l => l.label === POSITIONING_LABEL)) {
      const e = quoteEstimate(q0, data);
      const p = e?.perHour ? positioningOf(e, q0.estimate.perHour) : null;
      return { ...q0, estimate: { ...q0.estimate, positioning: p }, lines: [...q0.lines.slice(0, 1), { label: POSITIONING_LABEL, amount: p?.amount || '' }, ...q0.lines.slice(1)] };
    }
    return q0;
  });
  const reestimate = () => {
    const e = quoteEstimate(q, data);
    if (!e) return notify('Trajet introuvable : indiquez des aéroports connus (ex. « Dakar (GOBD) – Paris (LFPB) »).');
    setQ(o => ({ ...o, estimate: e, ...(e.total ? { lines: linesFromEstimate(e), ...withCommission(o, e) } : {}) }));
    if (!e.total) notify('Choisissez l’appareil (type connu) pour estimer le prix : aucun tarif enregistré ni public pour cet appareil.');
  };
  // Changing the passenger count updates the fee, tax and catering lines that still hold the estimate
  // (a line typed by hand is kept).
  const setPassengers = v => setQ(o => {
    const next = { ...o, passengers: v };
    if (o.estimate?.source !== 'public') return next;
    const e = quoteEstimate(next, data);
    if (e?.source !== 'public') return next;
    const est = { ...e, total: o.estimate.total, perHour: o.estimate.perHour, positioning: o.estimate.positioning };
    const before = linesFromEstimate(o.estimate), after = linesFromEstimate(est);
    const lines = o.lines.map(l => {
      const i = before.findIndex(x => x.label === l.label);
      if (i < 1) return l;
      return (Number(l.amount) || 0) === (Number(before[i].amount) || 0) ? { ...l, amount: after[i].amount } : l;
    });
    return { ...next, estimate: est, lines };
  });
  // Another base recomputes the positioning line, unless its amount was typed by hand.
  const setBase = v => setQ(o => {
    const next = { ...o, positioningBase: v };
    if (!o.estimate?.perHour) return next;
    const e = quoteEstimate(next, data);
    const p = e?.perHour ? positioningOf(e, o.estimate.perHour) : null;
    const old = o.estimate.positioning?.amount || 0;
    const i = o.lines.findIndex(l => l.label === POSITIONING_LABEL);
    let lines = o.lines;
    if (i >= 0 && (Number(o.lines[i].amount) || 0) !== old) return { ...next, estimate: { ...o.estimate, positioning: p } };
    if (i >= 0) lines = o.lines.map((l, j) => j === i ? { ...l, amount: p?.amount || '' } : l);
    else lines = [...o.lines.slice(0, 1), { label: POSITIONING_LABEL, amount: p?.amount || '' }, ...o.lines.slice(1)];
    return { ...next, estimate: { ...o.estimate, positioning: p }, lines };
  });
  const base = quoteBase(q, data);
  const money = v => formatMoney(v, q.currency, { compact: false });
  const set = (k, v) => setQ(o => ({ ...o, [k]: v }));
  const setLine = (i, k, v) => setQ(o => ({ ...o, lines: o.lines.map((l, j) => j === i ? { ...l, [k]: v } : l) }));
  const client = data.clients.find(c => c.id === q.clientId);
  // Choosing an aircraft fills its immatriculation and capacity (ABDEL: « immatriculation renseignée automatiquement »).
  const setAircraft = label => setQ(o => {
    const next = { ...o, aircraftLabel: label };
    const ac = quoteAircraft({ ...next, opAircraftId: undefined }, data);
    if (!ac.registration) return next;
    return { ...next, registration: ac.registration, capacity: o.capacity || ac.seats || '', ...(ac.opAc ? { opAircraftId: ac.opAc.id, operatorId: ac.opAc.operatorId } : {}) };
  });

  const persist = async () => {
    let item = { ...q, ...(isValidated(q) ? validatedDefaults(q, data) : {}), lines: q.lines.filter(l => l.label || l.amount).map(l => ({ label: l.label, amount: Number(l.amount) || 0 })) };
    if (!item.number) item.number = await api.nextNumber('quote');
    if (!item.id) item.id = crypto.randomUUID();
    // The civilité chosen here becomes the client's, so the next quotes start with it.
    const client = data.clients.find(c => c.id === item.clientId);
    if (client && item.civility && client.civility !== item.civility) await save('clients', { id: client.id, civility: item.civility });
    // An immatriculation typed here is kept on the operator aircraft, so the next quotes fill it.
    const opAc = (data.opAircraft || []).find(a => a.id === item.opAircraftId);
    if (opAc && item.registration && !opAc.registration) await save('opAircraft', { id: opAc.id, registration: item.registration });
    const next = await save('quotes', item);
    setQ(item);
    return { item, next };
  };

  return (
    <Modal title={q.number ? `Devis ${q.number}` : 'Nouveau devis'} onClose={onClose} className="wide">
      <div className="form">
        <label>Client *
          <span className="civ-row">
            <select className="civ" aria-label="Civilité du client" value={quoteCivility(q, client)} onChange={e => set('civility', e.target.value)}><option value="">Civilité</option>{CIVILITIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
            <select value={q.clientId || ''} onChange={e => setQ(o => ({ ...o, clientId: e.target.value, civility: '', salutation: '' }))}><option value="">—</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </span></label>
        <label>Trajet<input value={q.route || ''} onChange={e => set('route', e.target.value)} /></label>
        <label>Date du vol<input type="date" value={q.flightDate || ''} onChange={e => set('flightDate', e.target.value)} /></label>
        <label>Appareil<input list="ac-list" value={q.aircraftLabel || ''} onChange={e => setAircraft(e.target.value)} placeholder="ex. Citation XLS+ ou équivalent" /></label>
        <datalist id="ac-list">{data.aircraft.map(a => <option key={a.id} value={`${a.type} ${a.registration}`} />)}{(data.opAircraft || []).filter(a => a.registration).map(a => <option key={a.id} value={`${TYPE_BY_KEY[a.typeKey]?.label || a.typeKey} ${a.registration}`}>{data.operators.find(o => o.id === a.operatorId)?.name || ''}</option>)}</datalist>
        <label>Passagers<input type="number" value={q.passengers || ''} onChange={e => setPassengers(e.target.value)} /></label>
        <label>Devise<select value={q.currency} onChange={e => setQ(o => convertQuote(o, e.target.value, data.settings?.rates))}>{Object.entries(CURRENCIES).map(([k, c]) => <option key={k} value={k}>{c.label} ({c.symbol})</option>)}</select></label>
        <label>Date du devis<input type="date" value={q.date || ''} onChange={e => set('date', e.target.value)} /></label>
        <label>Validité (jours)<input type="number" value={q.validityDays || ''} onChange={e => set('validityDays', e.target.value)} /></label>
        <label>Statut<select value={q.status} onChange={e => set('status', e.target.value)}>{[...new Set([...QUOTE_STATUS, q.status].filter(Boolean))].map(s => <option key={s} value={s}>{STATUS_LABEL[s] || s}</option>)}</select></label>
        <label>Base de l'appareil (positionnement)<input list="base-list" value={q.positioningBase || ''} onChange={e => setBase(e.target.value)} placeholder={!base.typed && base.airport ? `${airportLabel(base.airport)} (${base.label})` : 'ex. Paris (LFPB)'} /></label>
        <datalist id="base-list">{[...new Map((data.operators || []).map(operatorBase).filter(Boolean).map(a => [a.code, a])).values()].map(a => <option key={a.code} value={`${a.city || a.name} (${a.code})`} />)}</datalist>
        <label className="full">Prix du vol (lignes du devis)
          <table className="lines"><tbody>
            {q.lines.map((l, i) => (
              <tr key={i}>
                <td style={{ width: '64%' }}><input value={l.label} onChange={e => setLine(i, 'label', e.target.value)} aria-label="Désignation" /></td>
                <td><input type="number" step="any" value={l.amount} onChange={e => setLine(i, 'amount', e.target.value)} aria-label="Montant" style={{ textAlign: 'right' }} /></td>
                <td style={{ width: 36 }}><button type="button" className="x" aria-label="Retirer la ligne" onClick={() => setQ(o => ({ ...o, lines: o.lines.filter((_, j) => j !== i) }))}>–</button></td>
              </tr>
            ))}
            <tr><td><button type="button" className="btn ghost small" onClick={() => setQ(o => ({ ...o, lines: [...o.lines, { label: '', amount: '' }] }))}><Icon name="plus" size={16} />Ajouter une ligne</button>{' '}<button type="button" className="btn ghost small" onClick={reestimate}>Estimer automatiquement</button></td><td className="n"><b>{formatMoney(quoteLinesTotal(q), q.currency, { compact: false })}</b></td><td /></tr>
          </tbody></table>
          {q.estimate && <span className="sub est-note">{estimateNote(q.estimate, money)}</span>}
        </label>
        <CotationFields q={q} set={set} />
        {isValidated(q) && <ValidatedFields q={q} set={set} auto={quoteAircraft(q, data)} />}
        <label className="full">Remarques (imprimées sur le devis)<textarea value={q.notes || ''} onChange={e => set('notes', e.target.value)} /></label>
      </div>
      <div className="acts" style={{ justifyContent: 'space-between' }}>
        <span>{q.id && <ConfirmButton onConfirm={async () => { await remove('quotes', q.id); onClose(); }}>Supprimer</ConfirmButton>}</span>
        <span style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost" onClick={async () => { if (!q.clientId) return notify('Choisissez un client.'); await persist(); notify('Devis enregistré.'); onSaved(); }}>Enregistrer</button>
          <button className="btn" onClick={async () => { if (!q.clientId) return notify('Choisissez un client.'); const { item, next } = await persist(); await exportQuotePdf(item, next || data, notify); onSaved(); }}>{isValidated(q) ? 'Enregistrer et créer la cotation PDF' : 'Enregistrer et créer le PDF'}</button>
        </span>
      </div>
    </Modal>
  );
}

// Fills what the validated quotation needs and the broker did not touch.
function validatedDefaults(q, data) {
  return {
    ref: q.ref || quoteRef(q, data.quotes, withModelCompany(data.settings.company || {}).refPrefix),
    services: q.services || DEFAULT_SERVICES,
    legs: q.legs?.length ? q.legs : defaultLegs(q)
  };
}
const defaultLegs = q => [{ date: q.flightDate || '', from: String(q.route || '').split(' – ')[0] || '', to: String(q.route || '').split(' – ')[1] || '', pax: q.passengers || '' }];

const DEFAULT_SERVICES = [{ fr: 'Handling, taxes et FBO', en: 'Handling, taxes & FBO' }];

// Extra details of a validated quote, printed on the « Cotation de vol charter » (FR-EN).
function ValidatedFields({ q, set, auto }) {
  const legs = q.legs?.length ? q.legs : defaultLegs(q);
  const services = q.services || DEFAULT_SERVICES;
  const setLeg = (i, k, v) => set('legs', legs.map((l, j) => j === i ? { ...l, [k]: v } : l));
  const setSvc = (i, k, v) => set('services', services.map((x, j) => j === i ? { ...x, [k]: v } : x));
  return (
    <div className="full vq">
      <h3>Cotation validée (PDF FR-EN)</h3>
      <div className="vq-grid">
        <label>Immatriculation<input value={q.registration ?? ''} onChange={e => set('registration', e.target.value)} placeholder={auto?.opAc && !auto.registration ? 'à compléter' : 'ex. CN-TMW'} /></label>
        <label>Capacité (pax)<input type="number" min="1" value={q.capacity || ''} onChange={e => set('capacity', e.target.value)} /></label>
        <label>Émise par<input value={q.issuedBy || ''} onChange={e => set('issuedBy', e.target.value)} placeholder="Nom de la personne" /></label>
      </div>
      <b className="vq-t">Itinéraire</b>
      <table className="lines"><tbody>
        {legs.map((l, i) => (
          <tr key={i}>
            <td style={{ width: 140 }}><input type="date" value={l.date || ''} onChange={e => setLeg(i, 'date', e.target.value)} aria-label={`Date étape ${i + 1}`} /></td>
            <td><input value={l.from || ''} onChange={e => setLeg(i, 'from', e.target.value)} placeholder="Départ (ex. Dakar (GOBD))" aria-label={`Départ étape ${i + 1}`} /></td>
            <td><input value={l.to || ''} onChange={e => setLeg(i, 'to', e.target.value)} placeholder="Arrivée" aria-label={`Arrivée étape ${i + 1}`} /></td>
            <td style={{ width: 80 }}><input type="number" min="1" value={l.pax ?? ''} onChange={e => setLeg(i, 'pax', e.target.value)} aria-label={`Passagers étape ${i + 1}`} placeholder="pax" /></td>
            <td style={{ width: 36 }}>{legs.length > 1 && <button type="button" className="x" aria-label="Retirer l'étape" onClick={() => set('legs', legs.filter((_, j) => j !== i))}>–</button>}</td>
          </tr>
        ))}
        <tr><td colSpan={5}><button type="button" className="btn ghost small" onClick={() => { const last = legs[legs.length - 1] || {}; set('legs', [...legs, { date: '', from: last.to || '', to: '', pax: last.pax ?? '' }]); }}><Icon name="plus" size={16} />Ajouter une étape</button></td></tr>
      </tbody></table>
      <b className="vq-t">Services inclus</b>
      <table className="lines"><tbody>
        {services.map((x, i) => (
          <tr key={i}>
            <td><input value={x.fr} onChange={e => setSvc(i, 'fr', e.target.value)} placeholder="Description (FR)" aria-label="Service en français" /></td>
            <td><input value={x.en} onChange={e => setSvc(i, 'en', e.target.value)} placeholder="Description (EN)" aria-label="Service en anglais" /></td>
            <td style={{ width: 36 }}><button type="button" className="x" aria-label="Retirer le service" onClick={() => set('services', services.filter((_, j) => j !== i))}>–</button></td>
          </tr>
        ))}
        <tr><td colSpan={3}><button type="button" className="btn ghost small" onClick={() => set('services', [...services, { fr: '', en: '' }])}><Icon name="plus" size={16} />Ajouter un service</button></td></tr>
      </tbody></table>
      <p className="sub" style={{ margin: '4px 0 0' }}>Le PDF imprime le prix tout compris, les visas et options comme services inclus, puis le contrat d'affrètement et la page marchandises dangereuses.</p>
    </div>
  );
}

// « Cotation » part of a quote (ABDEL): one visa line per country with its cost, paid options with
// their cost, and the broker's commission. All of it goes into the all-in price; only the
// commission is booked as revenue.
function CotationFields({ q, set }) {
  const visas = quoteVisas(q), options = quoteOptions(q);
  const m = v => formatMoney(v, q.currency, { compact: false });
  const setRow = (key, list, i, k, v) => set(key, list.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const sum = list => list.reduce((t, x) => t + (Number(x.cost) || 0), 0);
  return (
    <div className="full vq">
      <h3>Cotation</h3>
      <b className="vq-t">VISA (un par pays)</b>
      <datalist id="countries-fr">{countries().map(c => <option key={c.code} value={c.fr} />)}</datalist>
      <table className="lines"><tbody>
        {visas.map((x, i) => (
          <tr key={i}>
            <td><input list="countries-fr" value={x.country || ''} onChange={e => setRow('visas', visas, i, 'country', e.target.value)} placeholder="Pays (ex. Bénin)" aria-label={`Pays du visa ${i + 1}`} /></td>
            <td><input value={x.en ?? ''} onChange={e => setRow('visas', visas, i, 'en', e.target.value)} placeholder={countryEn(x.country) || 'Country (EN)'} aria-label={`Pays en anglais, visa ${i + 1}`} /></td>
            <td style={{ width: 150 }}><input type="number" step="any" value={x.cost ?? ''} onChange={e => setRow('visas', visas, i, 'cost', e.target.value)} placeholder="Coût" aria-label={`Coût du visa ${i + 1}`} style={{ textAlign: 'right' }} /></td>
            <td style={{ width: 36 }}><button type="button" className="x" aria-label="Retirer le visa" onClick={() => set('visas', visas.filter((_, j) => j !== i))}>–</button></td>
          </tr>
        ))}
        <tr><td colSpan={2}><button type="button" className="btn ghost small" onClick={() => set('visas', [...visas, { country: '', en: '', cost: '' }])}><Icon name="plus" size={16} />Ajouter un visa</button></td><td className="n"><b>{m(sum(visas))}</b></td><td /></tr>
      </tbody></table>
      <b className="vq-t">Options</b>
      <table className="lines"><tbody>
        {options.map((x, i) => (
          <tr key={i}>
            <td><input value={x.label || ''} onChange={e => setRow('options', options, i, 'label', e.target.value)} placeholder="Option (ex. Catering premium)" aria-label={`Option ${i + 1}`} /></td>
            <td><input value={x.en || ''} onChange={e => setRow('options', options, i, 'en', e.target.value)} placeholder="Option (EN)" aria-label={`Option ${i + 1} en anglais`} /></td>
            <td style={{ width: 150 }}><input type="number" step="any" value={x.cost ?? ''} onChange={e => setRow('options', options, i, 'cost', e.target.value)} placeholder="Coût" aria-label={`Coût de l'option ${i + 1}`} style={{ textAlign: 'right' }} /></td>
            <td style={{ width: 36 }}><button type="button" className="x" aria-label="Retirer l'option" onClick={() => set('options', options.filter((_, j) => j !== i))}>–</button></td>
          </tr>
        ))}
        <tr><td colSpan={2}><button type="button" className="btn ghost small" onClick={() => set('options', [...options, { label: '', en: '', cost: '' }])}><Icon name="plus" size={16} />Ajouter une option</button></td><td className="n"><b>{m(sum(options))}</b></td><td /></tr>
      </tbody></table>
      <div className="vq-opt">
        <label>Commission ({q.currency}), incluse dans le prix, non détaillée pour le client<input type="number" step="any" value={q.commission ?? ''} onChange={e => set('commission', e.target.value)} placeholder="0" /></label>
      </div>
      <table className="cot-sum"><tbody>
        <tr><td>Prix du vol</td><td className="n">{m(quoteLinesTotal(q))}</td></tr>
        <tr><td>VISA ({visas.length})</td><td className="n">{m(sum(visas))}</td></tr>
        <tr><td>Options ({options.length})</td><td className="n">{m(sum(options))}</td></tr>
        <tr><td>Commission</td><td className="n">{m(Number(q.commission) || 0)}</td></tr>
        <tr className="tot"><td>Prix tout compris</td><td className="n">{m(quoteTotal(q))}</td></tr>
        <tr className="rev"><td>Comptabilisé (commission)</td><td className="n">{m(quoteRevenue(q))}</td></tr>
      </tbody></table>
    </div>
  );
}

// Positioning of an estimate at the hourly rate already used on the quote.
// The commission of the pricing rules (Réglages → Règles de cotation) fills an empty commission only.
export const withCommission = (q, e) => e?.commission && !(Number(q.commission) > 0) ? { commission: e.commission } : {};

function positioningOf(e, perHour) {
  const p = e.positioning;
  return p ? { ...p, perHour, amount: Math.round(p.hours * perHour) } : null;
}
