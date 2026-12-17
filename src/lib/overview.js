// Figures behind the overview (ABDEL's model, 2026-12-17): KPI cards with a trend line,
// the deals board, the client directory and the client sheet with its activity log.
// No UI code here so it can be tested on its own.
import { ACTIVITIES, WON_STAGE, isOpen, today, daysBetween, formatDate, monthKeys } from './domain.js';

export const LOG_TYPES = {
  call: { label: 'Appel', icon: 'phone' },
  email: { label: 'E-mail', icon: 'mail' },
  meeting: { label: 'Rendez-vous', icon: 'users' },
  note: { label: 'Note', icon: 'note' }
};

const day = iso => String(iso || '').slice(0, 10);

// « Aujourd'hui », « Hier », « Il y a 3 jours », then the date.
export function relativeDay(iso, on = today()) {
  const d = day(iso);
  if (!d) return '';
  const n = daysBetween(d, on);
  if (n === 0) return "Aujourd'hui";
  if (n === 1) return 'Hier';
  if (n === -1) return 'Demain';
  if (n > 1 && n < 7) return `Il y a ${n} jours`;
  return formatDate(d, d.slice(0, 4) !== on.slice(0, 4));
}

// Values per month over the last n months (oldest first): fn(item) gives [date, value].
export function monthlySeries(items, fn, n = 6, on = today()) {
  const keys = monthKeys(n, on);
  const out = keys.map(() => 0);
  for (const it of items) {
    const [date, value = 1] = fn(it) || [];
    const i = keys.indexOf(day(date).slice(0, 7));
    if (i >= 0) out[i] += Number(value) || 0;
  }
  return out;
}

// Running total per month: clients known at the end of each month.
export function cumulativeSeries(items, fn, n = 6, on = today()) {
  return monthKeys(n, on).map(k => items.filter(it => { const d = day(fn(it)); return d && d.slice(0, 7) <= k; }).length);
}

// Aircraft named for a deal: its latest quote, else a flight of the same client on the deal date.
export function dealAircraft(data, deal) {
  const q = data.quotes.filter(x => x.dealId === deal.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  if (q?.aircraftLabel) return q.aircraftLabel;
  const f = data.flights.find(x => x.clientId === deal.clientId && deal.closeDate && x.date === deal.closeDate);
  return f ? aircraftName(data, f.aircraftId) : '';
}

const aircraftName = (data, id) => {
  const a = data.aircraft.find(x => x.id === id);
  return a ? a.type : '';
};

// The aircraft a client flies or is quoted most often.
export function preferredAircraft(data, clientId) {
  const count = new Map();
  const add = l => { if (l) count.set(l, (count.get(l) || 0) + 1); };
  data.flights.filter(f => f.clientId === clientId && f.status !== 'Annulé').forEach(f => add(aircraftName(data, f.aircraftId)));
  data.quotes.filter(q => q.clientId === clientId).forEach(q => add(q.aircraftLabel));
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

// FBOs used on the client's deals, most used first.
export function preferredFbos(data, clientId) {
  const count = new Map();
  for (const d of data.deals.filter(x => x.clientId === clientId)) for (const id of [d.depFboId, d.arrFboId]) if (id) count.set(id, (count.get(id) || 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => (data.fbos || []).find(f => f.id === id)).filter(Boolean);
}

// Everything that happened with a client, newest first: the entries typed in the quick log,
// plus requests, quotes and flights already in the CRM.
export function activityLog(data, clientId, on = today()) {
  const c = data.clients.find(x => x.id === clientId);
  const log = (c?.activity || []).map(a => ({ ...a, manual: true }));
  for (const d of data.deals.filter(x => x.clientId === clientId)) {
    if (d.createdAt) log.push({ id: 'd' + d.id, type: 'note', date: d.createdAt, text: `Demande : ${d.title}` });
  }
  for (const q of data.quotes.filter(x => x.clientId === clientId)) {
    if (q.date) log.push({ id: 'q' + q.id, type: 'email', date: q.date, text: `Devis ${q.number || ''} ${q.status === 'Validé' || q.status === 'Effectué' ? 'validé' : 'envoyé'} : ${q.route || ''}`.replace(/\s+/g, ' ').trim() });
  }
  for (const f of data.flights.filter(x => x.clientId === clientId && x.status === 'Effectué' && x.date <= on)) {
    log.push({ id: 'f' + f.id, type: 'flight', date: f.date, text: `Vol ${f.from} → ${f.to} effectué` });
  }
  return log.filter(a => a.date && day(a.date) <= on).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

// The deal that best describes where a client stands: the newest open one, else the newest.
export function currentDeal(data, clientId, activities) {
  const ds = data.deals.filter(d => d.clientId === clientId && (!activities || activities.includes(d.activity)))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return ds.find(isOpen) || ds[0] || null;
}

export function dealStatus(deal) {
  if (!deal) return null;
  if (deal.lost) return { label: 'Perdue', stage: -1 };
  return { label: ACTIVITIES[deal.activity]?.stages[deal.stage] || '', stage: deal.stage };
}

// One row per client for the directory table, most recent contact first.
export function clientRows(data, activities, on = today()) {
  return data.clients.map(c => {
    const log = activityLog(data, c.id, on);
    const deal = currentDeal(data, c.id, activities);
    return {
      client: c,
      aircraft: preferredAircraft(data, c.id),
      flights: data.flights.filter(f => f.clientId === c.id && f.status === 'Effectué').length,
      last: log[0] || null,
      deal,
      status: dealStatus(deal)
    };
  }).sort((a, b) => String(b.last?.date || b.client.createdAt || '').localeCompare(String(a.last?.date || a.client.createdAt || '')));
}

// Deals closed (last stage reached) in the month of `on`.
export const wonThisMonth = (deals, on = today()) => deals.filter(d => !d.lost && d.stage === WON_STAGE && day(d.closeDate).slice(0, 7) === on.slice(0, 7));

export function initials(name) {
  const w = String(name || '').replace(/^(M\.|Mme|Mlle|Dr|Me|SE)\s+/i, '').split(/[\s-]+/).filter(Boolean);
  return ((w[0]?.[0] || '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() || '?';
}
