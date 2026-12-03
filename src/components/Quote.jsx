import { useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { CURRENCIES, DEFAULT_QUOTE_LINES, quoteTotal, today, formatMoney } from '../lib/domain.js';
import { quoteHtml } from '../lib/quotePdf.js';
import { Modal, ConfirmButton } from './ui.jsx';

// Order of a quote's life, as shown in « Suivi des devis ».
export const QUOTE_STATUS = ['Devis', 'Envoyé', 'Validé', 'Effectué', 'Refusé'];
export const QUOTE_STATUS_OLD = { 'Brouillon': 'Devis', 'Accepté': 'Validé' };

export async function exportQuotePdf(q, data, notify) {
  const client = data.clients.find(c => c.id === q.clientId);
  const file = `${q.number} ${client?.name || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
  const path = await api.savePdf(quoteHtml(q, { client, company: data.settings.company }), file);
  if (path) notify('Devis enregistré : ' + path);
}

// Builds a new quote from a deal, with the usual lines split from the deal amount.
export function quoteFromDeal(deal) {
  return {
    dealId: deal.id, clientId: deal.clientId, date: today(), validityDays: 7, currency: deal.currency || 'EUR',
    route: deal.title, flightDate: deal.closeDate, aircraftLabel: '', passengers: '', status: 'Devis', notes: '',
    lines: DEFAULT_QUOTE_LINES.map(([label, share]) => ({ label, amount: Math.round((Number(deal.amount) || 0) * share) }))
  };
}

export function QuoteEditor({ initial, onClose }) {
  const { data, save, remove, notify } = useApp();
  const [q, setQ] = useState(() => ({ lines: [], ...initial }));
  const set = (k, v) => setQ(o => ({ ...o, [k]: v }));
  const setLine = (i, k, v) => setQ(o => ({ ...o, lines: o.lines.map((l, j) => j === i ? { ...l, [k]: v } : l) }));

  const persist = async () => {
    let item = { ...q, lines: q.lines.filter(l => l.label || l.amount).map(l => ({ label: l.label, amount: Number(l.amount) || 0 })) };
    if (!item.number) item.number = await api.nextNumber('quote');
    if (!item.id) item.id = crypto.randomUUID();
    const next = await save('quotes', item);
    setQ(item);
    return { item, next };
  };

  return (
    <Modal title={q.number ? `Devis ${q.number}` : 'Nouveau devis'} onClose={onClose} className="wide">
      <div className="form">
        <label>Client *<select value={q.clientId || ''} onChange={e => set('clientId', e.target.value)}><option value="">—</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Trajet<input value={q.route || ''} onChange={e => set('route', e.target.value)} /></label>
        <label>Date du vol<input type="date" value={q.flightDate || ''} onChange={e => set('flightDate', e.target.value)} /></label>
        <label>Appareil<input list="ac-list" value={q.aircraftLabel || ''} onChange={e => set('aircraftLabel', e.target.value)} placeholder="ex. Citation XLS+ ou équivalent" /></label>
        <datalist id="ac-list">{data.aircraft.map(a => <option key={a.id} value={`${a.type} ${a.registration}`} />)}</datalist>
        <label>Passagers<input type="number" value={q.passengers || ''} onChange={e => set('passengers', e.target.value)} /></label>
        <label>Devise<select value={q.currency} onChange={e => set('currency', e.target.value)}>{Object.entries(CURRENCIES).map(([k, c]) => <option key={k} value={k}>{c.label} ({c.symbol})</option>)}</select></label>
        <label>Date du devis<input type="date" value={q.date || ''} onChange={e => set('date', e.target.value)} /></label>
        <label>Validité (jours)<input type="number" value={q.validityDays || ''} onChange={e => set('validityDays', e.target.value)} /></label>
        <label>Statut<select value={q.status} onChange={e => set('status', e.target.value)}>{QUOTE_STATUS.map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="full">Lignes du devis
          <table className="lines"><tbody>
            {q.lines.map((l, i) => (
              <tr key={i}>
                <td style={{ width: '64%' }}><input value={l.label} onChange={e => setLine(i, 'label', e.target.value)} aria-label="Désignation" /></td>
                <td><input type="number" step="any" value={l.amount} onChange={e => setLine(i, 'amount', e.target.value)} aria-label="Montant" style={{ textAlign: 'right' }} /></td>
                <td style={{ width: 36 }}><button type="button" className="x" aria-label="Retirer la ligne" onClick={() => setQ(o => ({ ...o, lines: o.lines.filter((_, j) => j !== i) }))}>–</button></td>
              </tr>
            ))}
            <tr><td><button type="button" className="btn ghost small" onClick={() => setQ(o => ({ ...o, lines: [...o.lines, { label: '', amount: '' }] }))}>+ Ajouter une ligne</button></td><td className="n"><b>{formatMoney(quoteTotal(q), q.currency, { compact: false })}</b></td><td /></tr>
          </tbody></table>
        </label>
        <label className="full">Remarques (imprimées sur le devis)<textarea value={q.notes || ''} onChange={e => set('notes', e.target.value)} /></label>
      </div>
      <div className="acts" style={{ justifyContent: 'space-between' }}>
        <span>{q.id && <ConfirmButton onConfirm={async () => { await remove('quotes', q.id); onClose(); }}>Supprimer</ConfirmButton>}</span>
        <span style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost" onClick={async () => { if (!q.clientId) return notify('Choisissez un client.'); await persist(); notify('Devis enregistré.'); onClose(); }}>Enregistrer</button>
          <button className="btn" onClick={async () => { if (!q.clientId) return notify('Choisissez un client.'); const { item, next } = await persist(); await exportQuotePdf(item, next || data, notify); }}>Enregistrer et créer le PDF</button>
        </span>
      </div>
    </Modal>
  );
}
