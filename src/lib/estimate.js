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
    const trip = flightHours(legs.length ? legs : routeLegs(q.route), type);
    if (!trip) continue;
    // A priced positioning line counts its empty flight hours too.
    const positioned = (q.lines || []).some(l => l.label === POSITIONING_LABEL && Number(l.amount) > 0);
    const h = trip + (positioned ? Number(q.estimate?.positioning?.hours) || 0 : 0);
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
// An airport without a grid of its own gets the average of the published grids for the same weight
// (ABDEL 2026-12-14: « les autres champs ne sont pas automatisés »), marked `ref` and listed in `missing`.
export function airportFees(data, legs, type, pax = 0, currency = 'EUR') {
  const t = mtowOf(type);
  const grids = (data.fbos || []).filter(f => f.feeGrid?.bands?.length);
  const visits = [];
  legs.forEach(([a, b], i) => {
    if (i === 0 || icaoOf(legs[i - 1][1]) !== icaoOf(a)) visits.push(a);
    visits.push(b);
  });
  const rates = data.settings?.rates;
  const bandFee = (f, w) => { const band = f.feeGrid.bands.find(([max]) => w < max); return band ? convert(band[1], f.feeGrid.currency || 'EUR', currency, rates) : null; };
  const refHits = t ? grids.map(f => ({ f, fee: bandFee(f, t) })).filter(x => x.fee != null) : [];
  const reference = refHits.length ? refHits.reduce((s, x) => s + x.fee, 0) / refHits.length : null;
  const detail = [], missing = [];
  let total = 0, paxTotal = 0;
  for (const ap of visits) {
    const code = icaoOf(ap);
    const f = grids.find(g => fboIcao(g) === code);
    const fee = f && t ? bandFee(f, t) : null;
    if (fee != null) { total += fee; detail.push({ airport: code, fbo: f.name, amount: Math.round(fee) }); continue; }
    if (code && !missing.includes(code)) missing.push(code);
    if (reference != null) { total += reference; detail.push({ airport: code, amount: Math.round(reference), ref: true }); }
  }
  for (const [a, b] of legs) for (const ap of [a, b]) {
    const f = grids.find(g => fboIcao(g) === icaoOf(ap));
    if (f?.feeGrid.paxFee && pax > 0) paxTotal += convert(f.feeGrid.paxFee * pax, f.feeGrid.currency || 'EUR', currency, rates);
  }
  return { total: Math.round(total), pax: Math.round(paxTotal), detail, missing, mtowT: t,
    reference: reference == null ? null : Math.round(reference), referenceFrom: refHits.map(x => x.f.airportName || x.f.city || x.f.name) };
}

// French solidarity tax on air tickets, business aviation rate (tarif de solidarité, « aviation d'affaires »,
// aircraft of 19 seats or fewer), per passenger embarked in France, since 1 March 2025 (ministry notice, January 2026).
export const TSBA = {
  source: { label: 'Taxe de solidarité sur les billets d’avion, tarif aviation d’affaires (notice du ministère, janv. 2026)', url: 'https://www.ecologie.gouv.fr/sites/default/files/documents/ts_notice_fr_2026.pdf' },
  // [européenne ou assimilée, intermédiaire (1 000 à 5 500 km), lointaine (> 5 500 km)], EUR per passenger
  turboprop: [210, 675, 1025],
  jet: [420, 1015, 2100]
};
// Embarking here pays the tax (metropolitan France and overseas departments); « européenne ou assimilée » destinations.
const TSBA_FROM = new Set(['FR', 'GP', 'MQ', 'GF', 'RE', 'YT']);
const TSBA_EUROPE = new Set(['FR', 'GP', 'MQ', 'GF', 'RE', 'YT', 'BL', 'MF', 'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'GR', 'HR', 'HU',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'IS', 'LI', 'NO', 'CH', 'AD', 'MC', 'GB', 'SM']);

// Passenger taxes of a trip: the French solidarity tax on each leg that leaves France.
export function passengerTaxes(data, legs, type, pax = 0, currency = 'EUR') {
  const rates = data.settings?.rates;
  const grid = type?.category === 'Turbopropulseur' ? TSBA.turboprop : TSBA.jet;
  const detail = [];
  let total = 0;
  if (pax > 0 && !(type?.seats > 19)) {
    for (const [a, b] of legs) {
      if (!TSBA_FROM.has(a.country)) continue;
      const band = TSBA_EUROPE.has(b.country) ? 0 : distanceKm(a, b) <= 5500 ? 1 : 2;
      const amount = convert(grid[band] * pax, 'EUR', currency, rates);
      total += amount;
      detail.push({ from: icaoOf(a), to: icaoOf(b), band: ['européenne', 'intermédiaire', 'lointaine'][band], amount: Math.round(amount) });
    }
  }
  return { total: Math.round(total), detail, pax };
}

// Catering: a flat amount per passenger and per leg (simple meal tray from an aviation caterer), indicative.
// Not a published price: the broker can change it in Paramètres (settings.cateringPerPax, EUR).
export const CATERING_PER_PAX_EUR = 60;
export function cateringCost(data, legs, pax = 0, currency = 'EUR') {
  const per = Number(data.settings?.cateringPerPax) > 0 ? Number(data.settings.cateringPerPax) : CATERING_PER_PAX_EUR;
  const perPax = convert(per, 'EUR', currency, data.settings?.rates);
  return { total: Math.round(perPax * pax * legs.length), perPax: Math.round(perPax), pax, legs: legs.length };
}

// Fees, taxes and catering of a trip, for the lines that come on top of a price that excludes them.
// Without a passenger count, the seats of the aircraft are used (and said so in the note).
export function tripExtras(data, legs, type, pax = 0, currency = 'EUR') {
  const n = Number(pax) > 0 ? Number(pax) : (Number(type?.seats) > 0 && type.seats <= 19 ? Number(type.seats) : 0);
  return {
    paxAssumed: !(Number(pax) > 0) && n > 0, paxCount: n,
    fees: airportFees(data, legs, type, n, currency),
    taxes: passengerTaxes(data, legs, type, n, currency),
    catering: cateringCost(data, legs, n, currency)
  };
}

// Estimate for a target { opAircraftId, operatorId, typeKey } over the given legs, in `currency`.
// Returns null when the trip is unknown; { hours, basis } without total when no price is known at all.
export function estimateFlight(data, target, legs, currency = 'EUR', { pax = 0, base = null, baseFrom = '' } = {}) {
  const e = estimateTrip(data, target, legs, currency, { pax });
  if (!e?.perHour) return e;
  const type = TYPE_BY_KEY[target.typeKey] || null;
  const p = positioning(legs, base, type, e.perHour);
  return { ...e, positioning: p && baseFrom ? { ...p, baseFrom } : p };
}

// Positioning (ABDEL 2026-12-14: « ajoute le positionnement et calculer automatiquement »): the empty
// flights from the aircraft's base to the first departure and from the last arrival back to the base,
// priced at the same hourly rate as the trip. Null when the base is unknown.
export function positioning(legs, base, type, perHour) {
  if (!base || !legs?.length || !perHour) return null;
  const dep = legs[0][0], arr = legs[legs.length - 1][1];
  const same = (a, b) => icaoOf(a) && icaoOf(a) === icaoOf(b);
  const ferry = [];
  if (!same(base, dep)) ferry.push([base, dep]);
  if (!same(arr, base)) ferry.push([arr, base]);
  const hours = ferry.length ? flightHours(ferry, type) : 0;
  return {
    base: icaoOf(base), baseLabel: base.city || base.name || icaoOf(base),
    legs: ferry.map(([a, b]) => ({ from: icaoOf(a), to: icaoOf(b), km: Math.round(distanceKm(a, b)) })),
    hours, perHour, amount: Math.round(hours * perHour)
  };
}

// The trip alone, without positioning.
function estimateTrip(data, target, legs, currency = 'EUR', { pax = 0 } = {}) {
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
    const x = tripExtras(data, legs, type, pax, currency);
    return { hours, perHour, total: Math.round(perHour * hours), count: 0, basis: 'grille publique du modèle', source: 'public', allIn: false, extras: 2,
      fees: x.fees, taxes: x.taxes, catering: x.catering, paxCount: x.paxCount, paxAssumed: x.paxAssumed,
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
export const POSITIONING_LABEL = 'Positionnement (vols à vide base ↔ départ / arrivée)';
// Always shown, so the broker sees it even when it is nil or the base is unknown (ABDEL 2026-12-15).
const positioningLine = e => [{ label: POSITIONING_LABEL, amount: e?.positioning?.amount || '' }];

export function linesFromEstimate(e) {
  if (!e?.total) return estimatedLines(null);
  if (e.allIn !== false) { const [first, ...rest] = estimatedLines(e.total); return [first, ...positioningLine(e), ...rest]; }
  const [aircraft, fees, taxes, catering] = DEFAULT_QUOTE_LINES.map(([label]) => label);
  return [
    { label: aircraft, amount: e.total },
    ...positioningLine(e),
    { label: fees, amount: e.fees?.total || '' },
    { label: taxes, amount: paxTaxTotal(e) || '' },
    { label: catering, amount: e.catering?.total || '' }
  ];
}

// Per-passenger airport fees from the FBO grids plus the solidarity tax.
const paxTaxTotal = e => (e?.fees?.pax || 0) + (e?.taxes?.total || 0);

export const estimateTotal = e => (e?.total || 0) + (e?.positioning?.amount || 0) + (e?.allIn === false ? (e.fees?.total || 0) + paxTaxTotal(e) + (e.catering?.total || 0) : 0);

// Lines of a quote whose fee, tax and catering amounts are still empty (or 0) get the estimate's,
// the amounts already typed are kept.
export function fillEmptyLines(lines, e) {
  if (!e?.total || e.allIn !== false) return lines;
  const est = linesFromEstimate(e);
  const out = (lines || []).map(l => {
    if (Number(l.amount)) return l;
    const hit = est.slice(1).find(x => x.label === l.label);
    return hit && hit.amount ? { ...l, amount: hit.amount } : l;
  });
  for (const x of est.slice(1)) if (x.amount && !out.some(l => l.label === x.label)) out.push(x);
  return out;
}

// One sentence explaining an estimate, shown under the quote lines.
export function estimateNote(e, money) {
  if (!e) return '';
  return estimateTripNote(e, money) + positioningNote(e, money);
}

function positioningNote(e, money) {
  if (!e.total) return '';
  const p = e.positioning;
  if (!p) return ' Positionnement : base de l’appareil inconnue (aucun opérateur de l’annuaire avec ce type), indiquez-la dans « Base de l’appareil » pour le calculer.';
  if (!p.legs.length) return ` Positionnement : aucun, l’appareil part de sa base (${p.base}) et y revient.`;
  return ` Positionnement depuis ${p.baseLabel} (${p.base})${p.baseFrom ? `, ${p.baseFrom}` : ''} : ${p.legs.map(l => `${l.from}→${l.to} ${l.km.toLocaleString('fr-FR')} km`).join(', ')}, environ ${p.hours.toLocaleString('fr-FR')} h × ${money(p.perHour)}/h = ${money(p.amount)}.`;
}

function estimateTripNote(e, money) {
  const h = e.hours.toLocaleString('fr-FR');
  if (!e.total) return `Environ ${h} h de vol. Aucun prix enregistré ni tarif public pour ce type d'appareil : saisissez la cotation reçue (ou un tarif horaire dans Flotte).`;
  if (e.source === 'public') {
    const f = e.fees || {};
    const own = (f.detail || []).filter(d => !d.ref);
    let feeTxt = own.length ? ` Redevances d'après les grilles publiées : ${own.map(d => `${d.airport} ${money(d.amount)}`).join(', ')}.` : '';
    if (f.missing?.length) feeTxt += f.reference != null
      ? ` Pour ${f.missing.join(', ')} (pas de grille dans l'annuaire) : ${money(f.reference)} par escale, moyenne des barèmes publiés (${f.referenceFrom.join(', ')}) ; à confirmer avec le FBO.`
      : ` Redevances non publiées pour ${f.missing.join(', ')} : à demander au FBO.`;
    const pax = e.paxCount ? `${e.paxCount} passager${e.paxCount > 1 ? 's' : ''}${e.paxAssumed ? ' (capacité de l’appareil, nombre de passagers non précisé)' : ''}` : '';
    const tx = e.taxes?.detail?.length
      ? ` Taxes passagers : taxe de solidarité aviation d'affaires au départ de France (${e.taxes.detail.map(d => `${d.from}→${d.to} ${d.band}`).join(', ')}), ${pax}.`
      : e.taxes ? ` Taxes passagers : pas de taxe de solidarité (aucun départ de France)${e.fees?.pax ? ', redevances passagers des grilles publiées seulement' : ''} ; taxes locales à confirmer.` : '';
    const cat = e.catering?.total ? ` Restauration : ${money(e.catering.perPax)} par passager et par vol (forfait indicatif, modifiable dans Paramètres), ${pax}.` : '';
    return `Tarif indicatif : environ ${h} h × ${money(e.perHour)}/h (${e.sourceLabel}, hors taxes et redevances ; minimum facturable habituel de 2 à 3 h par jour).${feeTxt}${tx}${cat} À confirmer avec la cotation de l'opérateur.`;
  }
  if (e.source === 'market') return `Tarif indicatif : environ ${h} h × ${money(e.perHour)}/h, milieu de la fourchette de la catégorie (${e.sourceLabel}). À confirmer avec la cotation de l'opérateur.`;
  return `Estimation automatique : environ ${h} h de vol × ${money(e.perHour)}/h, médiane de ${e.count} prix d'opérateur pour ${e.basis}. Montants modifiables.`;
}
