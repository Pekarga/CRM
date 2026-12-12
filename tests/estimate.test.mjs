import test from 'node:test';
import assert from 'node:assert/strict';
import { routeLegs, flightHours, estimateFlight, priceObservations, estimatedLines } from '../src/lib/estimate.js';
import { TYPE_BY_KEY } from '../src/lib/aircraft-types.js';
import { findAirport } from '../src/lib/search.js';

const rates = { USD: 1.1 };
const legs = [[findAirport('LFPB'), findAirport('LSGG')]];

test('trajet lu depuis le titre (aller-retour, multi, pax)', () => {
  assert.equal(routeLegs('Paris (LFPB) – Genève (LSGG), 4 pax').length, 1);
  assert.equal(routeLegs('Paris – Genève – Paris').length, 2);
  assert.equal(routeLegs('Paris – Genève A/R').length, 2);
  assert.equal(routeLegs('Dakar (GOBD) – Abidjan (DIAP) / Lomé (DXXX) – Accra (DGAA)').length, 2);
  assert.equal(routeLegs('Achat jet midsize').length, 0);
});

test('heures de vol : distance / vitesse + roulage', () => {
  const h = flightHours(legs, TYPE_BY_KEY.xls);
  assert.ok(h >= 0.6 && h <= 1.2, String(h));
});

test('estimation : même appareil, puis même type, puis catégorie ; rien inventé', () => {
  const base = { settings: { rates }, opAircraft: [], deals: [], quotes: [] };
  assert.equal(estimateFlight(base, { typeKey: 'xls' }, legs, 'EUR').source, 'public');
  const data = {
    ...base,
    opAircraft: [{ id: 'a1', operatorId: 'o1', typeKey: 'xls', hourlyRate: 4000 }, { id: 'a2', operatorId: 'o2', typeKey: 'xls' }],
    deals: [{ id: 'd1', title: 'Paris – Genève A/R', currency: 'EUR', operatorQuotes: [{ operatorId: 'o3', aircraft: 'Phenom 300', price: 9000, currency: 'EUR' }] }]
  };
  assert.equal(priceObservations(data).length, 2);
  const same = estimateFlight(data, { opAircraftId: 'a1', operatorId: 'o1', typeKey: 'xls' }, legs, 'EUR');
  assert.equal(same.perHour, 4000);
  assert.equal(same.basis, 'cet appareil');
  assert.equal(estimateFlight(data, { opAircraftId: 'a2', operatorId: 'o2', typeKey: 'xls' }, legs, 'EUR').basis, 'ce type d’appareil');
  const cat = estimateFlight(data, { typeKey: 'cj3' }, legs, 'USD');
  assert.equal(cat.basis, 'cette catégorie');
  assert.ok(cat.total > 0);
});

test('lignes du devis réparties depuis le total', () => {
  const l = estimatedLines(10000);
  assert.equal(l.length, 4);
  assert.equal(l.reduce((s, x) => s + x.amount, 0), 10000);
  assert.equal(estimatedLines(null)[0].amount, '');
});

test('grille publique : tarif du modèle (hors redevances) puis redevances des FBO, puis catégorie', async () => {
  const { linesFromEstimate, airportFees, PUBLIC_RATES, estimateTotal, estimateNote } = await import('../src/lib/estimate.js');
  const { FBO_SEED } = await import('../src/lib/fbo-seed.js');
  const data = { settings: { rates: { USD: 1.1 } }, opAircraft: [], deals: [], quotes: [], fbos: FBO_SEED };
  const crl = [[findAirport('LFPB'), findAirport('EBCI')]];
  const e = estimateFlight(data, { typeKey: 'xls' }, crl, 'USD', { pax: 4 });
  assert.equal(e.source, 'public');
  assert.equal(e.perHour, PUBLIC_RATES.byType.xls);
  assert.equal(e.allIn, false);
  // Charleroi publishes its handling grid: XLS (≈ 9,5 t, catégorie) → 429,26 € ; 4 pax × 10,07 € à l’arrivée.
  assert.deepEqual(e.fees.detail.map(d => d.airport), ['EBCI']);
  assert.deepEqual(e.fees.missing, ['LFPB']);
  assert.ok(e.fees.pax > 0);
  const lines = linesFromEstimate(e);
  assert.equal(lines[0].amount, e.total);
  assert.equal(lines[1].amount, e.fees.total);
  assert.equal(lines.reduce((s, l) => s + (Number(l.amount) || 0), 0), estimateTotal(e));
  assert.match(estimateNote(e, v => `${v} $`), /Paramount/);
  // No published model rate → mid-point of the category range (all-inclusive, shares).
  const m = estimateFlight(data, { typeKey: 'c510' }, crl, 'EUR');
  assert.equal(m.source, 'market');
  assert.equal(linesFromEstimate(m).reduce((s, l) => s + l.amount, 0), m.total);
  // A recorded price always wins over the grids.
  const rec = estimateFlight({ ...data, opAircraft: [{ id: 'a', typeKey: 'xls', hourlyRate: 4000 }] }, { opAircraftId: 'a', typeKey: 'xls' }, crl, 'EUR');
  assert.equal(rec.source, 'recorded');
  assert.equal(airportFees(data, crl, null).detail.length, 0);
});

test('un devis resté à l’estimation publique ne devient pas un prix enregistré', async () => {
  const { linesFromEstimate, estimateTotal } = await import('../src/lib/estimate.js');
  const data = { settings: { rates }, opAircraft: [], deals: [], fbos: [], quotes: [] };
  const e = estimateFlight(data, { typeKey: 'xls' }, legs, 'EUR');
  const q = { route: 'Paris (LFPB) – Genève (LSGG)', aircraftLabel: 'Citation XLS', currency: 'EUR', lines: linesFromEstimate(e), estimate: e };
  assert.equal(priceObservations({ ...data, quotes: [q] }).length, 0);
  q.lines[0].amount = estimateTotal(e) + 500;
  assert.equal(priceObservations({ ...data, quotes: [q] }).length, 1);
});
