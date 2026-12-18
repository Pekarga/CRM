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

// Block hours of each leg (distance / cruise speed + taxi, climb and descent), not rounded.
export function legHours(legs, type) {
  const kmh = cruiseKts(type) * NM_TO_KM;
  return (legs || []).map(([a, b]) => distanceKm(a, b) / kmh + LEG_OVERHEAD_H);
}
const r1 = h => Math.round(h * 10) / 10;

// Pricing rules, on the model of the FL3XX pricing engine (ABDEL 2026-12-18: « appuie-toi sur les méthodes de
// fl3xx.com/product/sales pour les cotations automatiques du devis »; FL3XX knowledge base « Aircraft pricing »,
// « Pricing engine », « 5 different demurrage calculations »):
//   - minimum block time per passenger leg and per positioning leg: a shorter leg is billed at the minimum,
//   - minimum block time per day (demurrage), averaged over the calendar days of the trip,
//   - minimum price per booking,
//   - surcharge on peak dates (seasonal pricing),
//   - account commission applied automatically,
//   - feasibility checks before sending (range of the aircraft, seats).
// Every value is the broker's to change in Réglages → « Règles de cotation ».
export const PRICING_SOURCE = { label: 'Méthodes du moteur de prix FL3XX (minimums par étape et par jour, minimum par réservation, saisons, commission)', url: 'https://www.fl3xx.com/kb/aircraft-pricing' };
export const PRICING_DEFAULTS = {
  minPaxLegH: 1,      // FL3XX example: « 1 h pax-leg minimum »
  minPosLegH: 0,      // FL3XX example: no positioning minimum
  dailyMinH: 2,       // « minimum facturable habituel de 2 à 3 h par jour », low end
  minBooking: 0,      // EUR, 0 = none
  peakPct: 0,         // % on the aircraft line for flights in a peak period, 0 = none
  peakPeriods: '07-01/08-31, 12-20/01-03',
  commissionPct: 0,   // % of the total, written in the quote's commission when it is empty
  crewNights: true    // crew overnight costs on the published-rate estimate
};
export function pricingRules(settings) {
  const p = { ...PRICING_DEFAULTS, ...(settings?.pricing || {}) };
  for (const k of ['minPaxLegH', 'minPosLegH', 'dailyMinH', 'minBooking', 'peakPct', 'commissionPct']) p[k] = Math.max(0, Number(p[k]) || 0);
  return p;
}

// Peak periods « MM-JJ/MM-JJ » separated by commas; a period may run over the new year (12-20/01-03).
export function parsePeriods(text) {
  return String(text || '').split(/[,;\n]+/).map(x => x.trim().match(/^(\d{2})-(\d{2})\s*\/\s*(\d{2})-(\d{2})$/)).filter(Boolean)
    .map(m => [`${m[1]}-${m[2]}`, `${m[3]}-${m[4]}`]);
}
export const inPeak = (date, periods) => {
  const md = String(date || '').slice(5, 10);
  if (!/^\d{2}-\d{2}$/.test(md)) return false;
  return periods.some(([a, b]) => a <= b ? md >= a && md <= b : md >= a || md <= b);
};

// Calendar days of a trip from its leg dates (first to last, inclusive); 1 when no date is known.
export function tripDays(dates) {
  const ds = (dates || []).filter(d => /^\d{4}-\d{2}-\d{2}/.test(String(d))).map(d => Date.parse(String(d).slice(0, 10) + 'T00:00:00Z')).sort((a, b) => a - b);
  if (!ds.length) return { days: 1, nights: 0, known: false };
  const nights = Math.round((ds[ds.length - 1] - ds[0]) / 86400000);
  return { days: nights + 1, nights, known: true };
}

// Crew overnight costs per night and per aircraft (USD), Paramount Business Jets FAQ (December 2026):
// [within the US, Canada, Caribbean / Central and South America, other international]. Light and midsize jets
// have no « other international » figure: the Caribbean / Latin America one is used. Within Europe with a
// European operator, the crew overnight is included in the hourly rate (same page).
export const CREW_NIGHTS = {
  source: { label: 'Paramount Business Jets, frais de nuitée d’équipage par nuit', url: 'https://paramountbusinessjets.com/faq/what-are-crew-overnight-costs' },
  currency: 'USD',
  light: [500, 600, 750, 750], midsize: [750, 900, 1125, 1125], large: [1200, 1440, 1800, 2500], ulr: [1500, 1800, 2250, 2500]
};
const CREW_CLASS = { 'Turbopropulseur': 'light', 'Jet très léger': 'light', 'Jet léger': 'light', 'Jet léger supérieur': 'light',
  'Jet moyen': 'midsize', 'Jet moyen supérieur': 'midsize', 'Gros porteur': 'large', 'Long-courrier': 'ulr' };
const LATAM = new Set(['MX', 'GT', 'BZ', 'HN', 'SV', 'NI', 'CR', 'PA', 'CU', 'JM', 'HT', 'DO', 'PR', 'BS', 'BB', 'TT', 'AG', 'LC', 'VC', 'GD', 'KN', 'DM', 'AW', 'CW', 'SX', 'VG', 'VI', 'KY', 'TC',
  'CO', 'VE', 'EC', 'PE', 'BO', 'CL', 'AR', 'UY', 'PY', 'BR', 'GY', 'SR', 'GF', 'GP', 'MQ', 'BL', 'MF']);

export function crewNights(data, legs, type, nights, currency = 'EUR') {
  if (!(nights > 0) || !legs?.length) return null;
  const cls = CREW_CLASS[type?.category] || 'midsize';
  const countries = legs.flatMap(([a, b]) => [a.country, b.country]).filter(Boolean);
  if (countries.length && countries.every(c => TSBA_EUROPE.has(c))) return { nights, perNight: 0, total: 0, region: 'Europe', included: true };
  const away = countries.filter(c => c !== 'US');
  const col = !away.length ? 0 : away.every(c => c === 'CA') ? 1 : away.every(c => c === 'CA' || LATAM.has(c)) ? 2 : 3;
  const perNight = Math.round(convert(CREW_NIGHTS[cls][col], CREW_NIGHTS.currency, currency, data.settings?.rates));
  return { nights, perNight, total: perNight * nights, region: ['États-Unis', 'Canada', 'Caraïbes / Amérique latine', 'international'][col] };
}

// Feasibility checks before sending (FL3XX: « built-in feasibility checks flag problems before a quote is sent »).
export function feasibility(legs, type, pax = 0) {
  const out = [];
  if (!type) return out;
  if (type.rangeNm) for (const [a, b] of legs || []) {
    const nm = distanceKm(a, b) / NM_TO_KM;
    if (nm > type.rangeNm) out.push(`${icaoOf(a)}→${icaoOf(b)} ${Math.round(nm).toLocaleString('fr-FR')} NM dépasse l’autonomie du ${type.label} (${type.rangeNm.toLocaleString('fr-FR')} NM) : escale technique à prévoir`);
  }
  if (Number(pax) > 0 && Number(type.seats) > 0 && Number(pax) > Number(type.seats)) out.push(`${pax} passagers pour ${type.seats} sièges sur un ${type.label}`);
  return out;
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
  const refHits = t ? grids.map(f => ({ f, fee: bandFee(f, t), country: findAirport(fboIcao(f))?.country || '' })).filter(x => x.fee != null) : [];
  const avg = xs => xs.length ? xs.reduce((s, x) => s + x.fee, 0) / xs.length : null;
  const reference = avg(refHits);
  // FL3XX lookup order: the airport, then its country, then the world.
  const countryRef = c => { const hits = refHits.filter(x => x.country && x.country === c); return hits.length ? { fee: avg(hits), from: hits } : null; };
  const detail = [], missing = [];
  let total = 0, paxTotal = 0;
  for (const ap of visits) {
    const code = icaoOf(ap);
    const f = grids.find(g => fboIcao(g) === code);
    const fee = f && t ? bandFee(f, t) : null;
    if (fee != null) { total += fee; detail.push({ airport: code, fbo: f.name, amount: Math.round(fee) }); continue; }
    if (code && !missing.includes(code)) missing.push(code);
    const cr = countryRef(ap.country);
    if (cr) { total += cr.fee; detail.push({ airport: code, amount: Math.round(cr.fee), ref: true, country: true, from: cr.from.map(x => x.f.airportName || x.f.city || x.f.name) }); continue; }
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
// `dates` are the leg dates (YYYY-MM-DD), for the daily minimum, crew nights and peak periods.
export function estimateFlight(data, target, legs, currency = 'EUR', { pax = 0, base = null, baseFrom = '', dates = [] } = {}) {
  const e = estimateTrip(data, target, legs, currency, { pax });
  if (!e?.perHour) return e;
  const rules = pricingRules(data.settings);
  const rates = data.settings?.rates;
  const type = TYPE_BY_KEY[target.typeKey] || null;
  const p0 = positioning(legs, base, type, e.perHour, rules.minPosLegH);
  const p = p0 && baseFrom ? { ...p0, baseFrom } : p0;
  // Minimum block time per passenger leg.
  const per = legHours(legs, type);
  const shortLegs = per.filter(h => h < rules.minPaxLegH).length;
  const legBilled = per.reduce((t, h) => t + Math.max(h, rules.minPaxLegH), 0);
  // Minimum per day, averaged over the calendar days of the trip (positioning hours count).
  const { days, nights, known } = tripDays(dates);
  const flown = legBilled + (p?.hours || 0);
  const dailyShort = Math.max(0, days * rules.dailyMinH - flown);
  const billedHours = r1(Math.max(e.hours, legBilled + dailyShort));
  let total = Math.round(e.perHour * billedHours);
  // Peak periods.
  const peakDates = rules.peakPct > 0 ? dates.filter(d => inPeak(d, parsePeriods(rules.peakPeriods))) : [];
  const peak = peakDates.length ? { pct: rules.peakPct, amount: Math.round(total * rules.peakPct / 100), dates: [...new Set(peakDates)] } : null;
  if (peak) total += peak.amount;
  const crew = e.allIn === false && rules.crewNights ? crewNights(data, legs, type, nights, currency) : null;
  const out = { ...e, total, billedHours, positioning: p, crew,
    minimums: { paxLeg: rules.minPaxLegH, shortLegs, daily: rules.dailyMinH, days, datesKnown: known, dailyShort: r1(dailyShort), extraHours: r1(billedHours - e.hours) },
    peak, checks: feasibility(legs, type, pax) };
  // Minimum price per booking: the aircraft line takes up the difference.
  const floor = Math.round(convert(rules.minBooking, 'EUR', currency, rates));
  const sum = estimateTotal(out);
  if (floor > sum) { out.total += floor - sum; out.floor = { minBooking: floor, amount: floor - sum }; }
  if (rules.commissionPct > 0) out.commission = Math.round(estimateTotal(out) * rules.commissionPct / 100);
  out.rules = { pct: rules.commissionPct };
  return out;
}

// Positioning (ABDEL 2026-12-14: « ajoute le positionnement et calculer automatiquement »): the empty
// flights from the aircraft's base to the first departure and from the last arrival back to the base,
// priced at the same hourly rate as the trip. Null when the base is unknown.
export function positioning(legs, base, type, perHour, minLegH = 0) {
  if (!base || !legs?.length || !perHour) return null;
  const dep = legs[0][0], arr = legs[legs.length - 1][1];
  const same = (a, b) => icaoOf(a) && icaoOf(a) === icaoOf(b);
  const ferry = [];
  if (!same(base, dep)) ferry.push([base, dep]);
  if (!same(arr, base)) ferry.push([arr, base]);
  const hours = ferry.length ? r1(legHours(ferry, type).reduce((t, h) => t + Math.max(h, minLegH), 0)) : 0;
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
export const CREW_LABEL = 'Frais d’équipage (nuitées hors base)';
const crewLine = e => e?.crew?.total ? [{ label: CREW_LABEL, amount: e.crew.total }] : [];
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
    { label: catering, amount: e.catering?.total || '' },
    ...crewLine(e)
  ];
}

// Per-passenger airport fees from the FBO grids plus the solidarity tax.
const paxTaxTotal = e => (e?.fees?.pax || 0) + (e?.taxes?.total || 0);

export const estimateTotal = e => (e?.total || 0) + (e?.positioning?.amount || 0) + (e?.allIn === false ? (e.fees?.total || 0) + paxTaxTotal(e) + (e.catering?.total || 0) + (e.crew?.total || 0) : 0);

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
  return estimateTripNote(e, money) + rulesNote(e, money) + positioningNote(e, money) + crewNote(e, money) + checksNote(e);
}

// Billing rules applied (FL3XX method): minimums per leg and per day, peak period, minimum per booking, commission.
function rulesNote(e, money) {
  if (!e.total || !e.minimums) return '';
  const m = e.minimums, parts = [];
  if (m.extraHours > 0) {
    const why = [m.shortLegs && `${m.shortLegs} étape${m.shortLegs > 1 ? 's' : ''} sous le minimum de ${m.paxLeg.toLocaleString('fr-FR')} h`,
      m.dailyShort > 0 && `minimum de ${m.daily.toLocaleString('fr-FR')} h par jour sur ${m.days} jour${m.days > 1 ? 's' : ''}${m.datesKnown ? '' : ' (dates non précisées)'}`].filter(Boolean).join(' et ');
    parts.push(`facturé ${e.billedHours.toLocaleString('fr-FR')} h au lieu de ${e.hours.toLocaleString('fr-FR')} h (${why})`);
  }
  if (e.peak) parts.push(`haute saison +${e.peak.pct} % (${money(e.peak.amount)})`);
  if (e.floor) parts.push(`minimum par réservation ${money(e.floor.minBooking)} (+${money(e.floor.amount)} sur la ligne appareil)`);
  if (e.commission) parts.push(`commission ${e.rules?.pct} % : ${money(e.commission)}`);
  return parts.length ? ` Règles de cotation : ${parts.join(' ; ')}.` : '';
}

function crewNote(e, money) {
  const c = e.crew;
  if (!c) return '';
  if (c.included) return ` Équipage : ${c.nights} nuit${c.nights > 1 ? 's' : ''} hors base, incluses dans le tarif horaire des opérateurs européens en Europe.`;
  return ` Équipage : ${c.nights} nuit${c.nights > 1 ? 's' : ''} hors base × ${money(c.perNight)} (${c.region}, ${CREW_NIGHTS.source.label}).`;
}

function checksNote(e) {
  return e.checks?.length ? ` À vérifier : ${e.checks.join(' ; ')}.` : '';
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
    const byCountry = (f.detail || []).filter(d => d.country);
    if (byCountry.length) feeTxt += ` ${byCountry.map(d => `${d.airport} ${money(d.amount)}`).join(', ')} : moyenne des grilles du même pays (${[...new Set(byCountry.flatMap(d => d.from))].join(', ')}) ; à confirmer avec le FBO.`;
    const world = (f.missing || []).filter(c => !byCountry.some(d => d.airport === c));
    if (world.length) feeTxt += f.reference != null
      ? ` Pour ${world.join(', ')} (pas de grille dans l'annuaire ni dans le pays) : ${money(f.reference)} par escale, moyenne des barèmes publiés (${f.referenceFrom.join(', ')}) ; à confirmer avec le FBO.`
      : ` Redevances non publiées pour ${world.join(', ')} : à demander au FBO.`;
    const pax = e.paxCount ? `${e.paxCount} passager${e.paxCount > 1 ? 's' : ''}${e.paxAssumed ? ' (capacité de l’appareil, nombre de passagers non précisé)' : ''}` : '';
    const tx = e.taxes?.detail?.length
      ? ` Taxes passagers : taxe de solidarité aviation d'affaires au départ de France (${e.taxes.detail.map(d => `${d.from}→${d.to} ${d.band}`).join(', ')}), ${pax}.`
      : e.taxes ? ` Taxes passagers : pas de taxe de solidarité (aucun départ de France)${e.fees?.pax ? ', redevances passagers des grilles publiées seulement' : ''} ; taxes locales à confirmer.` : '';
    const cat = e.catering?.total ? ` Restauration : ${money(e.catering.perPax)} par passager et par vol (forfait indicatif, modifiable dans Paramètres), ${pax}.` : '';
    return `Tarif indicatif : environ ${h} h × ${money(e.perHour)}/h (${e.sourceLabel}, hors taxes et redevances).${feeTxt}${tx}${cat} À confirmer avec la cotation de l'opérateur.`;
  }
  if (e.source === 'market') return `Tarif indicatif : environ ${h} h × ${money(e.perHour)}/h, milieu de la fourchette de la catégorie (${e.sourceLabel}). À confirmer avec la cotation de l'opérateur.`;
  return `Estimation automatique : environ ${h} h de vol × ${money(e.perHour)}/h, médiane de ${e.count} prix d'opérateur pour ${e.basis}. Montants modifiables.`;
}
