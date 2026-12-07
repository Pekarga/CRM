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

test('filtres : pays, compagnie, rayon et positionnement', async () => {
  const { filterResults, filterChoices, NO_FILTERS } = await import('../src/lib/search.js');
  const r = [
    { op: { id: 'a', name: 'Alpha', country: 'Maroc' }, range: 6000, nonStop: true, reposition: 0 },
    { op: { id: 'b', name: 'Beta', country: 'Nigeria' }, range: 3000, nonStop: false, reposition: 800 },
    { op: { id: 'c', name: 'Gamma', country: 'Nigeria' }, range: null, nonStop: null, reposition: null }
  ];
  const ids = f => filterResults(r, { ...NO_FILTERS, ...f }).map(x => x.op.id).join('');
  assert.equal(ids({}), 'abc');
  assert.equal(ids({ country: 'Nigeria' }), 'bc');
  assert.equal(ids({ operatorId: 'b' }), 'b');
  assert.equal(ids({ range: 'nonstop' }), 'a');
  assert.equal(ids({ range: '4000' }), 'a');
  assert.equal(ids({ reposition: '50' }), 'a');
  assert.equal(ids({ reposition: '1000' }), 'ab');
  const c = filterChoices(r);
  assert.deepEqual(c.countries.map(x => [x.value, x.n]), [['Maroc', 1], ['Nigeria', 2]]);
  assert.equal(c.operators.length, 3);
});

test('multi-destinations : la plus longue étape compte pour le sans escale', () => {
  const r = matchAircraft({ operators: [], opAircraft: [] }, { from: 'LFPB', to: 'LSGG', stops: ['DIAP'] });
  assert.equal(r.legs.length, 2);
  assert.equal(r.dist, Math.max(...r.legs.map(l => l.dist)));
  assert.ok(r.dist > 4000);
  assert.equal(matchAircraft({ operators: [], opAircraft: [] }, { from: 'LFPB', to: 'LSGG', stops: ['zzzz'] }).missingStop, 'zzzz');
});

test('a multi-destination leg can start elsewhere than the previous destination', () => {
  const r = matchAircraft({ operators: [], opAircraft: [] }, { from: 'GOBD', to: 'DFFD', stops: [{ from: 'DIAP', to: 'DBBB' }, 'DXXX'] });
  assert.equal(r.legs.length, 3);
  assert.equal(r.legs[1].from.code, 'DIAP');
  assert.equal(r.legs[2].from.code, r.legs[1].to.code);
});

test('les filtres se cherchent en tapant', async () => {
  const { searchOptions, typedKm } = await import('../src/lib/search.js');
  const opts = [{ value: 'a', label: 'Côte d’Ivoire (3)' }, { value: 'b', label: 'Sénégal (2)' }, { value: 'c', label: 'Maroc (5)' }];
  assert.deepEqual(searchOptions(opts, 'senegal').map(o => o.value), ['b']);
  assert.deepEqual(searchOptions(opts, 'cote iv').map(o => o.value), ['a']);
  assert.equal(searchOptions(opts, '').length, 3);
  assert.equal(typedKm('3 500 km'), 3500);
  assert.equal(typedKm('Maroc'), null);
});
