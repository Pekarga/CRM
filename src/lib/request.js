// Flight request typed by the broker on the Devis screen: checks the form and turns it into
// a client (found or new) and a deal. No UI code here, so it can be tested on its own.

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const digits = s => String(s || '').replace(/[^\d]/g, '');

export const EMPTY_REQUEST = { trip: 'oneway', from: '', to: '', date: '', returnDate: '', legs: [], pax: '1', wifi: false, lav: false, catering: false, name: '', email: '', phone: '', details: '' };

// Error messages keyed by field; empty object when the request can be saved.
export function validateRequest(f) {
  const e = {};
  if (!String(f.from).trim()) e.from = 'Indiquez le départ.';
  if (!String(f.to).trim()) e.to = 'Indiquez la destination.';
  if (!String(f.name).trim()) e.name = 'Indiquez le nom du client.';
  if (!String(f.email).trim() && !String(f.phone).trim()) e.contact = 'Indiquez au moins un e-mail ou un téléphone.';
  else if (String(f.email).trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.email).trim())) e.email = 'E-mail invalide.';
  if (!(Number(f.pax) >= 1)) e.pax = 'Au moins 1 passager.';
  if (f.trip === 'multi') {
    const legs = f.legs || [];
    if (!legs.length) e.legs = 'Ajoutez au moins une autre destination.';
    legs.forEach((l, i) => { if (!String(l.to).trim()) e['leg' + i] = 'Indiquez la destination.'; });
    let prev = f.date;
    legs.forEach((l, i) => { if (prev && l.date && l.date < prev) e['legDate' + i] = 'Date avant l’étape précédente.'; if (l.date) prev = l.date; });
  }
  if (f.trip === 'return' && f.date && f.returnDate && f.returnDate < f.date) e.returnDate = 'Le retour doit suivre l’aller.';
  return e;
}

// Existing client with the same e-mail, phone or name (in that order).
export function findClient(clients, f) {
  const mail = fold(f.email), tel = digits(f.phone), name = fold(f.name);
  return (mail && clients.find(c => fold(c.email) === mail))
    || (tel.length >= 6 && clients.find(c => digits(c.phone) && (digits(c.phone).endsWith(tel.slice(-9)) || tel.endsWith(digits(c.phone).slice(-9)))))
    || (name && clients.find(c => fold(c.name) === name || fold(c.contactName) === name))
    || null;
}

// Short place name for titles: the broker's own words ("Genève (LSGG)" → "Genève"), or the
// airport's city when only a code was typed ("LFPB" → "Paris").
const place = (text, airport) => {
  const typed = String(text).split(/[,(]/)[0].trim();
  return airport && /^[A-Za-z0-9]{3,4}$/.test(typed) ? (airport.city || airport.name) : typed;
};

const dmy = d => d ? d.split('-').reverse().join('/') : '';

export function routeTitle(f, dep, arr) {
  const a = place(f.from, dep), b = place(f.to, arr);
  const more = f.trip === 'multi' ? (f.legs || []).map(l => ' – ' + place(l.to)).join('') : f.trip === 'return' ? ' – ' + a : '';
  return `${a} – ${b}${more}, ${Number(f.pax) || 1} pax`;
}

// One line per leg for notes and e-mails: "Paris → Genève, le 10/01/2027".
export function legLines(f, label = x => x) {
  const pts = [f.from, f.to, ...(f.legs || []).map(l => l.to)].map(t => label(String(t).split(/[,(]/)[0].trim()));
  const dates = [f.date, ...(f.legs || []).map(l => l.date)];
  return pts.slice(1).map((b, i) => `${pts[i]} → ${b}${dates[i] ? ', le ' + dmy(dates[i]) : ''}`);
}

// { client, isNew, deal }: the client to save (only missing contact fields are filled on an
// existing one) and the broker deal to create at the first stage.
export function buildRequest(f, clients, { dep, arr, currency = 'EUR', id = () => crypto.randomUUID() } = {}) {
  const found = findClient(clients, f);
  const email = String(f.email).trim(), phone = String(f.phone).trim();
  const client = found
    ? { id: found.id, ...(!found.email && email ? { email } : {}), ...(!found.phone && phone ? { phone } : {}) }
    : { id: id(), name: String(f.name).trim(), type: 'Particulier', email, phone };
  const lines = [
    f.trip === 'return' ? `Aller-retour${f.returnDate ? ', retour le ' + dmy(f.returnDate) : ''}.`
      : f.trip === 'multi' ? 'Multi-destinations :\n' + legLines(f).map(l => '- ' + l).join('\n') : 'Aller simple.',
    [f.wifi && 'Wi-Fi', f.lav && 'toilettes fermées', f.catering && 'catering'].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()),
    String(f.details || '').trim()
  ].filter(Boolean);
  const deal = {
    id: id(), activity: 'broker', stage: 0, lost: false, clientId: client.id, amount: 0, currency,
    title: routeTitle(f, dep, arr), closeDate: f.date || '', trip: f.trip, returnDate: f.trip === 'return' ? f.returnDate || '' : '',
    legs: f.trip === 'multi' ? (f.legs || []).map(l => ({ to: l.to, date: l.date || '' })) : [],
    from: f.from, to: f.to, pax: Number(f.pax) || 1, note: lines.join('\n')
  };
  return { client, isNew: !found, deal };
}
