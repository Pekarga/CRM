import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeDirectory, DIRECTORY_VERSION } from '../src/lib/directory.js';
import { OPERATOR_SEED } from '../src/lib/operators-seed.js';
import { AIRCRAFT_TYPES, TYPE_BY_KEY, matchType, rangeKm } from '../src/lib/aircraft-types.js';

let n = 0;
const id = () => `id${++n}`;
const base = () => ({ operators: [], opAircraft: [], fbos: [], settings: { company: { name: 'AeroDesk' } } });

test('le rayon d’action de chaque type est sourcé ou laissé vide', () => {
  for (const t of AIRCRAFT_TYPES) {
    if (t.rangeNm) assert.ok(t.source?.url?.startsWith('https://'), t.key);
    else assert.equal(t.source, null, t.key);
  }
  assert.equal(rangeKm(TYPE_BY_KEY.f7x), 11019);
  assert.equal(matchType('Hawker 850XP')?.key, 'h850xp');
  assert.equal(matchType('Falcon 900EX')?.key, 'f900ex');
});

test('chaque appareil de l’annuaire pointe vers un type connu, et chaque opérateur a une source', () => {
  for (const o of OPERATOR_SEED) {
    assert.ok(o.sources.length > 0, o.name);
    for (const [k] of o.aircraft || []) assert.ok(TYPE_BY_KEY[k], `${o.name}: ${k}`);
    if (o.email) assert.match(o.email, /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i, o.name);
  }
  const names = OPERATOR_SEED.map(o => o.name.toLowerCase());
  assert.equal(new Set(names).size, names.length, 'noms en double');
});

test('fusion de l’annuaire : ajoute une fois, complète sans écraser', () => {
  const d1 = mergeDirectory(base(), OPERATOR_SEED, 'now', id);
  assert.equal(d1.operators.length, OPERATOR_SEED.length);
  assert.equal(d1.settings.directoryVersion, DIRECTORY_VERSION);
  assert.equal(d1.settings.company.name, 'One Sky');
  const fleet = d1.opAircraft.length;
  assert.ok(fleet > 0);

  // The user edits a phone; a second merge keeps it and does not duplicate anything.
  const first = d1.operators.find(o => o.phone);
  first.phone = '+1 555';
  const d2 = mergeDirectory(d1, OPERATOR_SEED, 'now', id);
  assert.equal(d2.operators.length, d1.operators.length);
  assert.equal(d2.opAircraft.length, fleet);
  assert.equal(d2.operators.find(o => o.id === first.id).phone, '+1 555');
});

test('un opérateur saisi à la main n’est pas modifié', () => {
  const mine = { id: 'x', name: OPERATOR_SEED[0].name, phone: '', notes: 'à moi' };
  const d = mergeDirectory({ ...base(), operators: [mine] }, OPERATOR_SEED, 'now', id);
  const o = d.operators.find(x => x.id === 'x');
  assert.equal(o.phone, '');
  assert.equal(o.notes, 'à moi');
});

test('chaque FBO a une source et des contacts bien formés', async () => {
  const { FBO_SEED } = await import('../src/lib/fbo-seed.js');
  for (const f of FBO_SEED) {
    assert.ok(f.sources.length > 0 && f.airport, f.name);
    if (f.email) assert.match(f.email, /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i, f.name);
  }
});

test('cabine et équipements : clés connues, chiffres plausibles', async () => {
  const { CABIN, AMENITIES } = await import('../src/lib/aircraft-types.js');
  for (const [k, c] of Object.entries(CABIN)) {
    assert.ok(TYPE_BY_KEY[k], k);
    assert.ok(c.h > 4 && c.h < 7 && c.w > 4 && c.w < 9 && c.l > 9 && c.l < 60, k);
  }
  for (const t of AIRCRAFT_TYPES) if (t.category !== 'Turbopropulseur') assert.ok(AMENITIES[t.category], t.category);
});

test('le Burkina Faso a ses compagnies, dont Kangala Air Express', () => {
  const bf = OPERATOR_SEED.filter(o => o.country === 'Burkina Faso').map(o => o.name);
  for (const n of ['Kangala Air Express', 'Air Burkina', 'Liz Aviation']) assert.ok(bf.includes(n), n);
  assert.equal(matchType('Boeing BBJ')?.key, 'bbj');
  assert.equal(matchType('ATR 72-600')?.key, 'atr72');
});

test('FBO : source pour chacun, pas de doublon, grilles de redevances croissantes', async () => {
  const { FBO_SEED } = await import('../src/lib/fbo-seed.js');
  const keys = FBO_SEED.map(f => `${f.name}|${f.airport}`.toLowerCase());
  assert.equal(new Set(keys).size, keys.length, 'FBO en double');
  for (const f of FBO_SEED) {
    assert.ok(f.sources.length > 0, f.name);
    if (f.email) assert.match(f.email, /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i, f.name);
    if (f.feeGrid) {
      const b = f.feeGrid.bands;
      for (let i = 1; i < b.length; i++) assert.ok(b[i][0] > b[i - 1][0] && b[i][1] >= b[i - 1][1], `${f.name} tranche ${i}`);
      assert.ok(Number.isFinite(b[b.length - 1][0]), 'JSON ne garde pas Infinity');
    }
  }
  assert.ok(FBO_SEED.some(f => f.country === 'Émirats arabes unis'));
});

test('mise à jour de décembre 2026 : contact ajouté et note « à compléter » retirée', async () => {
  const { EUROPE_SEED } = await import('../src/lib/operators-europe.js');
  const old = EUROPE_SEED.find(o => o.name === 'Flyinggroup');
  const d0 = mergeDirectory(base(), [{ ...old, aircraft: [] }], 'now', id);
  const d1 = mergeDirectory(d0, OPERATOR_SEED, 'now', id);
  const fg = d1.operators.find(o => o.name === 'Flyinggroup');
  assert.equal(fg.phone, '+32 3 286 86 00');
  assert.equal(fg.notes, '');
  assert.ok(d1.opAircraft.some(a => a.operatorId === fg.id && a.typeKey === 'pc24'));
  assert.ok(d1.operators.some(o => o.name === 'Qatar Executive' && o.email));
});
