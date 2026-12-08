// PDF of a validated quote (« Validé »), on ABDEL's model « Cotation de vol charter » in French
// and English: quotation, acceptance and signatures, aircraft charter agreement, dangerous goods.
import { quoteTotal, quoteVisas, quoteOptions, civility, quoteCivility, addressee, withCivility } from './domain.js';
import { countryEn } from './countries.js';
import { LOGO_DATA_URL } from '../assets/logo-data.js';
import { findAirport } from './search.js';
import { amountFr, amountEn, figuresEn, figuresFr } from './amount-words.js';
import { CHARTER_CONTRACT, CONTRACT_REF } from './charter-contract.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['JANV', 'FÉVR', 'MARS', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛT', 'SEPT', 'OCT', 'NOV', 'DÉC'];

// « 03 DÉC 2026 »
export function dateUpper(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}

// « OSMW/2026-12-03-01 »: prefix, quote date, then the rank of the quote among those of that day.
export function quoteRef(q, quotes = [], prefix = 'OSMW') {
  if (q.ref) return q.ref;
  const day = q.date || '';
  const sameDay = quotes.filter(x => x.date === day && x.id !== q.id && x.ref).length;
  return `${prefix}/${day}-${String(sameDay + 1).padStart(2, '0')}`;
}

// Airport shown as in the model: « DAKAR (GOBD) » then the airport name on its own line.
export function airportCell(text) {
  const a = findAirport(text);
  if (!a) return { main: String(text || '').toUpperCase(), sub: '' };
  const city = String(text).split(/[,(]/)[0].trim();
  const typedCode = /^[A-Za-z0-9]{3,4}$/.test(city);
  const name = (a.name || '').replace(/\s*(International|Intl\.?)?\s*Airport$/i, '').replace(/^Aéroport (international )?(de |d')?/i, '').trim();
  return { main: `${(typedCode ? a.city || a.name : city).toUpperCase()} (${a.code})`, sub: name };
}

// Company details printed on the model (ABDEL's own, from Cotation_OSMW-2026-12-03-01): used only
// where Réglages leaves a field empty.
export const MODEL_COMPANY = {
  legalName: 'ONE SKY, MANY WORLDS', address: 'Cocody Rivera Palmeraie, Abidjan, Côte d’Ivoire',
  phone: '+225 07 49 99 99 55', email: 'jet@oneskyworld.com', website: 'https://www.oneskyworld.com/', refPrefix: 'OSMW'
};
export const withModelCompany = c => Object.fromEntries(Object.entries({ ...MODEL_COMPANY, ...c }).map(([k, v]) => [k, v || MODEL_COMPANY[k] || '']));

// Included services printed on the quotation: one visa assistance line per country, the paid
// options, then the other included services. Costs are not printed (all-in price).
export function quoteServices(q) {
  const visas = quoteVisas(q).filter(v => v.country || v.en).map(v => {
    const en = v.en || countryEn(v.country);
    return { fr: `Assistance visa – ${v.country || en}`, en: `Visa assistance – ${en || v.country}` };
  });
  const opts = quoteOptions(q).filter(o => o.label || o.en).map(o => ({ fr: o.label || o.en, en: o.en || o.label }));
  return [...visas, ...opts, ...(q.services || []).filter(s => s.fr || s.en)];
}

export function salutation(s) {
  return civility(s)?.dear || ['Madame, Monsieur,', 'Dear Sir or Madam,'];
}

// « Client : M. LAURENT DUBREUIL », or « Client : SOCIÉTÉ » then « À l'attention de M. … ».
export function clientLine(q, client) {
  const civ = quoteCivility(q, client), who = addressee(client), name = client?.name || '';
  if (!client || who === name) return `Client : ${esc(withCivility(name, civ).toUpperCase())}`;
  return `Client : ${esc(name.toUpperCase())}<div style="font-weight:400;margin-top:2pt">À l’attention de ${esc(withCivility(who, civ))} <span class="en">/ Attn: ${esc(withCivility(who, civ, 'en'))}</span></div>`;
}

const bi = (fr, en, cls = '') => `<div class="${cls}">${fr}</div><div class="en ${cls}">${en}</div>`;
const pax = n => { const v = Number(n) || 0; return v ? `${v} Passager${v > 1 ? 's' : ''}<div class="en">${v} Passenger${v > 1 ? 's' : ''}</div>` : '—'; };

const CSS = `
@page{size:A4}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:9pt/1.4 Inter,"Segoe UI",-apple-system,Helvetica,Arial,sans-serif;color:#16181d;margin:0}
.en{color:#666;font-style:italic}
.red{color:#ce1229}
b,.b{font-weight:700}
.page{page-break-after:always}
.page:last-child{page-break-after:auto}
.head{display:flex;justify-content:space-between;gap:20pt;padding-bottom:8pt;border-bottom:.8pt solid #16181d;margin-bottom:8pt}
.head .co{font-size:9.2pt;line-height:1.5}.head .co b{font-size:10.5pt}
.head .ti{text-align:right}.head .ti h1{margin:0;color:#ce1229;font-size:15pt;font-weight:800;letter-spacing:.01em}
.head .ti .en{font-size:8.5pt;margin-bottom:6pt}
.client{font-weight:700;font-size:9.6pt;margin:8pt 0 8pt;padding-bottom:8pt;border-bottom:.8pt solid #16181d}
p{margin:0 0 8pt}
table{width:100%;border-collapse:collapse;margin:6pt 0 8pt}
th{background:#16181d;color:#fff;font-size:7.6pt;font-weight:700;text-transform:uppercase;padding:4pt 6pt;text-align:center;border:.6pt solid #16181d}
th .en{color:#cfcfd3;text-transform:none;font-style:normal;font-weight:400}
td{border:.6pt solid #d6d6da;padding:4pt 7pt;vertical-align:middle}
.ac td{background:#f3f3f5;text-align:center;font-weight:800;font-size:11pt;padding:6pt}
.itin td{font-size:8.6pt}.c{text-align:center}
.itin td .sub{font-weight:400}
.sec{color:#ce1229;font-weight:800;font-size:10pt;margin:8pt 0 0}.sec .en{display:inline;font-size:8.5pt;font-weight:400}
.incl td{background:#fde8eb;color:#ce1229;font-weight:700;font-size:8.6pt}
.price{display:flex;border:.8pt solid #16181d;margin:6pt 0 4pt;break-inside:avoid}
.price .l{flex:1;padding:7pt 14pt;background:#f3f3f5;font-weight:800;font-size:10.5pt}.price .l .en{font-weight:600;font-size:10.5pt}
.price .r{flex:1;background:#ce1229;color:#fff;font-size:17pt;font-weight:800;display:flex;align-items:center;justify-content:center}
.words{color:#ce1229;font-weight:700;font-style:italic;font-size:8.8pt;margin:4pt 0 8pt}
.issuer{border:.8pt solid #16181d;border-left:5pt solid #16181d;padding:6pt 14pt;margin-top:8pt;break-inside:avoid}
.terms{font-weight:700}.terms .en{font-weight:700}
.sigs{display:flex;justify-content:space-between;gap:40pt;margin-top:18pt}.sigs>div{flex:1}.sigs>div:last-child{text-align:right}
.sigs .line{border-bottom:.8pt solid #16181d;height:52pt;margin:0 0 8pt}
.ct h2{text-align:center;font-size:13pt;font-weight:800;margin:0;text-decoration:underline;text-decoration-thickness:1.2pt;text-underline-offset:3pt}
.ct .h2en{text-align:center;font-size:8.6pt;margin:4pt 0 12pt}
.ct h3{text-align:center;color:#ce1229;font-size:9.6pt;font-weight:800;margin:14pt 0 0;break-after:avoid}
.ct .h3en{text-align:center;font-size:7.8pt;margin:0 0 6pt;break-after:avoid}
.ct{font-size:8.6pt}.ct p{text-align:justify;margin:0 0 4pt}.ct p.en{margin-bottom:6pt}
.ct .i1{margin-left:16pt}.ct .i2{margin-left:32pt}
.dg .mark{width:48pt;height:48pt;background:#ce1229;margin:0 auto 14pt;display:flex;align-items:center;justify-content:center}
.dg h2{text-align:center;color:#ce1229;font-size:13pt;font-weight:800;margin:0 0 12pt}.dg h2 .en{display:inline;font-size:9pt;font-weight:400}
.dg .cols{display:flex;gap:30pt}.dg .cols>div{flex:1}
.dg ul{margin:2pt 0 10pt;padding-left:16pt}.dg li{margin:2pt 0}
.ok{color:#1d7a3a;font-weight:700}.no{color:#ce1229;font-weight:700}
.note{border-left:4pt solid #ce1229;background:#f3f3f5;padding:8pt 12pt;margin-top:14pt}
`;

const ARROW = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18c5-1 9-5 11-11"/><path d="M9 7h7v7"/></svg>';

function contractHtml() {
  return CHARTER_CONTRACT.map(b => {
    if (b.t === 'title') return `<h2>${b.fr}</h2><div class="h2en en">${b.en}</div>`;
    if (b.t === 'h') return `<h3>${b.fr}</h3><div class="h3en en">${b.en}</div>`;
    return `<p class="${b.t === 'en' ? 'en ' : ''}i${b.i || 0}">${b.x}</p>`;
  }).join('');
}

const DG_IN = [['Sur soi uniquement / On your person only', ['Briquets / Cigarette lighters', 'Allumettes / Matches']],
  ['Bagage à main uniquement / Hand luggage only', ['Batteries externes et batteries de rechange / Power banks & spare batteries', 'Cigarettes électroniques / E-cigarettes']]];
const DG_OUT = ['Produits inflammables / Flammable', 'Javel / Bleach', 'Produits toxiques / Toxic', 'Comburants / Oxidisers', 'Corrosifs / Corrosives', 'Gaz comprimés / Compressed gas',
  'Bombes incapacitantes / Incapacitating sprays', 'Appareils à gaz inflammable / Ignitable gas devices', 'Explosifs / Explosives', 'Feux d’artifice / Fireworks', 'Hoverboards et trottinettes électriques / Hoverboards & e-scooters'];

// Header and footer repeated on every page by printToPDF (page numbers included).
export function pdfDecor(co) {
  const company = withModelCompany(co || {});
  const contact = [company.phone, company.email].filter(Boolean).map(esc).join(' | ');
  return {
    displayHeaderFooter: true,
    headerTemplate: `<div style="width:100%;margin:0 12mm;font-size:8px;-webkit-print-color-adjust:exact">
      <div style="text-align:right;padding-top:5mm"><img src="${LOGO_DATA_URL}" style="height:30px"></div>
      <div style="height:3px;background:#ce1229;margin-top:7px"></div><div style="height:2px;background:#16181d;width:70%;margin-top:2px"></div></div>`,
    footerTemplate: `<div style="width:100%;margin:0 12mm;font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;font-size:7.5px;color:#444;text-align:center;-webkit-print-color-adjust:exact">
      <div style="border-top:1px solid #16181d;padding-top:5px">Contact / Contact : ${contact}<br>${esc(company.address)}${company.website ? '<br>' + esc(company.website) : ''}</div>
      <div style="text-align:right;margin-top:4px">Page <span class="pageNumber"></span> / <span class="totalPages"></span></div></div>`,
    margins: { top: 1.15, bottom: 1.0, left: 0.55, right: 0.55 }
  };
}

export function validatedQuoteHtml(q, { client, company: co, quotes = [] }) {
  const company = withModelCompany(co || {});
  const cur = q.currency || 'EUR';
  const total = quoteTotal(q);
  const legal = company.legalName || company.name || '';
  const ref = quoteRef(q, quotes, company.refPrefix || 'OSMW');
  const [salFr, salEn] = salutation(quoteCivility(q, client));
  const legs = (q.legs && q.legs.length ? q.legs : [{ date: q.flightDate, from: String(q.route || '').split(' – ')[0], to: String(q.route || '').split(' – ')[1] || '', pax: q.passengers }]);
  const services = quoteServices(q);
  const addr = String(company.address || '').split(/,\s*/);
  const addrLines = addr.length > 2 ? [addr.slice(0, -2).join(', '), addr.slice(-2).join(', ')] : [company.address];

  const page1 = `<section class="page">
    <div class="head"><div class="co"><b>${esc(legal.toUpperCase())}</b><br>${addrLines.filter(Boolean).map(esc).join('<br>')}${company.phone ? `<br>Tél. : ${esc(company.phone)}` : ''}${company.email ? `<br>Email : ${esc(company.email)}` : ''}</div>
      <div class="ti"><h1>COTATION DE VOL CHARTER</h1><div class="en">CHARTER FLIGHT QUOTATION</div><b>Réf. / Ref : ${esc(ref)}</b><br><b>Date : ${esc(dateUpper(q.date))}</b></div></div>
    <div class="client" style="border-bottom:.8pt solid #16181d">${clientLine(q, client)}</div>
    ${bi(esc(salFr), esc(salEn))}
    <p style="margin-top:6pt">${esc(`Nous vous remercions de votre demande. ${legal.toUpperCase()} a le plaisir de vous présenter son offre.`)}<br><span class="en">${esc(`Thank you for your inquiry. ${legal.toUpperCase()} is pleased to present you the offer.`)}</span></p>
    <table class="ac"><thead><tr><th>Immatriculation<div class="en">Registration</div></th><th>Type d’appareil<div class="en">Aircraft type</div></th><th style="width:20%">Capacité<div class="en">Capacity</div></th></tr></thead>
      <tbody><tr><td>${esc((q.registration || 'À confirmer').toUpperCase())}</td><td>${esc(String(q.aircraftLabel || '').replace(/\s+ou équivalent$/i, '').toUpperCase())}</td><td>${q.capacity ? esc(q.capacity) + ' pax' : '—'}</td></tr></tbody></table>
    <div class="sec">ITINÉRAIRE <span class="en">/ ITINERARY</span></div>
    <table class="itin"><thead><tr><th style="width:7%">N°<div class="en">No.</div></th><th style="width:16%">Date<div class="en">Dep. date</div></th><th>Départ<div class="en">Departure</div></th><th>Arrivée<div class="en">Arrival</div></th><th style="width:16%">Nature<div class="en">Type</div></th></tr></thead><tbody>
      ${legs.map((l, i) => { const a = airportCell(l.from), b = airportCell(l.to); return `<tr><td class="c">${i + 1}</td><td class="c">${esc(dateUpper(l.date)) || 'À confirmer'}</td><td><b>${esc(a.main)}</b>${a.sub ? `<div class="sub">${esc(a.sub)}</div>` : ''}</td><td><b>${esc(b.main)}</b>${b.sub ? `<div class="sub">${esc(b.sub)}</div>` : ''}</td><td class="c">${pax(l.pax ?? q.passengers)}</td></tr>`; }).join('')}
    </tbody></table>
    ${services.length ? `<div class="sec">SERVICES ADDITIONNELS <span class="en">/ ADDITIONAL SERVICES</span></div>
    <table><thead><tr><th style="width:7%">Item<div class="en">Item</div></th><th>Description<div class="en">Description</div></th></tr></thead><tbody>
      <tr class="incl"><td colspan="2">SERVICES INCLUS / Included services</td></tr>
      ${services.map((s, i) => `<tr><td class="c">${i + 1}</td><td>${esc(s.fr)}${s.en ? `<div class="en">${esc(s.en)}</div>` : ''}</td></tr>`).join('')}
    </tbody></table>` : ''}
    <div class="price"><div class="l">PRIX TOUT COMPRIS<div class="en">All-in price</div></div><div class="r">${esc(figuresEn(total, cur))}</div></div>
    <div class="words">« La présente cotation est arrêtée à la somme de ${esc(amountFr(total, cur))} (${esc(figuresFr(total, cur))}), tout compris. »<br>“The present quotation is hereby finalized at the all-in amount of ${esc(amountEn(total, cur))} (${esc(figuresEn(total, cur))}).”</div>
    ${q.notes ? `<p>${esc(q.notes)}</p>` : ''}
    ${q.issuedBy ? `<div class="issuer">La cotation a été émise par : <b>${esc(q.issuedBy.toUpperCase())}</b><div class="en">Quotation issued by <b>${esc(q.issuedBy.toUpperCase())}</b></div></div>` : ''}
  </section>`;

  const page2 = `<section class="page">
    <p class="terms">La présente offre est soumise aux Conditions Générales figurant dans le Contrat d’Affrètement [${CONTRACT_REF}] ci-joint et prend effet dès sa contresignature par le client et la réception du paiement du client par ${esc(legal.toUpperCase())}.<br>
    <span class="en">This offer is subject to the Terms and Conditions contained in the Aircraft Charter Agreement [${CONTRACT_REF}] attached hereto and shall become effective upon the countersignature of this document by the client below and the receipt of payment from the client by ${esc(legal.toUpperCase())}.</span></p>
    <p>Je reconnais avoir lu, compris et accepté l’ensemble des dispositions des présentes.<br><span class="en">I hereby acknowledge that I have read, understand, and agree to all the provisions herein.</span></p>
    <div class="sigs"><div><b>Signature du client</b><div class="en b">Client Signature</div><div class="line"></div>Date : ____________</div>
      <div><b>Signature ${esc(legal.toUpperCase())}</b><div class="en b">${esc(legal.toUpperCase())} Signature</div><div class="line"></div>Date : ____________</div></div>
  </section>`;

  const contract = `<section class="page ct">${contractHtml()}</section>`;

  const dg = `<section class="page dg"><div class="mark">${ARROW}</div>
    <h2>MARCHANDISES DANGEREUSES <span class="en">/ DANGEROUS GOODS</span></h2>
    <div class="cols"><div><div class="ok">✓ Autorisé en cabine / Permitted in cabin</div>${DG_IN.map(([h, items]) => `<b>${esc(h)}</b><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>
      <div><div class="no">✕ Interdit partout / Not permitted anywhere</div><ul>${DG_OUT.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
    <div class="note">Le non-respect de ces règles constitue une infraction pénale. Certaines exceptions s’appliquent : contactez-nous pour tout conseil.<div class="en">Failure to comply is a criminal offence. Some exceptions apply – for further advice, contact us.</div></div>
  </section>`;

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Cotation ${esc(ref)}</title><style>${CSS}</style></head><body>${page1}${page2}${contract}${dg}</body></html>`;
}
