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
  assert.equal(estimateFlight(base, { typeKey: 'xls' }, legs, 'EUR').total, null);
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
