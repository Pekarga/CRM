import { formatMoney, formatDate, quoteTotal, quoteVisas, quoteOptions, addDays, quoteCivility, addressee, withCivility } from './domain.js';
import { LOGO_DATA_URL } from '../assets/logo-data.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Lines shown to the client: the commission is folded into the first line (never shown on its
// own), then one line per visa and per option, so the lines add up to the total.
export function printedLines(q) {
  const lines = (q.lines || []).filter(l => l.label || Number(l.amount)).map(l => ({ label: l.label, amount: Number(l.amount) || 0 }));
  const com = Number(q.commission) || 0;
  if (com) { if (lines.length) lines[0] = { ...lines[0], amount: lines[0].amount + com }; else lines.push({ label: 'Vol', amount: com }); }
  for (const v of quoteVisas(q)) if (v.country || Number(v.cost)) lines.push({ label: `Assistance visa – ${v.country || ''}`, amount: Number(v.cost) || 0 });
  for (const o of quoteOptions(q)) if (o.label || Number(o.cost)) lines.push({ label: o.label || 'Option', amount: Number(o.cost) || 0 });
  return lines;
}

// « M. Laurent Dubreuil », or the company then « M. Contact » on the next line.
function clientBlock(q, client) {
  const civ = quoteCivility(q, client), who = addressee(client);
  if (!client) return '<b></b>';
  if (who === client.name) return `<b>${esc(withCivility(client.name, civ))}</b>`;
  return `<b>${esc(client.name)}</b><br>${esc(withCivility(who, civ))}`;
}

// Self-contained A4 page; the main process turns it into a PDF.
export function quoteHtml(q, { client, company }) {
  const m = v => esc(formatMoney(v, q.currency, { compact: false }));
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(q.number)}</title><style>
  @page{size:A4;margin:18mm}
  body{font:11pt/1.5 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#1c1b19;margin:0}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2.5pt solid #cf122b;padding-bottom:12pt;margin-bottom:18pt}
  h1{font-size:24pt;margin:0;letter-spacing:-.02em}.muted{color:#6f685e;font-size:9.5pt}
  .co{text-align:right}.co img{height:30pt;display:block;margin:0 0 6pt auto}.co b{font-size:13pt}
  .meta{display:grid;grid-template-columns:1fr 1fr;gap:10pt 24pt;margin-bottom:18pt}
  .meta div span{display:block;color:#6f685e;font-size:9pt}
  table{width:100%;border-collapse:collapse}td,th{padding:7pt 4pt;border-bottom:.6pt solid #ddd6ca;text-align:left}
  th{font-size:9pt;color:#6f685e;font-weight:500}td.n,th.n{text-align:right;white-space:nowrap}
  tr.tot td{font-size:13pt;font-weight:700;border-top:1.5pt solid #1c1b19;border-bottom:0}
  .foot{margin-top:20pt;font-size:9.5pt;color:#4a453e;white-space:pre-line}
  .sign{margin-top:28pt;display:grid;grid-template-columns:1fr 1fr;gap:24pt;font-size:9.5pt}.sign div{border-top:.6pt solid #999;padding-top:6pt}
  </style></head><body>
  <div class="top"><div><h1>Devis</h1><div class="muted">N° ${esc(q.number)} · émis le ${esc(formatDate(q.date, true))} · valable jusqu'au ${esc(formatDate(addDays(q.date, Number(q.validityDays) || 7), true))}</div></div>
  <div class="co"><img src="${LOGO_DATA_URL}" alt="One Sky"><b>${esc(company.name)}</b><div class="muted">${esc(company.address)}<br>${esc(company.phone)} ${esc(company.email)}</div></div></div>
  <div class="meta">
   <div><span>Client</span>${clientBlock(q, client)}${client?.city ? `<br>${esc(client.city)}` : ''}</div>
   <div><span>Vol</span><b>${esc(q.route)}</b></div>
   <div><span>Date prévue</span>${esc(formatDate(q.flightDate, true))}</div>
   <div><span>Appareil · passagers</span>${esc(q.aircraftLabel)}${q.passengers ? ` · ${esc(q.passengers)} pax` : ''}</div>
  </div>
  <table><thead><tr><th>Désignation</th><th class="n">Montant</th></tr></thead><tbody>
  ${printedLines(q).map(l => `<tr><td>${esc(l.label)}</td><td class="n">${m(l.amount)}</td></tr>`).join('')}
  <tr class="tot"><td>Total (${esc(q.currency)})</td><td class="n">${m(quoteTotal(q))}</td></tr></tbody></table>
  <div class="foot">${esc(q.notes || '')}${q.notes ? '\n\n' : ''}${esc(company.footer)}</div>
  <div class="sign"><div>Bon pour accord, date et signature du client</div><div>Pour ${esc(company.name)}</div></div>
  </body></html>`;
}
