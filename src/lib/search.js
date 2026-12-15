// Finds the operator aircraft that fit a trip: passengers, non-stop range, cabin needs, and how far
// the operator's base is from the departure airport. No UI code here, so it can be tested on its own.
import { AIRPORTS } from './airports-data.js';
import { TYPE_BY_KEY, rangeKm, AMENITIES } from './aircraft-types.js';

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// French city names that OurAirports spells in English.
const FR_CITY = {
  'geneve': 'geneva', 'londres': 'london', 'bruxelles': 'brussels', 'lisbonne': 'lisbon', 'vienne': 'vienna',
  'barcelone': 'barcelona', 'seville': 'sevilla', 'athenes': 'athens', 'le cap': 'cape town', 'alger': 'algiers',
  'dubai': 'dubai', 'pekin': 'beijing', 'varsovie': 'warsaw', 'copenhague': 'copenhagen', 'venise': 'venice',
  'florence': 'florence', 'naples': 'naples', 'edimbourg': 'edinburgh', 'moscou': 'moscow', 'le caire': 'cairo',
  'tripoli': 'tripoli', 'tanger': 'tangier', 'fes': 'fez', 'bale': 'basel', 'munich': 'munich', 'cologne': 'cologne',
  'francfort': 'frankfurt', 'rome': 'rome', 'milan': 'milan', 'turin': 'turin', 'nouvelle-orleans': 'new orleans',
  'la mecque': 'jeddah', 'djeddah': 'jeddah', 'riyad': 'riyadh', 'doha': 'doha', 'koweit': 'kuwait', 'mascate': 'muscat',
  'new york': 'new york', 'sao paulo': 'sao paulo', 'mexico': 'mexico city', 'singapour': 'singapore'
};

const rows = AIRPORTS.map(([code, iata, name, city, country, lat, lon, large]) =>
  ({ code, iata, name, city, country, lat, lon, large: !!large, key: fold(`${city} ${name}`) }));
const byCode = new Map();
for (const a of rows) { byCode.set(a.code.toUpperCase(), a); if (a.iata && !byCode.has(a.iata.toUpperCase())) byCode.set(a.iata.toUpperCase(), a); }

// Airport from an ICAO or IATA code, or from a city or airport name (largest airport first).
export function findAirport(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const code = raw.toUpperCase().match(/^[A-Z0-9]{3,4}$/) ? byCode.get(raw.toUpperCase()) : null;
  if (code) return code;
  const inParens = raw.match(/\b([A-Z]{4})\b/);
  if (inParens && byCode.has(inParens[1])) return byCode.get(inParens[1]);
  let q = fold(raw.split(/[,(;]/)[0]);
  q = FR_CITY[q] || q;
  if (q.length < 3) return null;
  const hits = rows.filter(a => fold(a.city) === q || fold(a.city).split('/').includes(q));
  const pool = hits.length ? hits : rows.filter(a => a.key.includes(q));
  return pool.sort((a, b) => b.large - a.large)[0] || null;
}

export function suggestAirports(text, n = 8) {
  const q = fold(text);
  if (q.length < 2) return [];
  const qq = FR_CITY[q] || q;
  return rows.filter(a => a.code.toLowerCase().startsWith(q) || (a.iata || '').toLowerCase() === q || a.key.includes(qq))
    .sort((a, b) => b.large - a.large).slice(0, n);
}

// Closest airport to a position (large airports only with `large`), with its distance in km.
export function nearestAirport(lat, lon, { large = false } = {}) {
  let best = null, bestD = Infinity;
  const p = { lat, lon };
  for (const a of rows) {
    if (large && !a.large) continue;
    if (Math.abs(a.lat - lat) > 6) continue;
    const d = distanceKm(p, a);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best ? { airport: best, km: bestD } : null;
}
export const AIRPORT_ROWS = rows;

// City names shown in French (OurAirports spells them in English).
const CITY_FR = {
  ...Object.fromEntries(Object.entries(FR_CITY).filter(([fr, en]) => fr !== en).map(([fr, en]) => [en, fr])),
  geneva: 'Genève', london: 'Londres', brussels: 'Bruxelles', lisbon: 'Lisbonne', vienna: 'Vienne', barcelona: 'Barcelone',
  sevilla: 'Séville', seville: 'Séville', athens: 'Athènes', 'cape town': 'Le Cap', algiers: 'Alger', dubai: 'Dubaï', beijing: 'Pékin',
  warsaw: 'Varsovie', copenhagen: 'Copenhague', venice: 'Venise', edinburgh: 'Édimbourg', moscow: 'Moscou', cairo: 'Le Caire',
  tangier: 'Tanger', fez: 'Fès', basel: 'Bâle', cologne: 'Cologne', frankfurt: 'Francfort', 'frankfurt am main': 'Francfort',
  milan: 'Milan', turin: 'Turin', 'new orleans': 'La Nouvelle-Orléans', jeddah: 'Djeddah', riyadh: 'Riyad', kuwait: 'Koweït',
  'kuwait city': 'Koweït', muscat: 'Mascate', 'mexico city': 'Mexico', singapore: 'Singapour', marrakech: 'Marrakech', marrakesh: 'Marrakech',
  munich: 'Munich', zurich: 'Zurich', rome: 'Rome', naples: 'Naples', florence: 'Florence', prague: 'Prague', budapest: 'Budapest',
  bucharest: 'Bucarest', stockholm: 'Stockholm', berlin: 'Berlin', hamburg: 'Hambourg', nuremberg: 'Nuremberg', antwerp: 'Anvers',
  'the hague': 'La Haye', dublin: 'Dublin', malta: 'Malte', luqa: 'Malte', nicosia: 'Nicosie', larnaca: 'Larnaca', istanbul: 'Istanbul',
  tunis: 'Tunis', nouakchott: 'Nouakchott', 'abu dhabi': 'Abou Dabi', bahrain: 'Bahreïn', manama: 'Manama', tehran: 'Téhéran',
  'new delhi': 'New Delhi', bombay: 'Bombay', mumbai: 'Bombay', 'hong kong': 'Hong Kong', tokyo: 'Tokyo', seoul: 'Séoul',
  'new york': 'New York', 'los angeles': 'Los Angeles', miami: 'Miami', montreal: 'Montréal', quebec: 'Québec', 'sao paulo': 'São Paulo',
  'rio de janeiro': 'Rio de Janeiro', 'buenos aires': 'Buenos Aires', lagos: 'Lagos', nairobi: 'Nairobi', 'addis ababa': 'Addis-Abeba',
  johannesburg: 'Johannesbourg', kinshasa: 'Kinshasa', brazzaville: 'Brazzaville', libreville: 'Libreville', douala: 'Douala',
  yaounde: 'Yaoundé', lome: 'Lomé', cotonou: 'Cotonou', niamey: 'Niamey', bamako: 'Bamako', conakry: 'Conakry', freetown: 'Freetown',
  accra: 'Accra', 'n\'djamena': 'N\'Djaména', bangui: 'Bangui', malabo: 'Malabo', luanda: 'Luanda', 'port louis': 'Port-Louis',
  tripoli: 'Tripoli', benghazi: 'Benghazi', khartoum: 'Khartoum', djibouti: 'Djibouti', antananarivo: 'Antananarivo', 'saint petersburg': 'Saint-Pétersbourg'
};
export function cityFr(city) {
  if (!city) return '';
  return String(city).split(' / ').map(part => CITY_FR[fold(part)] || part).join(' / ');
}

export const airportLabel = a => a ? `${cityFr(a.city) || a.name} · ${a.code}${a.iata ? ' / ' + a.iata : ''}` : '';

// Great-circle distance in km.
export function distanceKm(a, b) {
  if (!a || !b) return null;
  const R = 6371, r = x => x * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

// Base airport of an operator: first ICAO code in its airports, else its city.
export function operatorBase(op) {
  const codes = String(op?.airports || '').match(/\b[A-Z]{4}\b/g) || [];
  for (const c of codes) if (byCode.has(c)) return byCode.get(c);
  for (const part of String(op?.city || '').split(/[;,]/)) { const a = findAirport(part); if (a) return a; }
  return null;
}

// Margin kept on the published maximum range: wind, load and reserves reduce the real distance.
export const RANGE_MARGIN = 1.1;

// needs: { pax, wifi, lav, catering }. Each answer is 'oui', 'non' or 'à confirmer'.
// stops: further legs after `to` (multi-destination trip), each a destination text or
// { from, to } when the leg starts elsewhere than the previous destination. The longest leg decides
// whether an aircraft flies the whole trip without a technical stop.
export function matchAircraft(data, { from, to, stops = [], pax = 0, wifi = false, lav = false }) {
  const dep = findAirport(from), arr = findAirport(to);
  const extra = stops.map(s => typeof s === 'string' ? { to: s } : s).map(s => ({
    text: s.to, airport: findAirport(s.to),
    fromText: s.from, fromAirport: String(s.from ?? '').trim() ? findAirport(s.from) : undefined
  }));
  const legs = [{ from: dep, to: arr, dist: distanceKm(dep, arr) }];
  extra.forEach(x => {
    const from = x.fromAirport === undefined ? legs[legs.length - 1].to : x.fromAirport;
    legs.push({ from, to: x.airport, dist: distanceKm(from, x.airport) });
  });
  const missingStop = extra.find(x => String(x.text).trim() && !x.airport)?.text
    || extra.find(x => String(x.fromText ?? '').trim() && !x.fromAirport)?.fromText || null;
  const known = legs.filter(l => l.dist != null && l.from && l.to);
  const dist = dep && arr ? Math.max(...known.map(l => l.dist)) : null;
  const ops = Object.fromEntries(data.operators.map(o => [o.id, o]));
  const bases = {};
  const out = [];
  for (const a of data.opAircraft) {
    const op = ops[a.operatorId];
    const type = TYPE_BY_KEY[a.typeKey];
    if (!op || !type) continue;
    const seats = type.seats;
    if (pax && seats && seats < pax) continue;
    const range = rangeKm(type);
    const nonStop = dist == null || range == null ? null : range >= dist * RANGE_MARGIN;
    const am = AMENITIES[type.category];
    const wifiOk = a.wifi === 'Oui' ? 'oui' : a.wifi === 'Non' ? 'non' : 'à confirmer';
    if (wifi && wifiOk === 'non') continue;
    const lavOk = !am ? 'à confirmer' : type.category === 'Jet très léger' ? 'non' : 'oui';
    if (lav && lavOk === 'non') continue;
    if (!(op.id in bases)) bases[op.id] = operatorBase(op);
    const base = bases[op.id];
    const reposition = dep && base ? distanceKm(base, dep) : null;
    out.push({ aircraft: a, op, type, seats, range, nonStop, wifiOk, lavOk, base, reposition, paxUnknown: !seats });
  }
  const rank = r => (r.nonStop === true ? 0 : r.nonStop == null ? 1 : 2);
  out.sort((x, y) => rank(x) - rank(y) || (x.reposition ?? 1e9) - (y.reposition ?? 1e9) || (x.range ?? 1e9) - (y.range ?? 1e9));
  return { dep, arr, dist, legs, missingStop, results: out };
}

// Filters on the "Appareils disponibles" list. country: operator country; operatorId; range: ''
// (all), 'nonstop' or a minimum range in km; reposition: maximum km from the operator's base to
// the departure airport (unknown bases are left out once a maximum is set).
export const NO_FILTERS = { country: '', operatorId: '', range: '', reposition: '' };

export function filterResults(results, f = NO_FILTERS) {
  const minRange = Number(f.range) || 0, maxRepo = f.reposition === '' || f.reposition == null ? null : Number(f.reposition);
  return results.filter(r =>
    (!f.country || (r.op.country || '') === f.country)
    && (!f.operatorId || r.op.id === f.operatorId)
    && (f.range !== 'nonstop' || r.nonStop === true)
    && (!minRange || (r.range != null && r.range >= minRange))
    && (maxRepo == null || (r.reposition != null && r.reposition <= maxRepo)));
}

// Choices for the filter lists, from the matching aircraft, with how many each one has.
export function filterChoices(results) {
  const count = (key, label) => {
    const m = new Map();
    for (const r of results) { const k = key(r); if (!k) continue; const e = m.get(k) || { value: k, label: label(r), n: 0 }; e.n++; m.set(k, e); }
    return [...m.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr'));
  };
  return { countries: count(r => r.op.country, r => r.op.country), operators: count(r => r.op.id, r => r.op.name) };
}

// Options of a filter list that match what the broker typed (accents and case ignored,
// every word must appear). An empty query keeps them all.
const foldText = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function searchOptions(options, query) {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return options;
  return options.filter(o => { const t = foldText(o.label); return words.every(w => t.includes(w)); });
}

// A distance typed in a filter ("3500", "3 500 km") → 3500, else null.
export function typedKm(query) {
  const m = String(query ?? '').replace(/[\s  .]/g, '').match(/^(\d+)(km)?$/i);
  const n = m ? Number(m[1]) : 0;
  return n > 0 ? n : null;
}

// Closest base to `dep` of an operator flying this aircraft type (else the same category), for the
// positioning of a quote whose operator is not chosen yet (ABDEL 2026-12-15: « il n'y a toujours pas
// le positionnement »). Returns { airport, op, km, match: 'type' | 'catégorie' } or null.
export function nearestOperatorBase(data, dep, typeKey) {
  if (!dep) return null;
  const type = TYPE_BY_KEY[typeKey];
  const ops = Object.fromEntries((data.operators || []).map(o => [o.id, o]));
  const bases = {};
  const best = { type: null, 'catégorie': null };
  for (const a of data.opAircraft || []) {
    const op = ops[a.operatorId];
    if (!op) continue;
    const match = typeKey && a.typeKey === typeKey ? 'type' : type && TYPE_BY_KEY[a.typeKey]?.category === type.category ? 'catégorie' : null;
    if (!match) continue;
    if (!(op.id in bases)) bases[op.id] = operatorBase(op);
    const b = bases[op.id];
    if (!b) continue;
    const km = distanceKm(b, dep);
    if (!best[match] || km < best[match].km) best[match] = { airport: b, op, km: Math.round(km), match };
  }
  return best.type || best['catégorie'];
}
