// « Jet autour de moi » : business jets in flight, from free public ADS-B networks.
// The networks share the readsb « v2 » JSON format (field names below). No UI code here,
// so the filtering and the source fallback can be tested on their own.
//
// Sources, tried in order until one answers:
//   airplanes.live  https://airplanes.live/api-guide   (1 request/second, no key)
//   adsb.fi         https://github.com/adsbfi/opendata (1 request/second, no key)
//   adsb.lol        https://api.adsb.lol/docs          (no key, dynamic limits)
// All three ask for no key today but serve « non-commercial » use without guarantee.
import { TYPE_BY_KEY } from './aircraft-types.js';

// ICAO type designator → label shown in the app, catalogue key (aircraft-types.js) when the
// catalogue has that model, and size class.
const J = (label, size, key = null) => ({ label, size, key });
export const BIZJET_TYPES = {
  EA50: J('Eclipse 500', 'Très léger'),
  SF50: J('Cirrus Vision Jet', 'Très léger'),
  C510: J('Cessna Citation Mustang', 'Très léger', 'c510'),
  E50P: J('Embraer Phenom 100', 'Très léger', 'phenom100'),
  HDJT: J('HondaJet', 'Très léger'),
  C500: J('Cessna Citation I', 'Léger'),
  C501: J('Cessna Citation I/SP', 'Léger'),
  C525: J('Cessna CitationJet / CJ1 / M2', 'Léger'),
  C25M: J('Cessna Citation M2', 'Léger'),
  C25A: J('Cessna Citation CJ2', 'Léger', 'cj2'),
  C25B: J('Cessna Citation CJ3', 'Léger', 'cj3'),
  C25C: J('Cessna Citation CJ4', 'Léger'),
  C550: J('Cessna Citation II / Bravo', 'Léger', 'citation2'),
  C551: J('Cessna Citation II/SP', 'Léger', 'citation2'),
  C560: J('Cessna Citation V / Ultra / Encore', 'Léger'),
  E55P: J('Embraer Phenom 300', 'Léger', 'phenom300'),
  PC24: J('Pilatus PC-24', 'Léger', 'pc24'),
  PRM1: J('Beechcraft Premier I', 'Léger'),
  BE40: J('Beechjet 400 / Hawker 400XP', 'Léger'),
  LJ31: J('Learjet 31', 'Léger'),
  LJ35: J('Learjet 35', 'Léger'),
  LJ40: J('Learjet 40', 'Léger'),
  LJ45: J('Learjet 45', 'Léger supérieur', 'lj45'),
  LJ55: J('Learjet 55', 'Léger supérieur'),
  LJ60: J('Learjet 60', 'Léger supérieur'),
  LJ70: J('Learjet 70', 'Léger supérieur'),
  LJ75: J('Learjet 75', 'Léger supérieur'),
  C56X: J('Cessna Citation Excel / XLS', 'Léger supérieur', 'xls'),
  C650: J('Cessna Citation III / VI / VII', 'Moyen', 'c650'),
  C680: J('Cessna Citation Sovereign', 'Moyen', 'sovereign'),
  C68A: J('Cessna Citation Latitude', 'Moyen', 'latitude'),
  C750: J('Cessna Citation X', 'Moyen supérieur'),
  C700: J('Cessna Citation Longitude', 'Moyen supérieur', 'longitude'),
  H25A: J('Hawker 125-700', 'Moyen'),
  H25B: J('Hawker 750 / 800 / 850 / 900', 'Moyen', 'h800xp'),
  H25C: J('Hawker 1000', 'Moyen', 'h1000'),
  HA4T: J('Hawker 4000', 'Moyen supérieur'),
  E545: J('Embraer Legacy 450 / Praetor 500', 'Moyen'),
  E550: J('Embraer Legacy 500 / Praetor 600', 'Moyen supérieur'),
  ASTR: J('Gulfstream G100 / Astra', 'Moyen'),
  G150: J('Gulfstream G150', 'Moyen'),
  GALX: J('Gulfstream G200', 'Moyen supérieur'),
  G280: J('Gulfstream G280', 'Moyen supérieur', 'g280'),
  CL30: J('Bombardier Challenger 300', 'Moyen supérieur', 'cl300'),
  CL35: J('Bombardier Challenger 350', 'Moyen supérieur', 'cl350'),
  CL60: J('Bombardier Challenger 600 / 604 / 605 / 650', 'Gros porteur', 'cl604'),
  E35L: J('Embraer Legacy 600 / 650', 'Gros porteur', 'legacy600'),
  FA10: J('Dassault Falcon 10', 'Léger'),
  FA20: J('Dassault Falcon 20', 'Moyen'),
  FA50: J('Dassault Falcon 50', 'Gros porteur', 'f50'),
  F2TH: J('Dassault Falcon 2000', 'Gros porteur', 'f2000lx'),
  F900: J('Dassault Falcon 900', 'Long-courrier', 'f900ex'),
  FA6X: J('Dassault Falcon 6X', 'Long-courrier', 'f6x'),
  FA7X: J('Dassault Falcon 7X', 'Long-courrier', 'f7x'),
  FA8X: J('Dassault Falcon 8X', 'Long-courrier', 'f8x'),
  GLF2: J('Gulfstream II', 'Gros porteur'),
  GLF3: J('Gulfstream III', 'Gros porteur'),
  GLF4: J('Gulfstream IV / G450', 'Long-courrier', 'g450'),
  GLF5: J('Gulfstream V / G550', 'Long-courrier', 'g550'),
  GLF6: J('Gulfstream G650', 'Long-courrier', 'g650'),
  GA5C: J('Gulfstream G500', 'Long-courrier'),
  GA6C: J('Gulfstream G600', 'Long-courrier', 'g600'),
  GA7C: J('Gulfstream G700', 'Long-courrier'),
  GA8C: J('Gulfstream G800', 'Long-courrier'),
  GL5T: J('Bombardier Global 5000 / 5500', 'Long-courrier', 'global5000'),
  GLEX: J('Bombardier Global Express / 6000', 'Long-courrier', 'global6000'),
  GL6T: J('Bombardier Global 6500', 'Long-courrier'),
  GL7T: J('Bombardier Global 7500', 'Long-courrier', 'global7500'),
  GL8T: J('Bombardier Global 8000', 'Long-courrier')
};

export const isBizJet = ac => !!BIZJET_TYPES[String(ac?.t || '').toUpperCase()];

const MAX_NM = 250; // largest radius the networks accept
const n4 = x => Number(x).toFixed(4);
const clampNm = nm => Math.max(5, Math.min(MAX_NM, Math.round(Number(nm) || 100)));

export const SOURCES = [
  { id: 'airplanes.live', label: 'airplanes.live', site: 'https://airplanes.live',
    point: (lat, lon, nm) => `https://api.airplanes.live/v2/point/${n4(lat)}/${n4(lon)}/${clampNm(nm)}`,
    reg: regs => `https://api.airplanes.live/v2/reg/${regs.map(encodeURIComponent).join(',')}` },
  { id: 'adsb.fi', label: 'adsb.fi', site: 'https://adsb.fi',
    point: (lat, lon, nm) => `https://opendata.adsb.fi/api/v2/lat/${n4(lat)}/lon/${n4(lon)}/dist/${clampNm(nm)}`,
    reg: null },
  { id: 'adsb.lol', label: 'adsb.lol', site: 'https://adsb.lol',
    point: (lat, lon, nm) => `https://api.adsb.lol/v2/point/${n4(lat)}/${n4(lon)}/${clampNm(nm)}`,
    reg: regs => `https://api.adsb.lol/v2/reg/${regs.map(encodeURIComponent).join(',')}` }
];
// Hosts the desktop app and the web server agree to fetch from (kept in step with
// electron/main.cjs and web/api.php).
export const TRAFFIC_HOSTS = ['api.airplanes.live', 'opendata.adsb.fi', 'api.adsb.lol'];

const normReg = r => String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// One aircraft of the readsb JSON → the fields the screen shows.
export function normalize(ac) {
  const t = String(ac.t || '').toUpperCase();
  const info = BIZJET_TYPES[t];
  const onGround = ac.alt_baro === 'ground';
  const alt = onGround ? 0 : Number.isFinite(+ac.alt_baro) ? Math.round(+ac.alt_baro) : Number.isFinite(+ac.alt_geom) ? Math.round(+ac.alt_geom) : null;
  return {
    hex: String(ac.hex || '').replace(/^~/, '').toLowerCase(),
    callsign: String(ac.flight || '').trim(),
    reg: String(ac.r || '').trim().toUpperCase(),
    type: t,
    typeLabel: info?.label || ac.desc || t || 'Type inconnu',
    size: info?.size || '',
    typeKey: info?.key || null,
    owner: String(ac.ownOp || '').trim(),
    lat: +ac.lat, lon: +ac.lon,
    altFt: alt,
    onGround,
    speedKts: Number.isFinite(+ac.gs) ? Math.round(+ac.gs) : null,
    track: Number.isFinite(+ac.track) ? +ac.track : Number.isFinite(+ac.true_heading) ? +ac.true_heading : null,
    vsFpm: Number.isFinite(+ac.baro_rate) ? Math.round(+ac.baro_rate) : Number.isFinite(+ac.geom_rate) ? Math.round(+ac.geom_rate) : null,
    squawk: ac.squawk || '',
    seenS: Number.isFinite(+ac.seen_pos) ? +ac.seen_pos : Number.isFinite(+ac.seen) ? +ac.seen : null
  };
}

// The networks answer { ac: [...] } (airplanes.live, adsb.lol) or { aircraft: [...] } (adsb.fi).
export function parseTraffic(json, { airborneOnly = true, bizOnly = true } = {}) {
  const list = Array.isArray(json?.ac) ? json.ac : Array.isArray(json?.aircraft) ? json.aircraft : null;
  if (!list) throw new Error('Réponse inattendue du réseau ADS-B.');
  return list
    .filter(ac => Number.isFinite(+ac.lat) && Number.isFinite(+ac.lon))
    .filter(ac => !bizOnly || isBizJet(ac))
    .map(normalize)
    .filter(j => !airborneOnly || !j.onGround)
    .filter(j => j.seenS == null || j.seenS < 120);
}

export function distanceNm(a, b) {
  const R = 3440.065, r = x => x * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Registrations the user knows: their own aircraft and directory aircraft with a registration.
// Returns Map(normalised registration → { label, operator }).
export function knownRegistrations(data) {
  const m = new Map();
  for (const a of data?.aircraft || []) if (normReg(a.registration)) m.set(normReg(a.registration), { label: a.type || a.registration, operator: 'Mes appareils', registration: a.registration });
  for (const a of data?.opAircraft || []) {
    const k = normReg(a.registration);
    if (!k || m.has(k)) continue;
    const op = (data.operators || []).find(o => o.id === a.operatorId);
    m.set(k, { label: TYPE_BY_KEY[a.typeKey]?.label || a.typeKey, operator: op?.name || '', registration: a.registration });
  }
  return m;
}
export const matchKnown = (jet, known) => known.get(normReg(jet.reg)) || null;

export class TrafficError extends Error {}

// Asks each source in turn. `getJson(url)` returns parsed JSON or throws (an error with
// status 429 means « too many requests »). Returns { jets, source, failed: [ids] }.
export async function fetchJets({ lat, lon, nm, regs }, getJson, opts = {}) {
  const failed = [];
  let limited = false;
  for (const s of SOURCES) {
    const url = regs ? (s.reg && regs.length ? s.reg(regs.slice(0, 100)) : null) : s.point(lat, lon, nm);
    if (!url) continue;
    try {
      const json = await getJson(url);
      return { jets: parseTraffic(json, regs ? { ...opts, bizOnly: false } : opts), source: s, failed };
    } catch (e) {
      if (e?.status === 429) limited = true;
      failed.push(s.id);
    }
  }
  throw new TrafficError(limited
    ? 'Les réseaux ADS-B limitent le nombre de requêtes. Nouvel essai dans une minute.'
    : 'Aucun réseau ADS-B ne répond. Vérifiez la connexion Internet.');
}

// Altitude as a flight level above 5,000 ft, in feet below.
export function altitudeLabel(j) {
  if (j.onGround) return 'Au sol';
  if (j.altFt == null) return '—';
  return j.altFt >= 5000 ? `FL${String(Math.round(j.altFt / 100)).padStart(3, '0')}` : `${j.altFt.toLocaleString('fr-FR')} ft`;
}
export function trendLabel(j) {
  if (j.onGround || j.vsFpm == null) return '';
  if (j.vsFpm > 300) return 'En montée';
  if (j.vsFpm < -300) return 'En descente';
  return 'En croisière';
}

// ---- Full trajectory of one aircraft (today's trace, readsb « trace_full » files) ----
// Same open networks; adsb.lol first: its data is published under the ODbL open licence.
export const TRACE_HOSTS = ['globe.adsb.lol', 'globe.airplanes.live', 'globe.adsb.fi'];
export const traceUrls = hex => {
  const h = String(hex || '').toLowerCase().replace(/[^0-9a-f]/g, '');
  return h.length === 6 ? TRACE_HOSTS.map(host => `https://${host}/data/traces/${h.slice(-2)}/trace_full_${h}.json`) : [];
};

const NEW_LEG = 2;
const GAP_S = 30 * 60; // half an hour without a position: another flight

// Trace JSON → the legs of the day; each point { t (ms), lat, lon, alt (ft, 0 on ground), ground }.
export function parseTrace(json) {
  if (!json || !Array.isArray(json.trace) || !Number.isFinite(+json.timestamp)) throw new Error('Trajectoire illisible.');
  const legs = [];
  let leg = null, prev = null;
  for (const p of json.trace) {
    if (!Array.isArray(p) || !Number.isFinite(+p[1]) || !Number.isFinite(+p[2])) continue;
    const t = (+json.timestamp + (+p[0] || 0)) * 1000;
    const ground = p[3] === 'ground';
    const alt = ground ? 0 : Number.isFinite(+p[3]) && p[3] !== null ? +p[3] : prev?.alt ?? null;
    const pt = { t, lat: +p[1], lon: +p[2], alt, ground };
    if (!leg || ((+p[6] || 0) & NEW_LEG) || (prev && (t - prev.t) / 1000 > GAP_S)) { leg = []; legs.push(leg); }
    leg.push(pt);
    prev = pt;
  }
  return legs.filter(l => l.length > 1);
}

// The flight in progress: the last leg, without the taxiing before take-off.
export function currentLeg(legs) {
  const leg = legs[legs.length - 1] || [];
  const firstAir = leg.findIndex(p => !p.ground);
  return firstAir > 0 ? leg.slice(firstAir - 1) : leg;
}

export async function fetchTrace(hex, getJson) {
  for (const url of traceUrls(hex)) {
    try { return { legs: parseTrace(await getJson(url)), host: new URL(url).hostname }; } catch { /* next network */ }
  }
  throw new Error('Trajectoire indisponible pour ce vol.');
}

// Colour of a trace segment by altitude, from orange near the ground to violet at FL400+.
export const ALT_STOPS = [[0, '#f28c28'], [5000, '#e0c000'], [10000, '#52b947'], [20000, '#1fb3c4'], [30000, '#2f6fde'], [40000, '#a03ad6']];
export function altColor(ft) {
  if (ft == null) return '#9a9aa2';
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  for (let i = 1; i < ALT_STOPS.length; i++) {
    const [a0, c0] = ALT_STOPS[i - 1], [a1, c1] = ALT_STOPS[i];
    if (ft <= a1) {
      const k = Math.max(0, (ft - a0) / (a1 - a0)), x = hex(c0), y = hex(c1);
      return '#' + x.map((v, j) => Math.round(v + (y[j] - v) * k).toString(16).padStart(2, '0')).join('');
    }
  }
  return ALT_STOPS[ALT_STOPS.length - 1][1];
}

// Consecutive points grouped by colour band, so the map draws a few dozen lines, not thousands.
export function colouredRuns(points, band = 1000) {
  const runs = [];
  let cur = null;
  for (const p of points) {
    const key = p.alt == null ? -1 : Math.round(p.alt / band);
    if (!cur || cur.key !== key) {
      const start = cur ? [cur.path[cur.path.length - 1]] : [];
      cur = { key, color: altColor(p.alt == null ? null : key * band), path: [...start] };
      runs.push(cur);
    }
    cur.path.push([p.lat, p.lon]);
  }
  return runs.filter(r => r.path.length > 1).map(({ color, path }) => ({ color, path }));
}

// ---- « Monde entier » : every business jet in flight, one request per ICAO type ----
// The networks allow one request per second, so a full round of the ~70 types takes a little
// over a minute; the map fills in as each type answers.
export const TYPE_SOURCES = [
  { id: 'airplanes.live', label: 'airplanes.live', url: t => `https://api.airplanes.live/v2/type/${t}` },
  { id: 'adsb.lol', label: 'adsb.lol', url: t => `https://api.adsb.lol/v2/type/${t}` }
];
// Most flown types first, so the busiest part of the fleet shows up in the first seconds.
const FIRST = ['C56X', 'E55P', 'CL35', 'C68A', 'GLF6', 'GLEX', 'C25B', 'PC24', 'F2TH', 'CL30', 'C680', 'FA7X', 'GL7T', 'GLF5', 'C25A', 'E50P', 'C25C', 'CL60', 'G280', 'GLF4', 'GA6C', 'C700', 'LJ45', 'H25B', 'GL5T', 'FA8X', 'C525', 'E545', 'E550', 'C510'];
export const WORLD_TYPES = [...FIRST, ...Object.keys(BIZJET_TYPES).filter(t => !FIRST.includes(t))];

// Fetches one type from the first network that answers: { jets, source } or throws.
export async function fetchType(type, getJson, opts = {}) {
  let limited = false;
  for (const s of TYPE_SOURCES) {
    try { return { jets: parseTraffic(await getJson(s.url(type)), opts), source: s }; }
    catch (e) { if (e?.status === 429) limited = true; }
  }
  throw new TrafficError(limited ? 'limited' : 'down');
}
