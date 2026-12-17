import test from 'node:test';
import assert from 'node:assert/strict';
import { relativeDay, monthlySeries, cumulativeSeries, activityLog, clientRows, wonThisMonth, initials, preferredAircraft } from '../src/lib/overview.js';

const on = '2026-12-17';
const data = {
  clients: [
    { id: 'c1', name: 'Groupe Valmont', createdAt: '2026-07-01T00:00:00Z', activity: [{ id: 'a1', type: 'call', date: '2026-12-17T10:15:00Z', text: 'Devis accepté' }] },
    { id: 'c2', name: 'Laurent Dubreuil', createdAt: '2026-12-02T00:00:00Z' }
  ],
  deals: [
    { id: 'd1', clientId: 'c1', activity: 'broker', stage: 2, title: 'Paris – Genève', amount: 18000, currency: 'EUR', createdAt: '2026-12-10T00:00:00Z', lost: false },
    { id: 'd2', clientId: 'c2', activity: 'broker', stage: 4, title: 'Lyon – Ibiza', amount: 16000, currency: 'EUR', closeDate: '2026-12-05', createdAt: '2026-11-01T00:00:00Z', lost: false }
  ],
  quotes: [{ id: 'q1', clientId: 'c1', dealId: 'd1', number: 'D-1', date: '2026-12-12', status: 'Envoyé', route: 'Paris – Genève', aircraftLabel: 'Phenom 300E' }],
  flights: [{ id: 'f1', clientId: 'c2', date: '2026-12-05', from: 'LFLL', to: 'LEIB', status: 'Effectué', aircraftId: 'x' }],
  aircraft: [{ id: 'x', type: 'Citation XLS+' }],
  fbos: []
};

test('dates relatives', () => {
  assert.equal(relativeDay('2026-12-17T08:00:00Z', on), "Aujourd'hui");
  assert.equal(relativeDay('2026-12-16', on), 'Hier');
  assert.equal(relativeDay('2026-12-14', on), 'Il y a 3 jours');
  assert.equal(relativeDay('', on), '');
});

test('séries mensuelles pour les courbes', () => {
  assert.deepEqual(monthlySeries(data.deals, d => [d.createdAt], 3, on), [0, 1, 1]);
  assert.deepEqual(cumulativeSeries(data.clients, c => c.createdAt, 3, on), [1, 1, 2]);
});

test('journal : saisies manuelles et historique du CRM, plus récent en premier', () => {
  const log = activityLog(data, 'c1', on);
  assert.equal(log[0].id, 'a1');
  assert.ok(log.some(a => a.text.startsWith('Devis D-1 envoyé')));
  assert.ok(log.some(a => a.text === 'Demande : Paris – Genève'));
});

test('lignes clients : appareil préféré, vols, statut, tri par dernier contact', () => {
  const rows = clientRows(data, ['broker'], on);
  assert.equal(rows[0].client.id, 'c1');
  assert.equal(rows[0].aircraft, 'Phenom 300E');
  assert.equal(rows[0].status.label, 'Devis envoyé');
  assert.equal(rows[1].flights, 1);
  assert.equal(preferredAircraft(data, 'c2'), 'Citation XLS+');
});

test('affaires conclues ce mois et initiales', () => {
  assert.equal(wonThisMonth(data.deals, on).length, 1);
  assert.equal(initials('Marcus Vance'), 'MV');
  assert.equal(initials('Mme Claire de Valmont'), 'CV');
});
