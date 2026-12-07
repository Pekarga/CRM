import { useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { CURRENCIES, DEFAULT_QUOTE_LINES, quoteTotal, today, formatMoney } from '../lib/domain.js';
import { quoteHtml } from '../lib/quotePdf.js';
import { validatedQuoteHtml, pdfDecor, quoteRef, withModelCompany } from '../lib/quoteValidatedPdf.js';
import { Modal, ConfirmButton } from './ui.jsx';

// Two steps since 0.10.0 (ABDEL): « Devis client » then « Devis validé ». Older statuses stay
// readable: Envoyé and Refusé count as client quotes, Effectué as validated.
export const QUOTE_STATUS = ['Devis', 'Validé'];
export const STATUS_LABEL = { 'Devis': 'Devis client', 'Validé': 'Devis validé', 'Envoyé': 'Envoyé (ancien)', 'Effectué': 'Effectué (ancien)', 'Refusé': 'Refusé (ancien)' };
export const isValidated = q => q.status === 'Validé' || q.status === 'Effectué';
export const QUOTE_STATUS_OLD = { 'Brouillon': 'Devis', 'Accepté': 'Validé' };

export async function exportQuotePdf(q, data, notify) {
  const client = data.clients.find(c => c.id === q.clientId);
  if (isValidated(q)) {
    const company = withModelCompany(data.settings.company || {});
    const full = { ...q, ...validatedDefaults(q, data) };
    const ref = full.ref;
    const file = `Cotation_${ref.replace(/\//g, '-')}_FR-EN ${client?.name || ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
    const path = await api.savePdf(validatedQuoteHtml(full, { client, company, quotes: data.quotes }), file, pdfDecor(company));
    if (path) notify('Cotation enregistrée : ' + path);
    return;
  }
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
    let item = { ...q, ...(isValidated(q) ? validatedDefaults(q, data) : {}), lines: q.lines.filter(l => l.label || l.amount).map(l => ({ label: l.label, amount: Number(l.amount) || 0 })) };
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
        <label>Statut<select value={q.status} onChange={e => set('status', e.target.value)}>{[...new Set([...QUOTE_STATUS, q.status].filter(Boolean))].map(s => <option key={s} value={s}>{STATUS_LABEL[s] || s}</option>)}</select></label>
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
        {isValidated(q) && <ValidatedFields q={q} set={set} />}
        <label className="full">Remarques (imprimées sur le devis)<textarea value={q.notes || ''} onChange={e => set('notes', e.target.value)} /></label>
      </div>
      <div className="acts" style={{ justifyContent: 'space-between' }}>
        <span>{q.id && <ConfirmButton onConfirm={async () => { await remove('quotes', q.id); onClose(); }}>Supprimer</ConfirmButton>}</span>
        <span style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost" onClick={async () => { if (!q.clientId) return notify('Choisissez un client.'); await persist(); notify('Devis enregistré.'); onClose(); }}>Enregistrer</button>
          <button className="btn" onClick={async () => { if (!q.clientId) return notify('Choisissez un client.'); const { item, next } = await persist(); await exportQuotePdf(item, next || data, notify); }}>{isValidated(q) ? 'Enregistrer et créer la cotation PDF' : 'Enregistrer et créer le PDF'}</button>
        </span>
      </div>
    </Modal>
  );
}

// Fills what the validated quotation needs and the broker did not touch.
function validatedDefaults(q, data) {
  return {
    ref: q.ref || quoteRef(q, data.quotes, withModelCompany(data.settings.company || {}).refPrefix),
    services: q.services || DEFAULT_SERVICES,
    legs: q.legs?.length ? q.legs : defaultLegs(q)
  };
}
const defaultLegs = q => [{ date: q.flightDate || '', from: String(q.route || '').split(' – ')[0] || '', to: String(q.route || '').split(' – ')[1] || '', pax: q.passengers || '' }];

const DEFAULT_SERVICES = [{ fr: 'Handling, taxes et FBO', en: 'Handling, taxes & FBO' }];

// Extra details of a validated quote, printed on the « Cotation de vol charter » (FR-EN).
function ValidatedFields({ q, set }) {
  const legs = q.legs?.length ? q.legs : defaultLegs(q);
  const services = q.services || DEFAULT_SERVICES;
  const visa = q.visa || { on: false, fr: '', en: '', amount: '' };
  const setLeg = (i, k, v) => set('legs', legs.map((l, j) => j === i ? { ...l, [k]: v } : l));
  const setSvc = (i, k, v) => set('services', services.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setVisa = (k, v) => set('visa', { ...visa, [k]: v });
  return (
    <div className="full vq">
      <h3>Cotation validée (PDF FR-EN)</h3>
      <div className="vq-grid">
        <label>Civilité<select value={q.salutation || ''} onChange={e => set('salutation', e.target.value)}><option value="">Madame, Monsieur</option><option value="M">Monsieur</option><option value="Mme">Madame</option></select></label>
        <label>Immatriculation<input value={q.registration || ''} onChange={e => set('registration', e.target.value)} placeholder="ex. CN-TMW" /></label>
        <label>Capacité (pax)<input type="number" min="1" value={q.capacity || ''} onChange={e => set('capacity', e.target.value)} /></label>
        <label>Émise par<input value={q.issuedBy || ''} onChange={e => set('issuedBy', e.target.value)} placeholder="Nom de la personne" /></label>
      </div>
      <b className="vq-t">Itinéraire</b>
      <table className="lines"><tbody>
        {legs.map((l, i) => (
          <tr key={i}>
            <td style={{ width: 140 }}><input type="date" value={l.date || ''} onChange={e => setLeg(i, 'date', e.target.value)} aria-label={`Date étape ${i + 1}`} /></td>
            <td><input value={l.from || ''} onChange={e => setLeg(i, 'from', e.target.value)} placeholder="Départ (ex. Dakar (GOBD))" aria-label={`Départ étape ${i + 1}`} /></td>
            <td><input value={l.to || ''} onChange={e => setLeg(i, 'to', e.target.value)} placeholder="Arrivée" aria-label={`Arrivée étape ${i + 1}`} /></td>
            <td style={{ width: 80 }}><input type="number" min="1" value={l.pax ?? ''} onChange={e => setLeg(i, 'pax', e.target.value)} aria-label={`Passagers étape ${i + 1}`} placeholder="pax" /></td>
            <td style={{ width: 36 }}>{legs.length > 1 && <button type="button" className="x" aria-label="Retirer l'étape" onClick={() => set('legs', legs.filter((_, j) => j !== i))}>–</button>}</td>
          </tr>
        ))}
        <tr><td colSpan={5}><button type="button" className="btn ghost small" onClick={() => { const last = legs[legs.length - 1] || {}; set('legs', [...legs, { date: '', from: last.to || '', to: '', pax: last.pax ?? '' }]); }}>+ Ajouter une étape</button></td></tr>
      </tbody></table>
      <b className="vq-t">Options</b>
      <div className="vq-opt">
        <label className="vq-check"><input type="checkbox" checked={!!visa.on} onChange={e => setVisa('on', e.target.checked)} /> Assistance VISA</label>
        {visa.on && <>
          <label>Précision (FR)<input value={visa.fr || ''} onChange={e => setVisa('fr', e.target.value)} placeholder="ex. Bénin uniquement" /></label>
          <label>Précision (EN)<input value={visa.en || ''} onChange={e => setVisa('en', e.target.value)} placeholder="ex. Benin only" /></label>
          <label>Montant ajouté au prix<input type="number" step="any" value={visa.amount ?? ''} onChange={e => setVisa('amount', e.target.value)} placeholder="0 si offert" /></label>
        </>}
      </div>
      <div className="vq-opt">
        <label>Commission ({q.currency}), incluse dans le prix tout compris, non détaillée sur le PDF<input type="number" step="any" value={q.commission ?? ''} onChange={e => set('commission', e.target.value)} placeholder="0" /></label>
      </div>
      <b className="vq-t">Services inclus</b>
      <table className="lines"><tbody>
        {services.map((x, i) => (
          <tr key={i}>
            <td><input value={x.fr} onChange={e => setSvc(i, 'fr', e.target.value)} placeholder="Description (FR)" aria-label="Service en français" /></td>
            <td><input value={x.en} onChange={e => setSvc(i, 'en', e.target.value)} placeholder="Description (EN)" aria-label="Service en anglais" /></td>
            <td style={{ width: 36 }}><button type="button" className="x" aria-label="Retirer le service" onClick={() => set('services', services.filter((_, j) => j !== i))}>–</button></td>
          </tr>
        ))}
        <tr><td colSpan={3}><button type="button" className="btn ghost small" onClick={() => set('services', [...services, { fr: '', en: '' }])}>+ Ajouter un service</button></td></tr>
      </tbody></table>
      <p className="sub" style={{ margin: '4px 0 0' }}>Prix tout compris imprimé : lignes du devis{visa.on ? ' + visa' : ''} + commission = <b>{formatMoney(quoteTotal(q), q.currency, { compact: false })}</b>. Le PDF ajoute le contrat d'affrètement et la page marchandises dangereuses.</p>
    </div>
  );
}
