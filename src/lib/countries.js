// Country names in French and English (for visa lines), from the browser's own data (Intl).
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
let cache = null;

export function countries() {
  if (cache) return cache;
  const fr = new Intl.DisplayNames(['fr'], { type: 'region', fallback: 'none' });
  const en = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  const out = [];
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    if (/^(AA|Q[M-Z]|X[A-Z]|ZZ|EU|EZ|UN)$/.test(code)) continue;
    const f = fr.of(code), e = en.of(code);
    if (f && e && f !== code) out.push({ code, fr: f, en: e });
  }
  cache = out.sort((x, y) => x.fr.localeCompare(y.fr, 'fr'));
  return cache;
}

// English name of a country typed in French (« Bénin » → "Benin"); unknown names are kept.
export function countryEn(name) {
  const q = fold(name);
  if (!q) return '';
  const hit = countries().find(c => fold(c.fr) === q || fold(c.en) === q || c.code.toLowerCase() === q);
  return hit ? hit.en : String(name).trim();
}
