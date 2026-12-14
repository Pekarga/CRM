import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, formatMoney, invoiceStatus, crewHours28, crewAlerts, flightConflicts, quoteTotal, monthKeys, dealProbability, niceStep } from '../src/lib/domain.js';

const rates = { EUR: 1, USD: 1.16, XOF: 655.957 };

test('conversion entre devises', () => {
  assert.equal(convert(100, 'EUR', 'XOF', rates), 65595.7);
  assert.equal(Math.round(convert(116, 'USD', 'EUR', rates)), 100);
  assert.equal(Math.round(convert(655957, 'XOF', 'USD', rates)), 1160);
});

test('format des montants', () => {
  assert.match(formatMoney(38500, 'EUR'), /^38\s500 €$/);
  assert.match(formatMoney(9800000, 'USD'), /^9\s800\s000 \$$/);
  assert.match(formatMoney(6.4e9, 'XOF'), /^6\s400\s000\s000 FCFA$/);
  assert.match(formatMoney(9800000, 'USD', { compact: true }), /^9,8 M\$$/);
});

test('statut des factures', () => {
  assert.equal(invoiceStatus({ dueDate: '2026-11-01' }, '2026-12-03'), 'En retard');
  assert.equal(invoiceStatus({ dueDate: '2026-12-30' }, '2026-12-03'), 'À venir');
  assert.equal(invoiceStatus({ dueDate: '2026-11-01', paidDate: '2026-11-02' }, '2026-12-03'), 'Payée');
});

test('heures équipage sur 28 jours et alertes', () => {
  const flights = [
    { id: 'a', date: '2026-11-10', blockHours: 50, crewIds: ['c1'] },
    { id: 'b', date: '2026-11-30', blockHours: 40, crewIds: ['c1'] },
    { id: 'c', date: '2026-10-01', blockHours: 30, crewIds: ['c1'] },
    { id: 'd', date: '2026-11-20', blockHours: 9, crewIds: ['c1'], status: 'Annulé' }
  ];
  assert.equal(crewHours28('c1', flights, '2026-12-10'), 40);
  assert.equal(crewHours28('c1', flights, '2026-11-30'), 90);
  const alerts = crewAlerts([{ id: 'c1', name: 'K', medicalExpiry: '2026-12-20', licenceExpiry: '2026-11-01' }], flights, '2026-11-30');
  assert.deepEqual(alerts.map(a => a.level).sort(), ['critical', 'warning', 'warning']);
});

test('conflits de planning', () => {
  const flights = [{ id: 'x', date: '2026-12-05', aircraftId: 'p1', crewIds: ['c1'] }];
  const r = flightConflicts({ id: 'y', date: '2026-12-05', aircraftId: 'p1', crewIds: ['c1', 'c2'] }, flights);
  assert.deepEqual(r, { crew: ['c1'], aircraft: true });
});

test('total devis, mois, probabilité', () => {
  assert.equal(quoteTotal({ lines: [{ amount: 100 }, { amount: '50.5' }] }), 150.5);
  assert.deepEqual(monthKeys(3, '2026-01-15'), ['2025-11', '2025-12', '2026-01']);
  assert.equal(dealProbability({ stage: 2 }), 55);
  assert.equal(dealProbability({ stage: 2, lost: true }), 0);
});

test('pas d\'axe arrondi pour les graphiques', () => {
  assert.equal(niceStep(21_265), 25_000);
  assert.equal(niceStep(18_000), 20_000);
  assert.equal(niceStep(3), 5);
  assert.equal(niceStep(1), 1);
});

test('civilité du client', async () => {
  const { CIVILITIES, quoteCivility, addressee, withCivility } = await import('../src/lib/domain.js');
  assert.ok(CIVILITIES.some(c => c.value === 'M') && CIVILITIES.some(c => c.value === 'Mme'));
  assert.equal(withCivility('Laurent Dubreuil', 'M'), 'M. Laurent Dubreuil');
  assert.equal(withCivility('Laurent Dubreuil', 'M', 'en'), 'Mr Laurent Dubreuil');
  assert.equal(withCivility('Laurent Dubreuil', ''), 'Laurent Dubreuil');
  assert.equal(withCivility('Laurent Dubreuil', undefined), 'Laurent Dubreuil');
  const person = { name: 'Laurent Dubreuil', type: 'Particulier', civility: 'M' };
  const company = { name: 'Sahel Mining', type: 'Société', contactName: 'Awa Diallo', civility: 'Mme' };
  assert.equal(addressee(person), 'Laurent Dubreuil');
  assert.equal(addressee(company), 'Awa Diallo');
  assert.equal(addressee({ name: 'X SA', type: 'Société' }), 'X SA');
  assert.equal(quoteCivility({}, person), 'M');
  assert.equal(quoteCivility({ civility: 'Dr' }, person), 'Dr');
  assert.equal(quoteCivility({ salutation: 'Mme' }, {}), 'Mme');
  assert.equal(quoteCivility({}, { name: 'Ancien client' }), '');
});

test('changer la devise d’un devis convertit tous les montants', async () => {
  const { convertQuote } = await import('../src/lib/domain.js');
  const q = { currency: 'EUR', commission: 1000, lines: [{ label: 'Vol', amount: 21335 }, { label: 'Taxes', amount: '' }],
    visas: [{ country: 'Égypte', cost: 25 }], options: [{ label: 'Wi-Fi', cost: '100' }],
    estimate: { hours: 4.5, perHour: 4741, total: 21335, paxCount: 3, fees: { total: 1005, pax: 0, detail: [{ airport: 'EGKK', amount: 502 }], reference: 502 }, taxes: { total: 0, pax: 3 }, catering: { total: 180, perPax: 60, pax: 3 }, positioning: { hours: 2, perHour: 4741, amount: 9482 } } };
  const x = convertQuote(q, 'XOF', rates);
  assert.equal(x.currency, 'XOF');
  assert.equal(x.lines[0].amount, Math.round(21335 * 655.957));
  assert.equal(x.lines[1].amount, '');
  assert.equal(x.visas[0].cost, Math.round(25 * 655.957));
  assert.equal(x.options[0].cost, Math.round(100 * 655.957));
  assert.equal(x.commission, 655957);
  assert.equal(x.estimate.perHour, Math.round(4741 * 655.957));
  assert.equal(x.estimate.catering.perPax, Math.round(60 * 655.957));
  assert.equal(x.estimate.fees.detail[0].amount, Math.round(502 * 655.957));
  assert.equal(x.estimate.positioning.amount, Math.round(9482 * 655.957));
  assert.equal(x.estimate.hours, 4.5);
  assert.equal(x.estimate.catering.pax, 3);
  assert.equal(x.estimate.taxes.pax, 3);
  assert.equal(x.estimate.positioning.hours, 2);
  // Back to euros: close to the start.
  assert.ok(Math.abs(convertQuote(x, 'EUR', rates).lines[0].amount - 21335) <= 1);
});
