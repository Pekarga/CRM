import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIRCRAFT_TYPES } from '../src/lib/aircraft-types.js';
import { TYPE_PHOTOS } from '../src/lib/aircraft-photos.js';

test('every aircraft type has a free-licensed Commons photo with its author', () => {
  for (const t of AIRCRAFT_TYPES) {
    const p = TYPE_PHOTOS[t.key];
    assert.ok(p, `photo manquante : ${t.key}`);
    assert.match(p.url, /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/.+\/960px-.+\.jpg$/);
    assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.ok(p.author, `auteur manquant : ${t.key}`);
    assert.ok(p.licenseUrl, `licence inconnue : ${t.key} (${p.license})`);
  }
  for (const k of Object.keys(TYPE_PHOTOS)) assert.ok(AIRCRAFT_TYPES.some(t => t.key === k), `type inconnu : ${k}`);
});
