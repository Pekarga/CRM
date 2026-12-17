import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeDirectory } from '../src/lib/directory.js';
import { updateDirectory, parseDirectory, combineDirectories, exportDirectory, bundledDirectory, describeReport, DIRECTORY_FORMAT } from '../src/lib/directory-update.js';

let n = 0;
const id = () => `u${++n}`;
const base = () => ({ operators: [], opAircraft: [], fbos: [], settings: { company: { name: 'One Sky' } } });
const dir = (operators, fbos = []) => ({ operators, fbos, source: 'online', generatedAt: '2026-12-17' });
const op = o => ({ name: 'Test Air', country: 'France', phone: '', email: '', notes: '', categories: [], sources: [{ label: 's', url: 'https://a.fr' }], aircraft: [], ...o });

test('opérateurs : ajoute les nouveaux avec leur flotte, une seule fois', () => {
  const d = dir([op({ aircraft: [['f7x', '', 2], ['pc24', 'F-HAAA', 1]] })]);
  const r1 = updateDirectory(base(), 'operators', d, 'now', id);
  assert.deepEqual(r1.report, { added: 1, updated: 0, fleet: 2 });
  assert.equal(r1.data.opAircraft.length, 2);
  assert.equal(r1.data.settings.directoryUpdates.operators.source, 'online');
  const r2 = updateDirectory(r1.data, 'operators', d, 'now2', id);
  assert.deepEqual(r2.report, { added: 0, updated: 0, fleet: 0 });
  assert.equal(r2.data.operators.length, 1);
});

test('opérateurs : met à jour une fiche jamais modifiée, garde ce que l’utilisateur a saisi', () => {
  const d1 = updateDirectory(base(), 'operators', dir([op({ phone: '+33 1', email: 'a@a.fr' })]), 'now', id).data;
  // Fiche jamais modifiée : le nouveau téléphone remplace l’ancien.
  const d2 = updateDirectory(d1, 'operators', dir([op({ phone: '+33 2', email: 'a@a.fr' })]), 'now', id);
  assert.equal(d2.report.updated, 1);
  assert.equal(d2.data.operators[0].phone, '+33 2');
  // L’utilisateur change l’e-mail : il est gardé, le téléphone (inchangé par lui) suit l’annuaire.
  const edited = { ...d2.data, operators: [{ ...d2.data.operators[0], email: 'moi@a.fr', updatedAt: 'x' }] };
  const d3 = updateDirectory(edited, 'operators', dir([op({ phone: '+33 3', email: 'b@a.fr', website: 'https://t.fr' })]), 'now', id).data.operators[0];
  assert.equal(d3.email, 'moi@a.fr');
  assert.equal(d3.phone, '+33 3');
  assert.equal(d3.website, 'https://t.fr');
});

test('opérateurs : une fiche créée à la main n’est pas touchée', () => {
  const mine = { ...base(), operators: [{ id: 'x', name: 'Test Air', phone: '', notes: 'à moi' }] };
  const r = updateDirectory(mine, 'operators', dir([op({ phone: '+33 1' })]), 'now', id);
  assert.equal(r.data.operators[0].phone, '');
  assert.equal(r.report.updated, 0);
});

test('opérateurs : une valeur vide n’efface rien, sauf la note « à compléter »', () => {
  const d1 = updateDirectory(base(), 'operators', dir([op({ phone: '+33 1', notes: 'E-mail à compléter.' })]), 'now', id).data;
  const o = updateDirectory(d1, 'operators', dir([op({ phone: '', notes: '' })]), 'now', id).data.operators[0];
  assert.equal(o.phone, '+33 1');
  assert.equal(o.notes, '');
});

test('flottes : ajoute les types manquants sans doublon', () => {
  const d1 = updateDirectory(base(), 'operators', dir([op({ aircraft: [['f7x', '', 2]] })]), 'now', id).data;
  const d = dir([op({ aircraft: [['f7x', '', 3], ['pc24', '', 1], ['nope', '', 1], ['cl350', 'F-HBBB', 1]] })]);
  const r = updateDirectory(d1, 'fleets', d, 'now', id);
  assert.deepEqual(r.report, { added: 0, updated: 1, fleet: 2 });
  assert.deepEqual(r.data.opAircraft.map(a => a.typeKey).sort(), ['cl350', 'f7x', 'pc24']);
  assert.equal(updateDirectory(r.data, 'fleets', d, 'now', id).report.fleet, 0);
  assert.equal(describeReport('fleets', r.report), '2 appareils ajoutés à 1 flotte');
});

test('FBO : ajoute et complète, clé nom + aéroport', () => {
  const f = { name: 'Jetex X', airport: 'GMMX', phone: '', sources: [{ label: 's', url: 'https://j.com' }] };
  const r1 = updateDirectory(base(), 'fbos', dir([], [f]), 'now', id);
  assert.equal(r1.report.added, 1);
  const r2 = updateDirectory(r1.data, 'fbos', dir([], [{ ...f, phone: '+212 5', feeGrid: { currency: 'EUR', bands: [[5, 55]] } }, { ...f, airport: 'DIAP' }]), 'now', id);
  assert.deepEqual(r2.report, { added: 1, updated: 1, fleet: 0 });
  assert.equal(r2.data.fbos[0].phone, '+212 5');
  assert.equal(r2.data.fbos.length, 2);
});

test('fichier en ligne : vérifié, champs inconnus et liens douteux écartés', () => {
  assert.equal(parseDirectory({ format: 'autre', operators: [], fbos: [] }), null);
  assert.equal(parseDirectory(null), null);
  const p = parseDirectory({ format: DIRECTORY_FORMAT, generatedAt: '2026-12-17T10:00:00Z', operators: [
    { name: 'A', phone: 7, website: 'javascript:alert(1)', evil: 'x', sources: [{ label: 'l', url: 'http://x' }, { label: 'ok', url: 'https://ok.fr' }], aircraft: [['f7x', '', 2], ['zzz', '', 1]] },
    { phone: 'sans nom' }
  ], fbos: [{ name: 'F', airport: 'LFPB', feeGrid: { bands: 'x' } }, { name: 'G' }] });
  assert.equal(p.operators.length, 1);
  const a = p.operators[0];
  assert.equal(a.phone, '');
  assert.equal(a.website, '');
  assert.equal(a.evil, undefined);
  assert.deepEqual(a.sources, [{ label: 'ok', url: 'https://ok.fr' }]);
  assert.deepEqual(a.aircraft, [['f7x', '', 2, '']]);
  assert.equal(p.fbos.length, 1);
  assert.equal(p.fbos[0].feeGrid, undefined);
});

test('le fichier publié relu donne le même annuaire que l’application', () => {
  const file = JSON.parse(JSON.stringify(exportDirectory({ version: 4, appVersion: '0.42.0' })));
  const p = parseDirectory(file);
  const b = bundledDirectory();
  assert.equal(p.operators.length, b.operators.length);
  assert.equal(p.fbos.length, b.fbos.length);
  const c = combineDirectories(b, p);
  assert.equal(c.operators.length, b.operators.length);
  // Après l’annuaire de départ, une mise à jour avec le même contenu n’ajoute rien.
  const start = mergeDirectory(base(), undefined, 'now', id);
  for (const part of ['operators', 'fleets', 'fbos']) assert.equal(updateDirectory(start, part, c, 'now', id).report.added, 0, part);
});
