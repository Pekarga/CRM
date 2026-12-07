// Amounts written out in full, French and English, for the validated quotation:
// « cent cinq mille dollars US » / "One Hundred Five Thousand US Dollars".

const FR_UNITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const FR_TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

function frBelow100(n, final) {
  if (n < 20) return FR_UNITS[n];
  const t = Math.floor(n / 10), u = n % 10;
  if (t === 7 || t === 9) {
    const base = t === 7 ? 'soixante' : 'quatre-vingt';
    return base + (t === 7 && u === 1 ? ' et ' : '-') + FR_UNITS[10 + u];
  }
  if (t === 8) return u ? 'quatre-vingt-' + FR_UNITS[u] : 'quatre-vingt' + (final ? 's' : '');
  return FR_TENS[t] + (u === 1 ? ' et un' : u ? '-' + FR_UNITS[u] : '');
}

// final: nothing follows that would stop « cents » / « vingts » taking an s (mille does).
function frBelow1000(n, final) {
  const h = Math.floor(n / 100), r = n % 100;
  const head = h === 0 ? '' : h === 1 ? 'cent' : FR_UNITS[h] + ' cent' + (r === 0 && final ? 's' : '');
  if (!r) return head;
  return (head ? head + ' ' : '') + frBelow100(r, final);
}

export function frenchWords(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return 'zéro';
  const parts = [];
  const scales = [[1e9, 'milliard'], [1e6, 'million']];
  for (const [v, name] of scales) {
    const k = Math.floor(n / v);
    if (k) { parts.push(frBelow1000(k, true) + ' ' + name + (k > 1 ? 's' : '')); n %= v; }
  }
  const th = Math.floor(n / 1000);
  if (th) { parts.push(th === 1 ? 'mille' : frBelow1000(th, false) + ' mille'); n %= 1000; }
  if (n) parts.push(frBelow1000(n, true));
  return parts.join(' ');
}

const EN_UNITS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function enBelow1000(n) {
  const h = Math.floor(n / 100), r = n % 100, out = [];
  if (h) out.push(EN_UNITS[h] + ' Hundred');
  if (r) out.push(r < 20 ? EN_UNITS[r] : EN_TENS[Math.floor(r / 10)] + (r % 10 ? '-' + EN_UNITS[r % 10] : ''));
  return out.join(' ');
}

export function englishWords(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return 'Zero';
  const parts = [];
  for (const [v, name] of [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']]) {
    const k = Math.floor(n / v);
    if (k) { parts.push(enBelow1000(k) + ' ' + name); n %= v; }
  }
  if (n) parts.push(enBelow1000(n));
  return parts.join(' ');
}

export const CURRENCY_WORDS = {
  USD: { fr: ['dollar US', 'dollars US'], en: ['US Dollar', 'US Dollars'], cents: ['cent', 'cents'] },
  EUR: { fr: ['euro', 'euros'], en: ['Euro', 'Euros'], cents: ['centime', 'cents'] },
  XOF: { fr: ['franc CFA', 'francs CFA'], en: ['CFA Franc', 'CFA Francs'], cents: null }
};

const cents = v => Math.round((Math.abs(Number(v) || 0) % 1) * 100);

// « cent cinq mille dollars US » (+ « et 50 cents » when there are cents).
export function amountFr(v, cur) {
  const c = CURRENCY_WORDS[cur] || { fr: [cur, cur], cents: null };
  const n = Math.floor(Math.abs(Number(v) || 0)), ct = c.cents ? cents(v) : 0;
  const mill = n % 1e6 === 0 && n ? ' de' : ''; // « un million de dollars »
  return `${frenchWords(n)}${mill} ${c.fr[n > 1 ? 1 : 0]}${ct ? ` et ${frenchWords(ct)} ${c.cents[0]}${ct > 1 ? 's' : ''}` : ''}`;
}

export function amountEn(v, cur) {
  const c = CURRENCY_WORDS[cur] || { en: [cur, cur], cents: null };
  const n = Math.floor(Math.abs(Number(v) || 0)), ct = c.cents ? cents(v) : 0;
  return `${englishWords(n)} ${c.en[n === 1 ? 0 : 1]}${ct ? ` and ${englishWords(ct)} Cent${ct > 1 ? 's' : ''}` : ''}`;
}

const DEC = { XOF: 0 };
// "USD 105,000.00" (English figures, as in the model) and « 105 000 USD » (French figures).
export const figuresEn = (v, cur) => `${cur} ${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: DEC[cur] ?? 2, maximumFractionDigits: DEC[cur] ?? 2 })}`;
export const figuresFr = (v, cur) => `${Number(v || 0).toLocaleString('fr-FR', { maximumFractionDigits: DEC[cur] ?? 2 }).replace(/ | /g, ' ')} ${cur}`;
