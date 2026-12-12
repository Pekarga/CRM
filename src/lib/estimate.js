// Automatic price estimate of a flight (ABDEL, 0.24.0: « faire l'estimation automatique en fonction
// des prix pratiqués par les opérateurs » ; 0.27.0: « trouver la grille tarifaire des opérateurs pour estimer
// automatiquement le prix du vol et aussi des FBO »).
//
// The estimate first uses what the broker already recorded in the app:
//   1. the hourly rate of an operator aircraft (Flotte → appareil → « Tarif horaire »),
//   2. operator price quotes received on deals (Cotations opérateurs),
//   3. the flight price of earlier quotes (quote lines, i.e. what the operator is paid).
// Each recorded price is turned into a price per flight hour, then the closest match wins:
// same aircraft, then same operator and type, then same type, then same category.
// Without any recorded price, it falls back to public price grids, always shown as indicative with their source:
//   4. the published hourly rate of the aircraft model (PUBLIC_RATES, Paramount Business Jets, December 2026:
//      aircraft, crew, fuel, insurance, catering; airport fees and taxes NOT included), plus the airport fees
//      that FBOs and airports publish by aircraft weight (fbo.feeGrid, see fbo-update-2026-12.js),
//   5. the all-inclusive hourly range of the category (MARKET_RATES, LunaJets), mid-point.
// The flight time of a trip is estimated from the great-circle distance and the cruise speed.

import { findAirport, distanceKm } from './search.js';
import { TYPE_BY_KEY, matchType, NM_TO_KM } from './aircraft-types.js';
import { convert, DEFAULT_QUOTE_LINES } from './domain.js';
import { MARKET_RATES } from './operators-seed.js';

// Published 2026 hourly charter rates per aircraft model (USD, one figure per model).
export const PUBLIC_RATES = {
  source: { label: 'Paramount Business Jets, tarifs horaires 2026 par appareil (revus le 3 déc. 2026)', url: 'https://paramountbusinessjets.com/private-jet-charter-pricing.html' },
  currency: 'USD',
  includes: 'appareil, équipage, carburant, assurance, maintenance et restauration standard ; hors taxes, redevances aéroport et mise en place',
  byType: {
    kingair200: 2400, kingair350: 2600, pc12: 2600, p180: 3500, phenom100: 3400, h400xp: 3750, cj2: 3900, cj4: 4200,
    phenom300: 4600, xls: 4700, h900xp: 5500, latitude: 6500, cl350: 7500, g450: 8500, cl605: 9000,
    global5000: 12000, f7x: 13000, lineage1000: 18000, bbj: 19500, acj319: 20000,
    // Not in the model table but given on the same page: CJ3 in a worked example, Challenger 604 in a case study (US).
    cj3: 4000, cl604: 8500
  }
};

// Typical maximum take-off weight of a category (tonnes), only to pick a band in an airport fee grid when the
// type has no mtowT of its own. Indicative: the exact weight of the aircraft decides the real fee.
export const CATEGORY_MTOW_T = {
  'Turbopropulseur': 5.5, 'Jet très léger': 4.5, 'Jet léger': 7.5, 'Jet léger supérieur': 9.5,
  'Jet moyen': 13, 'Jet moyen supérieur': 18, 'Gros porteur': 21, 'Long-courrier': 40
};
export const mtowOf = type => type?.mtowT || CATEGORY_MTOW_T[type?.category] || null;

// Typical cruise speed (knots) by category, used only when the catalogue has no figure for a type.
export const CATEGORY_KTS = {
  'Turbopropulseur': 280, 'Jet très léger': 360, 'Jet léger': 410, 'Jet léger supérieur': 430,
  'Jet moyen': 450, 'Jet moyen supérieur': 460, 'Gros porteur': 470, 'Long-courrier': 480
};
const DEFAULT_KTS = 420;
// Taxi, climb and descent added to each leg.
export const LEG_OVERHEAD_H = 0.3;

export const cruiseKts = type => type?.cruiseKts || CATEGORY_KTS[type?.category] || DEFAULT_KTS;

// Points of a route title such as « Dakar (GOBD) – Paris (LFPB) – Dakar (GOBD) », or
// « A – B / C – D » for multi-destinations with a new departure. « , 4 pax » and « A/R » are read.
export function routeLegs(route) {
  let s = String(route || '').replace(/,\s*\d+\s*pax\b.*$/i, '').trim();
  const ar = /\bA\/R\b/i.test(s);
  s = s.replace(/\bA\/R\b/i, '').trim();
  const legs = [];
  for (const seg of s.split(/\s+\/\s+/)) {
    const pts = seg.split(/\s+[–—-]\s+/).map(x => findAirport(x));
    for (let i = 1; i < pts.length; i++) if (pts[i - 1] && pts[i]) legs.push([pts[i - 1], pts[i]]);
  }
  if (ar && legs.length) legs.push(...legs.slice().reverse().map(([a, b]) => [b, a]));
  return legs;
}

// Legs of a validated-quote itinerary [{ from, to }].
export const itineraryLegs = legs => (legs || []).map(l => [findAirport(l.from), findAirport(l.to)]).filter(([a, b]) => a && b);

// Estimated flight hours of a list of legs for an aircraft type (rounded to 0.1 h).
export function flightHours(legs, type) {
  if (!legs?.length) return null;
  const kmh = cruiseKts(type) * NM_TO_KM;
  const h = legs.reduce((t, [a, b]) => t + distanceKm(a, b) / kmh + LEG_OVERHEAD_H, 0);
  return Math.round(h * 10) / 10;
}

const median = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Every price the broker recorded, as an hourly rate in EUR with what it is about.
export function priceObservations(data) {
  const rates = data.settings?.rates;
  const eur = (v, cur) => convert(Number(v) || 0, cur || 'EUR', 'EUR', rates);
  const opAc = id => (data.opAircraft || []).find(a => a.id === id);
  const out = [];
  for (const a of data.opAircraft || []) {
    if (Number(a.hourlyRate) > 0) out.push({ source: 'rate', opAircraftId: a.id, operatorId: a.operatorId, typeKey: a.typeKey, perHour: eur(a.hourlyRate, a.rateCurrency) });
  }
  const pricedDeals = new Set();
  for (const d of data.deals || []) {
    for (const x of d.operatorQuotes || []) {
      if (!(Number(x.price) > 0)) continue;
      const type = matchType(x.aircraft);
      const h = flightHours(routeLegs(d.title), type);
      if (!h) continue;
      pricedDeals.add(d.id);
      out.push({ source: 'operatorQuote', operatorId: x.operatorId, typeKey: type?.key || null, perHour: eur(x.price, x.currency || d.currency) / h });
    }
  }
  for (const q of data.quotes || []) {
    if (q.dealId && pricedDeals.has(q.dealId)) continue;
    const total = (q.lines || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);
    if (!(total > 0)) continue;
    // A quote still at the indicative public estimate is not an operator's price: it must not feed itself.
    if (['public', 'market'].includes(q.estimate?.source) && Math.round(total) === Math.round(estimateTotal(q.estimate))) continue;
    const ac = opAc(q.opAircraftId);
    const type = TYPE_BY_KEY[ac?.typeKey] || matchType(q.aircraftLabel);
    const legs = q.legs?.length ? itineraryLegs(q.legs) : [];
    const h = flightHours(legs.length ? legs : routeLegs(q.route), type);
    if (!h) continue;
    out.push({ source: 'quote', opAircraftId: q.opAircraftId || null, operatorId: q.operatorId || null, typeKey: type?.key || null, perHour: eur(total, q.currency) / h });
  }
  return out;
}

const TIERS = [
  ['cet appareil', (o, t) => t.opAircraftId && o.opAircraftId === t.opAircraftId],
  ['cet opérateur et ce type', (o, t) => t.operatorId && o.operatorId === t.operatorId && o.typeKey && o.typeKey === t.typeKey],
  ['ce type d’appareil', (o, t) => o.typeKey && o.typeKey === t.typeKey],
  ['cette catégorie', (o, t) => t.category && TYPE_BY_KEY[o.typeKey]?.category === t.category]
];

const icaoOf = a => String(a?.icao || a?.ident || a?.code || '').toUpperCase();
const fboIcao = f => String(f.airport || '').split('/')[0].trim().toUpperCase();

// Airport fees of a trip from the fee grids of the directory's FBOs: one turnaround per airport visited
// (first departure, then each arrival) and, when published, a fee per passenger and per movement.
export function airportFees(data, legs, type, pax = 0, currency = 'EUR') {
  const t = mtowOf(type);
  const grids = (data.fbos || []).filter(f => f.feeGrid?.bands?.length);
  const visits = [];
  legs.forEach(([a, b], i) => {
    if (i === 0 || icaoOf(legs[i - 1][1]) !== icaoOf(a)) visits.push(a);
    visits.push(b);
  });
  const detail = [], missing = [];
  let total = 0, paxTotal = 0;
  for (const ap of visits) {
    const code = icaoOf(ap);
    const f = grids.find(g => fboIcao(g) === code);
    if (!f || !t) { if (code && !missing.includes(code)) missing.push(code); continue; }
    const band = f.feeGrid.bands.find(([max]) => t < max);
    if (!band) { missing.push(code); continue; }
    const fee = convert(band[1], f.feeGrid.currency || 'EUR', currency, data.settings?.rates);
    total += fee;
    detail.push({ airport: code, fbo: f.name, amount: Math.round(fee) });
  }
  for (const [a, b] of legs) for (const ap of [a, b]) {
    const f = grids.find(g => fboIcao(g) === icaoOf(ap));
    if (f?.feeGrid.paxFee && pax > 0) paxTotal += convert(f.feeGrid.paxFee * pax, f.feeGrid.currency || 'EUR', currency, data.settings?.rates);
  }
  return { total: Math.round(total), pax: Math.round(paxTotal), detail, missing, mtowT: t };
}

// Estimate for a target { opAircraftId, operatorId, typeKey } over the given legs, in `currency`.
// Returns null when the trip is unknown; { hours, basis } without total when no price is known at all.
export function estimateFlight(data, target, legs, currency = 'EUR', { pax = 0 } = {}) {
  const type = TYPE_BY_KEY[target.typeKey] || null;
  const hours = flightHours(legs, type);
  if (!hours) return null;
  const t = { ...target, category: type?.category };
  const obs = priceObservations(data);
  const rates = data.settings?.rates;
  for (const [label, fits] of TIERS) {
    const hits = obs.filter(o => fits(o, t));
    if (!hits.length) continue;
    const perHourEur = median(hits.map(o => o.perHour));
    const perHour = convert(perHourEur, 'EUR', currency, rates);
    return { hours, perHour: Math.round(perHour), total: Math.round(perHour * hours), count: hits.length, basis: label, source: 'recorded', allIn: true };
  }
  const published = type && PUBLIC_RATES.byType[type.key];
  if (published) {
    const perHour = Math.round(convert(published, PUBLIC_RATES.currency, currency, rates));
    const fees = airportFees(data, legs, type, Number(pax) || 0, currency);
    return { hours, perHour, total: Math.round(perHour * hours), count: 0, basis: 'grille publique du modèle', source: 'public', allIn: false, fees,
      sourceLabel: PUBLIC_RATES.source.label, sourceUrl: PUBLIC_RATES.source.url };
  }
  const range = type && MARKET_RATES.categories[type.category];
  if (range) {
    const perHour = Math.round(convert((range[0] + range[1]) / 2, 'EUR', currency, rates));
    return { hours, perHour, total: Math.round(perHour * hours), count: 0, basis: 'grille publique de la catégorie', source: 'market', allIn: true,
      sourceLabel: MARKET_RATES.source.label, sourceUrl: MARKET_RATES.source.url };
  }
  return { hours, perHour: null, total: null, count: 0, basis: null };
}

// Quote lines from an estimated total, split with the usual shares (aircraft and crew, fees, taxes, catering).
export function estimatedLines(total) {
  return DEFAULT_QUOTE_LINES.map(([label, share]) => ({ label, amount: total ? Math.round(total * share) : '' }));
}

// Quote lines of an estimate. An all-inclusive price is split with the usual shares; a published hourly rate
// (fees not included) fills the aircraft line, then the airport fees found in the FBO fee grids.
export function linesFromEstimate(e) {
  if (!e?.total) return estimatedLines(null);
  if (e.allIn !== false) return estimatedLines(e.total);
  const [aircraft, fees, taxes, catering] = DEFAULT_QUOTE_LINES.map(([label]) => label);
  return [
    { label: aircraft, amount: e.total },
    { label: fees, amount: e.fees?.total || '' },
    { label: taxes, amount: e.fees?.pax || '' },
    { label: catering, amount: '' }
  ];
}

export const estimateTotal = e => (e?.total || 0) + (e?.allIn === false ? (e.fees?.total || 0) + (e.fees?.pax || 0) : 0);

// One sentence explaining an estimate, shown under the quote lines.
export function estimateNote(e, money) {
  if (!e) return '';
  const h = e.hours.toLocaleString('fr-FR');
  if (!e.total) return `Environ ${h} h de vol. Aucun prix enregistré ni tarif public pour ce type d'appareil : saisissez la cotation reçue (ou un tarif horaire dans Flotte).`;
  if (e.source === 'public') {
    const f = e.fees || {};
    const feeTxt = f.detail?.length
      ? ` Redevances d'après les grilles publiées : ${f.detail.map(d => `${d.airport} ${money(d.amount)}`).join(', ')}${f.missing?.length ? ` ; à demander pour ${f.missing.join(', ')}` : ''}.`
      : ` Redevances et taxes non publiées pour ${f.missing?.join(', ') || 'ces aéroports'} : à demander au FBO.`;
    return `Tarif indicatif : environ ${h} h × ${money(e.perHour)}/h (${e.sourceLabel}, hors taxes et redevances ; minimum facturable habituel de 2 à 3 h par jour).${feeTxt} À confirmer avec la cotation de l'opérateur.`;
  }
  if (e.source === 'market') return `Tarif indicatif : environ ${h} h × ${money(e.perHour)}/h, milieu de la fourchette de la catégorie (${e.sourceLabel}). À confirmer avec la cotation de l'opérateur.`;
  return `Estimation automatique : environ ${h} h de vol × ${money(e.perHour)}/h, médiane de ${e.count} prix d'opérateur pour ${e.basis}. Montants modifiables.`;
}
