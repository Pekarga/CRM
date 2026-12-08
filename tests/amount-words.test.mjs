import test from 'node:test';
import assert from 'node:assert/strict';
import { frenchWords, englishWords, amountFr, amountEn, figuresEn, figuresFr } from '../src/lib/amount-words.js';

test('montants en lettres : français', () => {
  assert.equal(frenchWords(105000), 'cent cinq mille');
  assert.equal(frenchWords(80), 'quatre-vingts');
  assert.equal(frenchWords(81), 'quatre-vingt-un');
  assert.equal(frenchWords(71), 'soixante et onze');
  assert.equal(frenchWords(91), 'quatre-vingt-onze');
  assert.equal(frenchWords(21), 'vingt et un');
  assert.equal(frenchWords(200), 'deux cents');
  assert.equal(frenchWords(200000), 'deux cent mille');
  assert.equal(frenchWords(1000), 'mille');
  assert.equal(frenchWords(2300000), 'deux millions trois cent mille');
  assert.equal(frenchWords(68500000), 'soixante-huit millions cinq cent mille');
});

test('montants en lettres : anglais', () => {
  assert.equal(englishWords(105000), 'One Hundred Five Thousand');
  assert.equal(englishWords(42750), 'Forty-Two Thousand Seven Hundred Fifty');
  assert.equal(englishWords(1000000), 'One Million');
});

test('phrase du modèle : 105 000 USD', () => {
  assert.equal(amountFr(105000, 'USD'), 'cent cinq mille dollars US');
  assert.equal(amountEn(105000, 'USD'), 'One Hundred Five Thousand US Dollars');
  assert.equal(figuresEn(105000, 'USD'), 'USD 105,000.00');
  assert.equal(figuresFr(105000, 'USD'), '105 000 USD');
  assert.equal(amountFr(2000000, 'XOF'), 'deux millions de francs CFA');
  assert.equal(figuresEn(2000000, 'XOF'), 'XOF 2,000,000');
  assert.equal(amountFr(1500.5, 'EUR'), 'mille cinq cents euros et cinquante centimes');
});

test('cotation validée : référence, date, aéroports, services et chiffre d’affaires', async () => {
  const v = await import('../src/lib/quoteValidatedPdf.js');
  const { quoteTotal, quoteRevenue } = await import('../src/lib/domain.js');
  assert.equal(v.dateUpper('2026-12-03'), '03 DÉC 2026');
  assert.equal(v.quoteRef({ date: '2026-12-03' }, [{ id: 'a', date: '2026-12-03', ref: 'OSMW/2026-12-03-01' }]), 'OSMW/2026-12-03-02');
  assert.equal(v.airportCell('Dakar (GOBD)').main, 'DAKAR (GOBD)');
  const q = { lines: [{ amount: 100000 }], commission: 4000, visas: [{ country: 'Bénin', cost: 1000 }], options: [{ label: 'Catering', cost: 0 }], services: [{ fr: 'Handling', en: 'Handling' }] };
  assert.equal(quoteTotal(q), 105000);
  assert.equal(quoteRevenue(q), 4000);
  assert.equal(v.quoteServices(q)[0].fr, 'Assistance visa – Bénin');
  const html = v.validatedQuoteHtml({ ...q, date: '2026-12-03', currency: 'USD', legs: [{ date: '2026-12-11', from: 'GOBD', to: 'DFFD', pax: 1 }] }, { client: { name: 'Test' }, company: { name: 'One Sky' } });
  assert.match(html, /USD 105,000\.00/);
  assert.match(html, /cent cinq mille dollars US/);
  assert.match(html, /CONTRAT D’AFFRÈTEMENT/);
  assert.match(html, /MARCHANDISES DANGEREUSES/);
  assert.match(html, /Cocody Rivera Palmeraie/);
});

test('devis client : commission fondue dans la 1re ligne, visas et options listés', async () => {
  const { printedLines } = await import('../src/lib/quotePdf.js');
  const { quoteTotal } = await import('../src/lib/domain.js');
  const q = { lines: [{ label: 'Vol', amount: 1000 }, { label: 'Taxes', amount: 100 }], commission: 50, visas: [{ country: 'Bénin', cost: 30 }, { country: 'Togo', cost: 20 }], options: [{ label: 'Catering', cost: 70 }] };
  const l = printedLines(q);
  assert.deepEqual(l.map(x => x.amount), [1050, 100, 30, 20, 70]);
  assert.equal(l.reduce((s, x) => s + x.amount, 0), quoteTotal(q));
  assert.equal(l[2].label, 'Assistance visa – Bénin');
});

test('civilité reportée sur la cotation et le devis PDF', async () => {
  const v = await import('../src/lib/quoteValidatedPdf.js');
  const { quoteHtml } = await import('../src/lib/quotePdf.js');
  const q = { date: '2026-12-03', currency: 'EUR', lines: [{ label: 'Vol', amount: 1000 }], legs: [{ date: '2026-12-11', from: 'LFPB', to: 'KTEB', pax: 6 }] };
  const person = { name: 'Laurent Dubreuil', type: 'Particulier', civility: 'M' };
  let html = v.validatedQuoteHtml(q, { client: person, company: { name: 'One Sky' } });
  assert.match(html, /Client : M\. LAURENT DUBREUIL/);
  assert.match(html, /Cher Monsieur,/);
  assert.match(html, /Dear Sir,/);
  html = v.validatedQuoteHtml({ ...q, civility: 'SE' }, { client: { name: 'Ministère', type: 'Société', contactName: 'Jean Kaboré' }, company: { name: 'One Sky' } });
  assert.match(html, /Client : MINISTÈRE/);
  assert.match(html, /À l’attention de S\.E\. Jean Kaboré/);
  assert.match(html, /Attn: H\.E\. Jean Kaboré/);
  assert.match(html, /Your Excellency,/);
  html = v.validatedQuoteHtml(q, { client: { name: 'Sans civilité' }, company: { name: 'One Sky' } });
  assert.match(html, /Client : SANS CIVILITÉ/);
  assert.match(html, /Madame, Monsieur,/);
  html = quoteHtml({ ...q, number: 'D-1' }, { client: { name: 'Awa Diallo', type: 'Particulier', civility: 'Mme' }, company: { name: 'One Sky' } });
  assert.match(html, /<b>Mme Awa Diallo<\/b>/);
});
