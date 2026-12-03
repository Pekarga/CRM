import test from 'node:test';
import assert from 'node:assert/strict';
import { findAirport, distanceKm, operatorBase, matchAircraft } from '../src/lib/search.js';

test('aéroports : code OACI, IATA, ville en français', () => {
  assert.equal(findAirport('LFPB').code, 'LFPB');
  assert.equal(findAirport('GVA').code, 'LSGG');
  assert.equal(findAirport('Genève').code, 'LSGG');
  assert.equal(findAirport('Abidjan (DIAP)').code, 'DIAP');
  assert.equal(findAirport('zzzz'), null);
});

test('distance Paris Le Bourget – Genève vers 410 km', () => {
  const d = distanceKm(findAirport('LFPB'), findAirport('LSGG'));
  assert.ok(d > 380 && d < 440, String(d));
});

test('recherche : places, rayon et toilettes filtrent les appareils', () => {
  const data = {
    operators: [{ id: 'o1', name: 'A', airports: 'Paris Le Bourget (LFPB)' }, { id: 'o2', name: 'B', city: 'Casablanca' }],
    opAircraft: [
      { id: 'a1', operatorId: 'o1', typeKey: 'c510' },
      { id: 'a2', operatorId: 'o1', typeKey: 'f7x' },
      { id: 'a3', operatorId: 'o2', typeKey: 'f7x' },
      { id: 'a4', operatorId: 'o2', typeKey: 'xls', wifi: 'Non' }
    ]
  };
  assert.equal(operatorBase(data.operators[1]).code, 'GMMN');
  const r = matchAircraft(data, { from: 'LFPB', to: 'KTEB', pax: 6 });
  assert.deepEqual(r.results.map(x => x.aircraft.id), ['a2', 'a3', 'a4']);
  assert.equal(r.results[0].nonStop, true);
  assert.equal(r.results[2].nonStop, false);
  assert.equal(matchAircraft(data, { from: 'LFPB', to: 'LSGG', pax: 2, lav: true }).results.some(x => x.aircraft.id === 'a1'), false);
  assert.equal(matchAircraft(data, { from: 'LFPB', to: 'LSGG', wifi: true }).results.some(x => x.aircraft.id === 'a4'), false);
});
