import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { useApp } from '../App.jsx';
import { CURRENCIES, invoiceStatus, invoiceAgeBucket, monthKeys, monthLabel, quoteTotal, quoteRevenue, invoiceCommission, niceStep, formatDate, today, addDays } from '../lib/domain.js';
import { Head, HBar, FormModal } from '../components/ui.jsx';
import { QuoteEditor, exportQuotePdf, STATUS_LABEL, isValidated } from '../components/Quote.jsx';
import { api } from '../lib/api.js';

const ST_CLASS = { 'Payée': 'paid', 'À venir': 'due', 'En retard': 'late' };

function CashChart({ months, collected, invoiced, cur, money }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 600, h: 230 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const { w: W, h: H } = size, l = 64, r = 14, t = 12, b = 26;
  // Round axis steps (1, 2, 2.5 or 5 × 10^n) so the labels read 0 / 20 000 / 40 000 rather than 30 397.
  // A floor of 1 000 keeps an empty chart on whole steps (0 / 500 / 1 000) instead of repeated rounded labels.
  const step = niceStep(Math.max(1000, ...collected, ...invoiced) * 1.05 / 3), mx = step * 3;
  const X = i => l + i * (W - l - r) / (months.length - 1), Y = v => t + (H - t - b) * (1 - v / mx);
  const path = a => a.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const ticks = [0, step, 2 * step, 3 * step];
  return (
    <div className="fig" ref={ref}><svg>
      {ticks.map(v => <g key={v}><line x1={l} x2={W - r} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={l - 6} y={Y(v) + 4} textAnchor="end">{money(v, cur)}</text></g>)}
      {months.map((m, i) => <text key={m} x={X(i)} y={H - 6} textAnchor="middle">{monthLabel(m)}</text>)}
      <path d={`${path(collected)}L${X(months.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill="var(--s1)" opacity=".08" />
      <path d={path(invoiced)} fill="none" stroke="var(--s3)" strokeWidth="1.5" strokeDasharray="4 4" />
      <path d={path(collected)} fill="none" stroke="var(--s1)" strokeWidth="2" strokeLinejoin="round" />
    </svg></div>
  );
}

export default function Finance() {
  const { data, save, remove, money, inCur, cur, byId, notify } = useApp();
  const [filter, setFilter] = useState('Toutes');
  const [inv, setInv] = useState(null);
  const [quote, setQuote] = useState(null);
  // Open on the first status that has quotes, so the table is not empty when there is work to show.
  const [qf, setQf] = useState(() => data.quotes.some(q => !isValidated(q)) ? 'client' : data.quotes.length ? 'valid' : 'client');
  // Accounts count commissions only (ABDEL): the rest of an invoice is paid on to the operator.
  const sum = list => list.reduce((s, i) => s + inCur(invoiceCommission(i), i.currency), 0);
  const withSt = data.invoices.map(i => ({ ...i, st: invoiceStatus(i) }));
  const months = monthKeys(6);
  const collected = months.map(m => sum(withSt.filter(i => i.paidDate?.startsWith(m))));
  const invoiced = months.map(m => sum(withSt.filter(i => i.issueDate?.startsWith(m))));
  const unpaid = withSt.filter(i => i.st !== 'Payée');
  const buckets = [0, 1, 2, 3].map(b => sum(unpaid.filter(i => invoiceAgeBucket(i) === b)));
  const list = withSt.filter(i => filter === 'Toutes' || i.st === filter).sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''));
  const thisMonth = today().slice(0, 7);
  // Only commissions count in the accounts (ABDEL).
  const qsum = list => list.reduce((s, q) => s + inCur(quoteRevenue(q), q.currency), 0);
  // Two groups (ABDEL, 0.10.0): client quotes, then validated quotes which print the FR-EN quotation.
  const GROUPS = { client: q => !isValidated(q), valid: isValidated };
  const byStatus = g => data.quotes.filter(GROUPS[g]);
  const QF = [['client', 'Devis client'], ['valid', 'Devis validés']];
  const quotes = data.quotes.filter(q => !qf || GROUPS[qf](q)).sort((a, b) => (b.number || '').localeCompare(a.number || ''));
  const ST_Q = { 'Devis': 'due', 'Envoyé': 'due', 'Validé': 'paid', 'Effectué': 'paid', 'Refusé': 'late' };

  const fields = [
    { key: 'clientId', label: 'Client', type: 'select', required: true, blank: true, options: data.clients.map(c => ({ value: c.id, label: c.name })) },
    { key: 'label', label: 'Objet (ex. Vol Paris – Genève du 12 déc.)' },
    { key: 'amount', label: 'Montant facturé au client', type: 'number', required: true },
    { key: 'commission', label: 'Dont commission (seul montant comptabilisé)', type: 'number' },
    { key: 'currency', label: 'Devise', type: 'select', options: Object.entries(CURRENCIES).map(([k, c]) => ({ value: k, label: `${c.label} (${c.symbol})` })) },
    { key: 'issueDate', label: "Date d'émission", type: 'date', required: true },
    { key: 'dueDate', label: 'Échéance', type: 'date', required: true },
    { key: 'paidDate', label: 'Payée le (vide si non payée)', type: 'date' }
  ];

  return (
    <>
      <Head title="Suivi des devis" kpis={[
        { value: byStatus('client').length, label: 'devis client' },
        { value: byStatus('valid').length, label: 'devis validés' },
        { value: money(qsum(byStatus('valid')), cur), label: 'commissions des devis validés' }
      ]} />
      <div className="panel">
        <div className="bar"><h2 style={{ margin: 0 }}>Devis</h2>
          <div className="seg">{QF.map(([v, l]) => <button key={l} aria-pressed={v === qf} onClick={() => setQf(v)}>{l} ({byStatus(v).length})</button>)}</div>
          <span className="spacer" /><button className="btn" disabled={!data.clients.length} onClick={() => setQuote({ date: today(), validityDays: 7, currency: data.settings.displayCurrency, status: 'Devis', lines: [{ label: '', amount: '' }] })}><Icon name="plus" size={16} />Nouveau devis</button></div>
        <div className="scroll"><table>
          <thead><tr><th>N°</th><th>Client</th><th>Trajet</th><th>Date du vol</th><th className="n">Prix tout compris</th><th className="n">Commission</th><th>Statut</th><th /></tr></thead>
          <tbody>{quotes.map(q => {
            const next = !isValidated(q) ? 'Validé' : null;
            return (
              <tr key={q.id} className="click" tabIndex={0} onClick={() => setQuote(q)}>
                <td>{q.number}</td><td>{byId('clients', q.clientId)?.name}</td><td>{q.route}</td><td>{formatDate(q.flightDate || q.date, true)}</td>
                <td className="n">{money(quoteTotal(q), q.currency)}</td><td className="n"><b>{quoteRevenue(q) ? money(quoteRevenue(q), q.currency) : '—'}</b></td><td><span className={'st ' + (ST_Q[q.status] || 'due')}>{STATUS_LABEL[q.status] || q.status}</span></td>
                <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                  {next && <button className="btn small" onClick={e => { e.stopPropagation(); setQuote({ ...q, status: 'Validé' }); }}>Valider</button>}
                  {isValidated(q) && <button className="btn ghost small" style={{ marginLeft: 4 }} title="Créer la facture avec la commission de ce devis" onClick={e => { e.stopPropagation(); setInv({ number: '', clientId: q.clientId, label: q.route ? `Vol ${q.route}` : 'Vol affrété', amount: quoteTotal(q), commission: Number(q.commission) || '', currency: q.currency, issueDate: today(), dueDate: addDays(today(), 30), quoteId: q.id }); }}>Facturer</button>}
                  <button className="btn ghost small" style={{ marginLeft: 4 }} onClick={e => { e.stopPropagation(); exportQuotePdf(q, data, notify); }}>{isValidated(q) ? 'Cotation PDF' : 'PDF'}</button>
                </td>
              </tr>
            );
          })}</tbody></table></div>
        {quotes.length === 0 && <p className="sub">{data.quotes.length ? (qf === 'valid' ? 'Aucun devis validé. Ouvrez un devis client et cliquez sur « Valider ».' : 'Aucun devis client.') : 'Aucun devis. Créez-en un depuis l’onglet Devis, à partir du trajet et du nombre de passagers.'}</p>}
      </div>
      <div className="grid">
        <section className="panel"><h2>Commissions sur 6 mois</h2><p className="sub" style={{ marginTop: -6 }}>Commissions encaissées (trait plein) et facturées (pointillé)</p>
          <CashChart months={months} collected={collected} invoiced={invoiced} cur={cur} money={money} /></section>
        <section className="panel"><h2>Commissions impayées par ancienneté</h2>
          {['0–30 jours', '31–60 jours', '61–90 jours', 'Plus de 90 jours'].map((label, i) => <HBar key={label} label={label} value={buckets[i]} max={Math.max(...buckets)} color="var(--bad)" text={money(buckets[i], cur)} />)}
          <p className="sub">Commissions des factures non payées, selon l’âge de la facture.</p></section>
      </div>
      <div className="panel">
        <div className="bar"><h2 style={{ margin: 0 }}>Factures</h2>
          <div className="seg">{['Toutes', 'Payée', 'À venir', 'En retard'].map(s => <button key={s} aria-pressed={s === filter} onClick={() => setFilter(s)}>{s}</button>)}</div>
          <span className="spacer" /><button className="btn" disabled={!data.clients.length} onClick={async () => setInv({ number: '', currency: data.settings.displayCurrency, issueDate: today(), dueDate: addDays(today(), 30) })}><Icon name="plus" size={16} />Nouvelle facture</button></div>
        <div className="scroll"><table>
          <thead><tr><th>N°</th><th>Client</th><th>Objet</th><th>Échéance</th><th className="n">Montant facturé</th><th className="n">Commission</th><th>Statut</th><th /></tr></thead>
          <tbody>{list.map(i => (
            <tr key={i.id} className="click" tabIndex={0} onClick={() => setInv(i)}>
              <td>{i.number}</td><td>{byId('clients', i.clientId)?.name}</td><td>{i.label}</td><td>{formatDate(i.dueDate, true)}</td>
              <td className="n">{money(i.amount, i.currency)}{i.currency !== cur && <div className="sub">{new Intl.NumberFormat('fr-FR').format(i.amount)} {CURRENCIES[i.currency].symbol}</div>}</td>
              <td className="n"><b>{invoiceCommission(i) ? money(invoiceCommission(i), i.currency) : '—'}</b></td>
              <td><span className={'st ' + ST_CLASS[i.st]}>{i.st}</span></td>
              <td>{!i.paidDate && <button className="btn ghost small" onClick={e => { e.stopPropagation(); save('invoices', { id: i.id, paidDate: today() }); notify('Facture marquée payée.'); }}>Marquer payée</button>}</td>
            </tr>
          ))}</tbody></table></div>
        {list.length === 0 && <p className="sub">Aucune facture.</p>}
      </div>
      {quote && <QuoteEditor initial={quote} onClose={() => setQuote(null)} />}
      {inv && <FormModal title={inv.id ? `Facture ${inv.number}` : 'Nouvelle facture'} fields={fields} initial={inv} onClose={() => setInv(null)}
        onSave={async v => save('invoices', { ...v, number: v.number || await api.nextNumber('invoice') })} onDelete={inv.id ? () => remove('invoices', inv.id) : null} />}
    </>
  );
}
