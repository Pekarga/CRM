import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_REQUEST, validateRequest, findClient, buildRequest } from '../src/lib/request.js';

const f = o => ({ ...EMPTY_REQUEST, from: 'LFPB', to: 'Genève', name: 'Jean Kouassi', phone: '+225 07 00 00 00 01', ...o });

test('validation : départ, destination, nom et un contact obligatoires', () => {
  assert.deepEqual(validateRequest(f()), {});
  const e = validateRequest({ ...EMPTY_REQUEST });
  assert.ok(e.from && e.to && e.name && e.contact);
  assert.ok(validateRequest(f({ phone: '', email: 'x@' })).email);
  assert.ok(validateRequest(f({ trip: 'return', date: '2027-01-10', returnDate: '2027-01-05' })).returnDate);
});

test('client existant retrouvé par e-mail, téléphone ou nom', () => {
  const clients = [{ id: 'c1', name: 'Société X', email: 'a@b.com' }, { id: 'c2', name: 'Autre', phone: '07 00 00 00 01' }, { id: 'c3', name: 'Jean Kouassi' }];
  assert.equal(findClient(clients, f({ email: 'A@B.com', phone: '' })).id, 'c1');
  assert.equal(findClient(clients, f()).id, 'c2');
  assert.equal(findClient(clients, f({ phone: '', email: 'z@z.com' })).id, 'c3');
  assert.equal(findClient(clients, f({ name: 'Inconnu', phone: '', email: 'z@z.com' })), null);
});

test('demande : nouveau client, aller-retour et précisions dans la note', () => {
  let n = 0;
  const r = buildRequest(f({ trip: 'return', returnDate: '2027-01-12', pax: '4', wifi: true, details: 'Chien à bord' }), [], { dep: { city: 'Paris' }, arr: { city: 'Geneva' }, id: () => 'id' + ++n });
  assert.equal(r.isNew, true);
  assert.equal(r.client.name, 'Jean Kouassi');
  assert.equal(r.deal.clientId, r.client.id);
  assert.equal(r.deal.title, 'Paris – Genève – Paris, 4 pax');
  assert.match(r.deal.note, /retour le 12\/01\/2027/);
  assert.match(r.deal.note, /Wi-Fi/);
  assert.match(r.deal.note, /Chien à bord/);
});

test('demande : un client existant ne perd pas ses coordonnées', () => {
  const r = buildRequest(f({ email: 'new@x.com' }), [{ id: 'c3', name: 'Jean Kouassi', phone: '01 02' }]);
  assert.deepEqual(r.client, { id: 'c3', email: 'new@x.com' });
  assert.equal(r.isNew, false);
});

test('multi-destinations : étapes obligatoires, titre et note', async () => {
  const { legLines } = await import('../src/lib/request.js');
  assert.ok(validateRequest(f({ trip: 'multi' })).legs);
  assert.ok(validateRequest(f({ trip: 'multi', legs: [{ to: '', date: '' }] })).leg0);
  assert.ok(validateRequest(f({ trip: 'multi', date: '2027-01-10', legs: [{ to: 'Nice', date: '2027-01-09' }] })).legDate0);
  const g = f({ from: 'Abidjan (DIAP)', to: 'Ouagadougou', trip: 'multi', date: '2027-01-10', legs: [{ to: 'Dakar', date: '2027-01-12' }] });
  assert.deepEqual(validateRequest(g), {});
  const r = buildRequest(g, []);
  assert.equal(r.deal.title, 'Abidjan – Ouagadougou – Dakar, 1 pax');
  assert.deepEqual(legLines(g), ['Abidjan → Ouagadougou, le 10/01/2027, 1 pax', 'Ouagadougou → Dakar, le 12/01/2027, 1 pax']);
  assert.match(r.deal.note, /Multi-destinations/);
  assert.equal(r.deal.legs.length, 1);
});

test('multi-destination legs each have their own departure', async () => {
  const { legFrom, allLegs, legLines, buildRequest, validateRequest } = await import('../src/lib/request.js');
  const g = { ...EMPTY_REQUEST, name: 'X', email: 'x@y.fr', trip: 'multi', from: 'Dakar (GOBD)', to: 'Ouagadougou (DFFD)', date: '2026-12-11',
    legs: [{ from: null, to: 'Cotonou (DBBB)', date: '2026-12-13' }, { from: 'Lomé (DXXX)', to: 'Abidjan (DIAP)', date: '2026-12-15' }] };
  assert.equal(legFrom(g, 0), 'Ouagadougou (DFFD)');
  assert.equal(legFrom(g, 1), 'Lomé (DXXX)');
  assert.deepEqual(allLegs(g).map(l => l.from), ['Dakar (GOBD)', 'Ouagadougou (DFFD)', 'Lomé (DXXX)']);
  assert.deepEqual(legLines(g), ['Dakar → Ouagadougou, le 11/12/2026, 1 pax', 'Ouagadougou → Cotonou, le 13/12/2026, 1 pax', 'Lomé → Abidjan, le 15/12/2026, 1 pax']);
  assert.equal(buildRequest(g, []).deal.legs[1].from, 'Lomé (DXXX)');
  assert.deepEqual(validateRequest(g), {});
});

test('multi-destinations : nombre de passagers par étape', async () => {
  const { legPax, maxPax, allLegs, legLines, buildRequest, validateRequest } = await import('../src/lib/request.js');
  const g = { ...EMPTY_REQUEST, name: 'X', email: 'x@y.fr', trip: 'multi', from: 'Dakar (GOBD)', to: 'Ouagadougou (DFFD)', date: '2026-12-11', pax: '4',
    legs: [{ from: null, to: 'Cotonou (DBBB)', date: '2026-12-13', pax: null }, { from: null, to: 'Abidjan (DIAP)', date: '2026-12-15', pax: '7' }] };
  assert.equal(legPax(g, 0), 4);
  assert.equal(legPax(g, 1), 7);
  assert.equal(maxPax(g), 7);
  assert.deepEqual(allLegs(g).map(l => l.pax), [4, 4, 7]);
  assert.equal(legLines(g)[2], 'Cotonou → Abidjan, le 15/12/2026, 7 pax');
  const d = buildRequest(g, []).deal;
  assert.equal(d.pax, 7); assert.equal(d.legs[1].pax, 7); assert.match(d.title, /7 pax$/);
  assert.ok(validateRequest({ ...g, legs: [{ ...g.legs[0], pax: '0' }] }).legPax0);
  assert.deepEqual(validateRequest(g), {});
});

test('liste des clients : tous, triés, filtrés par nom, e-mail ou téléphone', async () => {
  const { clientOptions, fillFromClient, requestClient } = await import('../src/lib/request.js');
  const clients = Array.from({ length: 40 }, (_, i) => ({ id: 'c' + i, name: 'Client ' + String(i).padStart(2, '0') }))
    .concat([{ id: 'h', name: 'Helvetia Partners', email: 'ops@helvetia.ch', phone: '+41 22 555 12 34', civility: 'M' }, { id: 'e', name: 'Élodie Benali' }]);
  assert.equal(clientOptions(clients).length, 42);
  assert.equal(clientOptions(clients)[0].name, 'Client 00');
  assert.equal(clientOptions(clients, 'helv')[0].id, 'h');
  assert.equal(clientOptions(clients, 'helvetia.ch')[0].id, 'h');
  assert.equal(clientOptions(clients, '5551234')[0].id, 'h');
  assert.equal(clientOptions(clients, 'elodie')[0].id, 'e');
  const filled = fillFromClient({ ...EMPTY_REQUEST, name: 'hel' }, clients[40]);
  assert.deepEqual([filled.name, filled.email, filled.phone, filled.civility], ['Helvetia Partners', 'ops@helvetia.ch', '+41 22 555 12 34', 'M']);
  // A new name becomes a new client with what was typed; no name, no client.
  const r = requestClient(f({ name: 'Nouveau Client', phone: '', email: 'n@c.com' }), clients, () => 'new');
  assert.equal(r.isNew, true);
  assert.deepEqual([r.client.id, r.client.name, r.client.email], ['new', 'Nouveau Client', 'n@c.com']);
  assert.equal(requestClient({ ...EMPTY_REQUEST }, clients), null);
  assert.equal(requestClient(fillFromClient(EMPTY_REQUEST, clients[40]), clients).isNew, false);
});
