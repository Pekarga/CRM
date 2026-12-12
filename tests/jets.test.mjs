// « Jet autour de moi » : business-jet filter, readsb parsing, source fallback, allowed hosts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseTraffic, fetchJets, isBizJet, BIZJET_TYPES, SOURCES, TRAFFIC_HOSTS, knownRegistrations, matchKnown, altitudeLabel, trendLabel, distanceNm } from '../src/lib/jets.js';
import { TYPE_BY_KEY } from '../src/lib/aircraft-types.js';
import { nearestAirport } from '../src/lib/search.js';

const SAMPLE = { ac: [
  { hex: '3c6dd8', flight: 'NJE45K  ', r: 'CS-PHA', t: 'E55P', alt_baro: 41000, gs: 412.3, track: 187.2, baro_rate: 0, lat: 48.9, lon: 2.4, seen: 1.2 },
  { hex: '4ca7b3', flight: 'RYR12AB ', r: 'EI-DCL', t: 'B738', alt_baro: 36000, gs: 450, track: 90, lat: 48.8, lon: 2.5 },
  { hex: '~abc123', r: 'F-HAAA', t: 'FA7X', alt_baro: 'ground', gs: 0, lat: 48.97, lon: 2.44 },
  { hex: '39ab12', flight: 'VJT123', r: '9H-VJA', t: 'CL35', alt_baro: 3500, baro_rate: -1200, gs: 180, track: 270, lat: 49, lon: 2 },
  { hex: '39ab13', t: 'GLF6', alt_baro: 45000 },                     // no position: dropped
  { hex: '39ab14', t: 'GL7T', alt_baro: 43000, lat: 50, lon: 3, seen_pos: 600 } // stale: dropped
] };

test('ne garde que les jets d’affaires en vol, avec une position récente', () => {
  const jets = parseTraffic(SAMPLE);
  assert.deepEqual(jets.map(j => j.reg), ['CS-PHA', '9H-VJA']);
  const p = jets[0];
  assert.equal(p.callsign, 'NJE45K'); assert.equal(p.typeLabel, 'Embraer Phenom 300'); assert.equal(p.typeKey, 'phenom300');
  assert.equal(p.altFt, 41000); assert.equal(p.speedKts, 412); assert.equal(altitudeLabel(p), 'FL410'); assert.equal(trendLabel(p), 'En croisière');
  assert.match(altitudeLabel(jets[1]), /^3.500 ft$/);
  assert.equal(trendLabel(jets[1]), 'En descente');
  const withGround = parseTraffic(SAMPLE, { airborneOnly: false });
  assert.equal(withGround.length, 3);
  const g = withGround.find(j => j.reg === 'F-HAAA');
  assert.equal(g.onGround, true); assert.equal(g.hex, 'abc123'); assert.equal(altitudeLabel(g), 'Au sol');
  assert.equal(isBizJet({ t: 'b738' }), false); assert.equal(isBizJet({ t: 'glf6' }), true);
});

test('lit aussi le format adsb.fi ({ aircraft: [...] }) et refuse une réponse inconnue', () => {
  assert.equal(parseTraffic({ aircraft: SAMPLE.ac }).length, 2);
  assert.throws(() => parseTraffic({ error: 'x' }), /inattendue/);
});

test('les clés du catalogue existent', () => {
  for (const [code, j] of Object.entries(BIZJET_TYPES)) {
    assert.match(code, /^[A-Z0-9]{2,4}$/);
    if (j.key) assert.ok(TYPE_BY_KEY[j.key], `${code} → ${j.key}`);
  }
});

test('passe à la source suivante en cas d’échec, rayon borné à 250 NM', async () => {
  const urls = [];
  const r = await fetchJets({ lat: 48.97, lon: 2.44, nm: 900 }, async url => { urls.push(url); if (urls.length === 1) throw Object.assign(new Error('x'), { status: 503 }); return SAMPLE; });
  assert.equal(urls[0], 'https://api.airplanes.live/v2/point/48.9700/2.4400/250');
  assert.equal(urls[1], 'https://opendata.adsb.fi/api/v2/lat/48.9700/lon/2.4400/dist/250');
  assert.equal(r.source.id, 'adsb.fi'); assert.deepEqual(r.failed, ['airplanes.live']); assert.equal(r.jets.length, 2);
  await assert.rejects(fetchJets({ lat: 0, lon: 0, nm: 50 }, async () => { throw Object.assign(new Error('x'), { status: 429 }); }), /limitent/);
  await assert.rejects(fetchJets({ lat: 0, lon: 0, nm: 50 }, async () => { throw new Error('offline'); }), /Internet/);
});

test('suivi par immatriculation : toutes les catégories, sources qui le permettent', async () => {
  const urls = [];
  const r = await fetchJets({ regs: ['CS-PHA', 'EI-DCL'] }, async url => { urls.push(url); return SAMPLE; });
  assert.equal(urls[0], 'https://api.airplanes.live/v2/reg/CS-PHA,EI-DCL');
  assert.ok(r.jets.some(j => j.reg === 'EI-DCL'), 'le filtre jet d’affaires ne s’applique pas à ses propres appareils');
});

test('reconnaît les appareils de l’annuaire par leur immatriculation', () => {
  const data = { aircraft: [{ registration: 'f-haaa', type: 'Falcon 7X' }], operators: [{ id: 'o1', name: 'NetJets Europe' }],
    opAircraft: [{ operatorId: 'o1', typeKey: 'phenom300', registration: 'CS PHA' }, { operatorId: 'o1', typeKey: 'cl350', registration: '' }] };
  const k = knownRegistrations(data);
  assert.equal(k.size, 2);
  assert.equal(matchKnown({ reg: 'CS-PHA' }, k).operator, 'NetJets Europe');
  assert.equal(matchKnown({ reg: 'F-HAAA' }, k).operator, 'Mes appareils');
  assert.equal(matchKnown({ reg: '9H-VJA' }, k), null);
});

test('seuls les hôtes ADS-B prévus sont joignables (app, serveur web et liste partagée)', () => {
  for (const s of SOURCES) assert.ok(TRAFFIC_HOSTS.includes(new URL(s.point(1, 2, 50)).hostname), s.id);
  const main = readFileSync(new URL('../electron/main.cjs', import.meta.url), 'utf8');
  const php = readFileSync(new URL('../web/api.php', import.meta.url), 'utf8');
  for (const h of TRAFFIC_HOSTS) { assert.ok(main.includes(`'${h}'`), `main.cjs ${h}`); assert.ok(php.includes(`'${h}'`), `api.php ${h}`); }
});

test('distance et aéroport le plus proche', () => {
  assert.ok(Math.abs(distanceNm({ lat: 48.97, lon: 2.44 }, { lat: 46.24, lon: 6.11 }) - 220) < 10); // LFPB → LSGG
  const n = nearestAirport(48.969, 2.441);
  assert.equal(n.airport.code, 'LFPB'); assert.ok(n.km < 3);
});

test('trajectoire : jambes du jour, vol en cours, couleurs par altitude', async () => {
  const { parseTrace, currentLeg, traceUrls, fetchTrace, altColor, colouredRuns, TRACE_HOSTS } = await import('../src/lib/jets.js');
  assert.equal(traceUrls('3C6DD8')[0], 'https://globe.adsb.lol/data/traces/d8/trace_full_3c6dd8.json');
  assert.deepEqual(traceUrls('nope'), []);
  const json = { icao: '3c6dd8', timestamp: 1765500000, trace: [
    [0, 46.23, 6.10, 'ground', 5, 0, 0], [60, 46.24, 6.11, 1500, 150, 300, 0], [600, 47.5, 4.5, 35000, 420, 300, 0],
    [7200, 48.97, 2.44, 'ground', 10, 0, 0],                       // landed at LFPB
    [9000, 48.97, 2.44, 'ground', 0, 0, 2], [9100, 48.98, 2.45, 'ground', 12, 0, 0], [9200, 49.0, 2.5, 2500, 170, 30, 0], [9800, 50.2, 3.5, 24000, 400, 30, 0]
  ] };
  const legs = parseTrace(json);
  assert.equal(legs.length, 2);
  const cur = currentLeg(legs);
  assert.equal(cur[0].ground, true); assert.equal(cur[1].alt, 2500); assert.equal(cur.length, 3, 'le roulage avant décollage est retiré');
  assert.equal(cur[0].t, (1765500000 + 9100) * 1000);
  const runs = colouredRuns(cur);
  assert.ok(runs.length >= 2); assert.deepEqual(runs[0].path[runs[0].path.length - 1], runs[1].path[0], 'les segments se touchent');
  assert.equal(altColor(0), '#f28c28'); assert.equal(altColor(45000), '#a03ad6'); assert.match(altColor(15000), /^#[0-9a-f]{6}$/);
  const tried = [];
  const r = await fetchTrace('3c6dd8', async u => { tried.push(new URL(u).hostname); if (tried.length === 1) throw new Error('x'); return json; });
  assert.deepEqual(tried, TRACE_HOSTS.slice(0, 2)); assert.equal(r.host, TRACE_HOSTS[1]);
  await assert.rejects(fetchTrace('3c6dd8', async () => { throw new Error('x'); }), /indisponible/);
  assert.throws(() => parseTrace({ trace: 'x' }), /illisible/);
});

test('les hôtes des trajectoires sont autorisés dans l’app et le serveur', async () => {
  const { TRACE_HOSTS } = await import('../src/lib/jets.js');
  const main = readFileSync(new URL('../electron/main.cjs', import.meta.url), 'utf8');
  const php = readFileSync(new URL('../web/api.php', import.meta.url), 'utf8');
  for (const h of TRACE_HOSTS) { assert.ok(main.includes(`'${h}'`), `main.cjs ${h}`); assert.ok(php.includes(`'${h}'`), `api.php ${h}`); }
});

test('monde entier : un appel par type, du plus courant au plus rare, avec repli', async () => {
  const { WORLD_TYPES, fetchType, BIZJET_TYPES } = await import('../src/lib/jets.js');
  assert.equal(new Set(WORLD_TYPES).size, WORLD_TYPES.length);
  assert.deepEqual([...WORLD_TYPES].sort(), Object.keys(BIZJET_TYPES).sort());
  const urls = [];
  const r = await fetchType('E55P', async u => { urls.push(u); if (urls.length === 1) throw Object.assign(new Error(), { status: 429 }); return SAMPLE; });
  assert.deepEqual(urls, ['https://api.airplanes.live/v2/type/E55P', 'https://api.adsb.lol/v2/type/E55P']);
  assert.equal(r.source.id, 'adsb.lol'); assert.equal(r.jets.length, 2);
  await assert.rejects(fetchType('E55P', async () => { throw Object.assign(new Error(), { status: 429 }); }), /limited/);
});

test('noms de villes en français', async () => {
  const { cityFr, airportLabel, findAirport } = await import('../src/lib/search.js');
  assert.equal(cityFr('Geneva'), 'Genève'); assert.equal(cityFr('Jeddah'), 'Djeddah'); assert.equal(cityFr('Ouagadougou'), 'Ouagadougou');
  assert.equal(airportLabel(findAirport('OMDB')).split(' · ')[0], 'Dubaï');
});
