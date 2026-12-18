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
  assert.deepEqual(e.fees.detail.filter(d => !d.ref).map(d => d.airport), ['EBCI']);
  assert.deepEqual(e.fees.missing, ['LFPB']);
  assert.ok(e.fees.pax > 0);
  const lines = linesFromEstimate(e);
  assert.equal(lines[0].amount, e.total);
  assert.equal(lines[1].amount, '', 'positionnement : base inconnue');
  assert.equal(lines[2].amount, e.fees.total);
  assert.equal(lines.reduce((s, l) => s + (Number(l.amount) || 0), 0), estimateTotal(e));
  assert.match(estimateNote(e, v => `${v} $`), /Paramount/);
  // No published model rate → mid-point of the category range (all-inclusive, shares).
  const m = estimateFlight(data, { typeKey: 'c510' }, crl, 'EUR');
  assert.equal(m.source, 'market');
  assert.equal(linesFromEstimate(m).reduce((s, l) => s + (Number(l.amount) || 0), 0), m.total);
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

test('lignes automatiques : redevances (grille ou moyenne), taxe de solidarité, restauration', async () => {
  const { linesFromEstimate, estimateTotal, fillEmptyLines, TSBA, CATERING_PER_PAX_EUR, estimateNote, POSITIONING_LABEL } = await import('../src/lib/estimate.js');
  const { FBO_SEED } = await import('../src/lib/fbo-seed.js');
  const data = { settings: { rates: { USD: 1.1 } }, opAircraft: [], deals: [], quotes: [], fbos: FBO_SEED };
  // Paris → Dakar → Paris, 4 pax, jet: every airport gets a fee, TSBA « intermédiaire » on the leg leaving Paris.
  const trip = [[findAirport('LFPB'), findAirport('GOBD')], [findAirport('GOBD'), findAirport('LFPB')]];
  const e = estimateFlight(data, { typeKey: 'cl605' }, trip, 'EUR', { pax: 4, base: findAirport('LFPB') });
  const lines = linesFromEstimate(e).filter(l => l.label !== POSITIONING_LABEL);
  assert.ok(lines.every(l => Number(l.amount) > 0), JSON.stringify(lines));
  assert.ok(e.fees.detail.some(d => d.ref));
  assert.equal(e.taxes.total, TSBA.jet[1] * 4);
  assert.equal(e.catering.total, CATERING_PER_PAX_EUR * 4 * 2);
  assert.equal(lines.reduce((s, l) => s + l.amount, 0), estimateTotal(e));
  assert.match(estimateNote(e, v => `${v} €`), /solidarité/);
  // Turboprop to Geneva = « européenne » ; no departure from France = no TSBA.
  assert.equal(estimateFlight(data, { typeKey: 'pc12' }, legs, 'EUR', { pax: 2 }).taxes.total, TSBA.turboprop[0] * 2);
  assert.equal(estimateFlight(data, { typeKey: 'xls' }, [[findAirport('GOBD'), findAirport('DIAP')]], 'EUR', { pax: 2 }).taxes.total, 0);
  // Without passengers, the aircraft seats are used.
  const noPax = estimateFlight(data, { typeKey: 'xls' }, legs, 'EUR');
  assert.ok(noPax.paxAssumed && noPax.catering.total > 0);
  // Catering amount from the settings.
  assert.equal(estimateFlight({ ...data, settings: { ...data.settings, cateringPerPax: 100 } }, { typeKey: 'xls' }, legs, 'EUR', { pax: 1 }).catering.total, 100);
  // Empty lines are filled, typed amounts kept.
  const filled = fillEmptyLines([{ label: lines[0].label, amount: 49300 }, { label: lines[1].label, amount: 0 }, { label: lines[2].label, amount: 777 }, { label: lines[3].label, amount: '' }], e);
  assert.equal(filled[0].amount, 49300);
  assert.equal(filled[1].amount, lines[1].amount);
  assert.equal(filled[2].amount, 777);
  assert.equal(filled[3].amount, lines[3].amount);
});

test('positionnement : vols à vide base → départ et arrivée → base, au même tarif horaire', async () => {
  const { linesFromEstimate, estimateTotal, estimateNote, POSITIONING_LABEL } = await import('../src/lib/estimate.js');
  const data = { settings: { rates: { USD: 1.1 } }, opAircraft: [], deals: [], quotes: [], fbos: [] };
  const trip = [[findAirport('EGKK'), findAirport('HECA')]];
  const e = estimateFlight(data, { typeKey: 'xls' }, trip, 'EUR', { pax: 3, base: findAirport('LFPB') });
  assert.deepEqual(e.positioning.legs.map(l => `${l.from}-${l.to}`), ['LFPB-EGKK', 'HECA-LFPB']);
  assert.equal(e.positioning.amount, Math.round(e.positioning.hours * e.perHour));
  const lines = linesFromEstimate(e);
  assert.equal(lines[1].label, POSITIONING_LABEL);
  assert.equal(lines.reduce((s, l) => s + (Number(l.amount) || 0), 0), estimateTotal(e));
  assert.match(estimateNote(e, v => `${v} €`), /Positionnement depuis /);
  // Aller-retour from the base: nothing to position.
  const ar = estimateFlight(data, { typeKey: 'xls' }, [[findAirport('LFPB'), findAirport('EGKK')], [findAirport('EGKK'), findAirport('LFPB')]], 'EUR', { base: findAirport('LFPB') });
  assert.equal(ar.positioning.amount, 0);
  assert.equal(linesFromEstimate(ar).find(l => l.label === POSITIONING_LABEL).amount, '');
  // Unknown base: no line, the note asks for it.
  const nb = estimateFlight(data, { typeKey: 'xls' }, trip, 'EUR', { pax: 3 });
  assert.equal(nb.positioning, null);
  assert.match(estimateNote(nb, v => `${v} €`), /base de l’appareil inconnue/);
});

test('positionnement sans opérateur choisi : base la plus proche d’un opérateur avec ce type', async () => {
  const { nearestOperatorBase } = await import('../src/lib/search.js');
  const data = { operators: [{ id: 'o1', name: 'Loin', airports: 'GOBD' }, { id: 'o2', name: 'Près', airports: 'LFPB' }, { id: 'o3', name: 'Autre type', airports: 'EGLF' }],
    opAircraft: [{ operatorId: 'o1', typeKey: 'xls' }, { operatorId: 'o2', typeKey: 'xls' }, { operatorId: 'o3', typeKey: 'g650' }] };
  const n = nearestOperatorBase(data, findAirport('EGKK'), 'xls');
  assert.equal(n.op.name, 'Près');
  assert.equal(n.airport.code, 'LFPB');
  assert.equal(n.match, 'type');
  assert.equal(nearestOperatorBase(data, null, 'xls'), null);
});

// Règles de cotation sur la méthode FL3XX (0.44.0).
import { pricingRules, parsePeriods, inPeak, tripDays, crewNights, feasibility, legHours, estimateTotal, linesFromEstimate, CREW_LABEL, positioning } from '../src/lib/estimate.js';

test('FL3XX : minimum par étape avec passagers', () => {
  const data = { settings: { rates, pricing: { dailyMinH: 0 } }, opAircraft: [], deals: [], quotes: [] };
  const short = [[findAirport('LFPB'), findAirport('LFPO')]];
  const e = estimateFlight(data, { typeKey: 'xls' }, short, 'EUR');
  assert.ok(e.hours < 1);
  assert.equal(e.billedHours, 1);
  assert.equal(e.minimums.shortLegs, 1);
  assert.equal(e.total, e.perHour);
});

test('FL3XX : minimum journalier moyenné sur les jours du voyage', () => {
  assert.deepEqual(tripDays(['2027-01-10', '2027-01-13']), { days: 4, nights: 3, known: true });
  assert.equal(tripDays([]).days, 1);
  const data = { settings: { rates, pricing: { minPaxLegH: 0, dailyMinH: 2 } }, opAircraft: [], deals: [], quotes: [] };
  const ar = [[findAirport('LFPB'), findAirport('LSGG')], [findAirport('LSGG'), findAirport('LFPB')]];
  const e = estimateFlight(data, { typeKey: 'xls' }, ar, 'EUR', { dates: ['2027-01-10', '2027-01-13'] });
  assert.equal(e.billedHours, 8);
  assert.ok(e.minimums.dailyShort > 0);
  const sameDay = estimateFlight(data, { typeKey: 'xls' }, ar, 'EUR', { dates: ['2027-01-10', '2027-01-10'] });
  assert.equal(sameDay.billedHours, Math.max(2, sameDay.hours));
});

test('FL3XX : minimum par étape de positionnement', () => {
  const ferry = positioning([[findAirport('LFPO'), findAirport('LSGG')]], findAirport('LFPB'), TYPE_BY_KEY.xls, 1000, 1);
  assert.equal(ferry.legs.length, 2);
  assert.ok(ferry.hours >= 2);
});

test('FL3XX : haute saison, minimum par réservation, commission', () => {
  assert.deepEqual(parsePeriods('07-01/08-31, 12-20/01-03'), [['07-01', '08-31'], ['12-20', '01-03']]);
  const p = parsePeriods('12-20/01-03');
  assert.ok(inPeak('2027-01-02', p) && inPeak('2026-12-25', p) && !inPeak('2027-02-01', p));
  const data = { settings: { rates, pricing: { peakPct: 10, minBooking: 50000, commissionPct: 5 } }, opAircraft: [], deals: [], quotes: [] };
  const e = estimateFlight(data, { typeKey: 'xls' }, legs, 'EUR', { dates: ['2027-07-14'] });
  assert.equal(e.peak.pct, 10);
  assert.ok(e.floor.amount > 0);
  assert.equal(estimateTotal(e), 50000);
  assert.equal(e.commission, 2500);
  assert.equal(pricingRules({}).minPaxLegH, 1);
});

test('FL3XX : nuitées équipage hors Europe, incluses en Europe', () => {
  const data = { settings: { rates } };
  const afr = [[findAirport('GOBD'), findAirport('DIAP')]];
  const c = crewNights(data, afr, TYPE_BY_KEY.xls, 2, 'USD');
  assert.equal(c.perNight, 750);
  assert.equal(c.total, 1500);
  assert.ok(crewNights(data, legs, TYPE_BY_KEY.xls, 2, 'EUR').included);
  assert.equal(crewNights(data, afr, TYPE_BY_KEY.xls, 0, 'EUR'), null);
  const full = { settings: { rates }, opAircraft: [], deals: [], quotes: [] };
  const e = estimateFlight(full, { typeKey: 'xls' }, [...afr, [afr[0][1], afr[0][0]]], 'EUR', { dates: ['2027-03-01', '2027-03-03'] });
  assert.ok(linesFromEstimate(e).some(l => l.label === CREW_LABEL && l.amount > 0));
});

test('FL3XX : contrôles de faisabilité (autonomie, sièges)', () => {
  const long = [[findAirport('LFPB'), findAirport('KTEB')]];
  assert.ok(feasibility(long, TYPE_BY_KEY.cj3, 4)[0].includes('escale technique'));
  assert.ok(feasibility(legs, TYPE_BY_KEY.cj3, 20).some(x => x.includes('sièges')));
  assert.equal(feasibility(legs, TYPE_BY_KEY.xls, 4).length, 0);
  assert.equal(legHours(legs, TYPE_BY_KEY.xls).length, 1);
});
