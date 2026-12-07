// Business rules shared by every screen. No UI code here, so it can be tested on its own.

export const ACTIVITIES = {
  broker: { label: 'Broker', stages: ['Demande', "Recherche d'appareil", 'Devis envoyé', 'Confirmé', 'Vol effectué'] },
  operator: { label: 'Opérateur', stages: ['Demande', 'Devis envoyé', 'Confirmé', 'Vol planifié', 'Vol effectué'] },
  sale: { label: "Vente d'appareils", stages: ['Qualification', 'Offre', 'Inspection', 'Contrat signé', 'Vente conclue'] }
};
export const WON_STAGE = 4;
export const STAGE_PROBABILITY = [10, 30, 55, 85, 100];

export const CURRENCIES = {
  EUR: { label: 'Euro', symbol: '€' },
  USD: { label: 'Dollar US', symbol: '$' },
  XOF: { label: 'Franc CFA', symbol: 'FCFA' }
};
// 1 EUR = 655,957 FCFA is a fixed legal parity; the dollar rate is editable in Settings.
export const XOF_PER_EUR = 655.957;

export const CLIENT_TYPES = ['Société', 'Particulier', 'Broker partenaire'];
export const AIRCRAFT_STATUS = ['Exploité', 'Partenaire', 'À vendre', 'Vendu'];
export const CREW_ROLES = ['Commandant de bord', 'Copilote', 'Personnel de cabine'];
export const FLIGHT_STATUS = ['Planifié', 'Effectué', 'Annulé'];
export const FTL_LIMIT_28D = 100; // flight hours in any 28 consecutive days (EU ORO.FTL.210)

export function convert(amount, from, to, rates) {
  const n = Number(amount) || 0;
  if (from === to) return n;
  const r = { ...rates, EUR: 1, XOF: XOF_PER_EUR };
  return (n / r[from]) * r[to];
}

const nf = (x, d) => x.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });

export function formatMoney(amount, currency, { compact = false } = {}) {
  const x = Number(amount) || 0;
  const u = CURRENCIES[currency]?.symbol ?? currency;
  const sep = currency === 'XOF' ? ' ' : '';
  if (compact && Math.abs(x) >= 1e9) return `${nf(x / 1e9, 2)} Md ${u}`;
  if (compact && Math.abs(x) >= 1e6) return `${nf(x / 1e6, 2)} M${sep}${u}`;
  return `${nf(Math.round(x), 0)} ${u}`;
}

export const today = () => new Date().toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function formatDate(iso, withYear = false) {
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', withYear ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
}

export function invoiceStatus(inv, on = today()) {
  if (inv.paidDate) return 'Payée';
  if (inv.dueDate && inv.dueDate < on) return 'En retard';
  return 'À venir';
}

export function invoiceAgeBucket(inv, on = today()) {
  const age = daysBetween(inv.issueDate || on, on);
  if (age <= 30) return 0;
  if (age <= 60) return 1;
  if (age <= 90) return 2;
  return 3;
}

export function dealProbability(deal) {
  if (deal.lost) return 0;
  return deal.probability ?? STAGE_PROBABILITY[deal.stage] ?? 0;
}

export const isOpen = deal => !deal.lost && deal.stage < WON_STAGE;

// Flight hours a crew member logged over the 28 days ending on `on` (flights not cancelled).
export function crewHours28(crewId, flights, on = today()) {
  const from = addDays(on, -27);
  return flights
    .filter(f => f.status !== 'Annulé' && (f.crewIds || []).includes(crewId) && f.date >= from && f.date <= on)
    .reduce((s, f) => s + (Number(f.blockHours) || 0), 0);
}

// Licence or medical expiring within `days`, or hours close to the 28-day limit.
export function crewAlerts(crew, flights, on = today(), days = 30) {
  const out = [];
  for (const c of crew) {
    for (const [key, label] of [['licenceExpiry', 'Licence / qualification'], ['medicalExpiry', 'Visite médicale']]) {
      if (!c[key]) continue;
      const left = daysBetween(on, c[key]);
      if (left < 0) out.push({ crewId: c.id, name: c.name, label: `${label} expirée`, date: c[key], level: 'critical' });
      else if (left <= days) out.push({ crewId: c.id, name: c.name, label: `${label} à renouveler`, date: c[key], left, level: 'warning' });
    }
    const h = crewHours28(c.id, flights, on);
    if (h >= FTL_LIMIT_28D * 0.85) out.push({ crewId: c.id, name: c.name, label: `${h.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h sur 28 jours (limite ${FTL_LIMIT_28D} h)`, hours: h, level: h >= FTL_LIMIT_28D ? 'critical' : 'warning' });
  }
  return out.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
}

// A crew member already assigned on that date, or an aircraft already flying that day.
export function flightConflicts(flight, flights) {
  const same = flights.filter(f => f.id !== flight.id && f.date === flight.date && f.status !== 'Annulé');
  const crew = (flight.crewIds || []).filter(id => same.some(f => (f.crewIds || []).includes(id)));
  const aircraft = flight.aircraftId && same.some(f => f.aircraftId === flight.aircraftId);
  return { crew, aircraft: !!aircraft };
}

// Visa lines (one per country) and paid options of a quote. Quotes from 0.10.0 had a single
// « visa » block: it is read as one visa line.
export function quoteVisas(q) {
  if (Array.isArray(q.visas)) return q.visas;
  return q.visa?.on ? [{ country: q.visa.fr || '', en: q.visa.en || '', cost: q.visa.amount || '' }] : [];
}
export const quoteOptions = q => Array.isArray(q.options) ? q.options : [];
const sumCost = list => list.reduce((s, x) => s + (Number(x.cost) || 0), 0);
export const quoteLinesTotal = q => (q.lines || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);

// All-in price: quote lines (the flight) + visas + options + the broker's commission.
export function quoteTotal(q) {
  return quoteLinesTotal(q) + sumCost(quoteVisas(q)) + sumCost(quoteOptions(q)) + (Number(q.commission) || 0);
}

// What the broker books as revenue (ABDEL, 0.13.0: « comptabiliser que les commissions »):
// the commission only. The flight, visas and options are paid on to the operator or supplier.
export function quoteRevenue(q) {
  return Number(q.commission) || 0;
}

// Commission part of an invoice: the only amount booked in the accounts.
export const invoiceCommission = i => Number(i.commission) || 0;

export const DEFAULT_QUOTE_LINES = [
  ["Mise à disposition de l'appareil et équipage", 0.82],
  ['Redevances aéroport et assistance au sol', 0.09],
  ['Taxes passagers', 0.05],
  ['Restauration à bord', 0.04]
];

export function monthKeys(n, on = today()) {
  const d = new Date(on.slice(0, 7) + '-01T00:00:00Z');
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(m.toISOString().slice(0, 7));
  }
  return out;
}
export const monthLabel = key => new Date(key + '-15T00:00:00Z').toLocaleDateString('fr-FR', { month: 'short' });

// Smallest "round" chart step (1, 2, 2.5 or 5 × 10^n) that is at least x.
export function niceStep(x) {
  const p = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 2.5, 5, 10].map(m => m * p).find(v => v >= x);
}
