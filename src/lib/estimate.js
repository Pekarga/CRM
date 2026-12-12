// Automatic price estimate of a flight (ABDEL, 0.24.0: « faire l'estimation automatique en fonction
// des prix pratiqués par les opérateurs »).
//
// Nothing here is a market price typed into the code. The estimate comes only from what the broker
// already recorded in the app:
//   1. the hourly rate of an operator aircraft (Flotte → appareil → « Tarif horaire »),
//   2. operator price quotes received on deals (Cotations opérateurs),
//   3. the flight price of earlier quotes (quote lines, i.e. what the operator is paid).
// Each recorded price is turned into a price per flight hour, then the closest match wins:
// same aircraft, then same operator and type, then same type, then same category.
// The flight time of a trip is estimated from the great-circle distance and the cruise speed.

import { findAirport, distanceKm } from './search.js';
import { TYPE_BY_KEY, matchType, NM_TO_KM } from './aircraft-types.js';
import { convert, DEFAULT_QUOTE_LINES } from './domain.js';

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

// Estimate for a target { opAircraftId, operatorId, typeKey } over the given legs, in `currency`.
// Returns null when the trip is unknown; { hours, basis } without total when no price is recorded.
export function estimateFlight(data, target, legs, currency = 'EUR') {
  const type = TYPE_BY_KEY[target.typeKey] || null;
  const hours = flightHours(legs, type);
  if (!hours) return null;
  const t = { ...target, category: type?.category };
  const obs = priceObservations(data);
  for (const [label, fits] of TIERS) {
    const hits = obs.filter(o => fits(o, t));
    if (!hits.length) continue;
    const perHourEur = median(hits.map(o => o.perHour));
    const perHour = convert(perHourEur, 'EUR', currency, data.settings?.rates);
    return { hours, perHour: Math.round(perHour), total: Math.round(perHour * hours), count: hits.length, basis: label };
  }
  return { hours, perHour: null, total: null, count: 0, basis: null };
}

// Quote lines from an estimated total, split with the usual shares (aircraft and crew, fees, taxes, catering).
export function estimatedLines(total) {
  return DEFAULT_QUOTE_LINES.map(([label, share]) => ({ label, amount: total ? Math.round(total * share) : '' }));
}

// One sentence explaining an estimate, shown under the quote lines.
export function estimateNote(e, money) {
  if (!e) return '';
  const h = e.hours.toLocaleString('fr-FR');
  if (!e.total) return `Environ ${h} h de vol. Pas encore de prix d'opérateur enregistré pour ce type ou cette catégorie : saisissez la cotation reçue (ou un tarif horaire dans Flotte) et les prochains devis seront estimés automatiquement.`;
  return `Estimation automatique : environ ${h} h de vol × ${money(e.perHour)}/h, médiane de ${e.count} prix d'opérateur pour ${e.basis}. Montants modifiables.`;
}
