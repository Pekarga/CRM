// Flight request typed by the broker on the Devis screen: checks the form and turns it into
// a client (found or new) and a deal. No UI code here, so it can be tested on its own.

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const digits = s => String(s || '').replace(/[^\d]/g, '');

export const EMPTY_REQUEST = { trip: 'oneway', from: '', to: '', date: '', returnDate: '', legs: [], pax: '1', wifi: false, lav: false, catering: false, civility: '', name: '', email: '', phone: '', details: '' };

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
    legs.forEach((l, i) => {
      if (!legFrom(f, i).trim()) e['legFrom' + i] = 'Indiquez le départ.';
      if (!String(l.to).trim()) e['leg' + i] = 'Indiquez la destination.';
      if (!(legPax(f, i) >= 1)) e['legPax' + i] = 'Au moins 1 passager.';
    });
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

// Departure of extra leg i of a multi-destination trip: what the broker typed, else the
// destination of the previous leg (prefilled, but each leg can start somewhere else).
export function legFrom(f, i) {
  const legs = f.legs || [];
  const prev = i ? legs[i - 1]?.to : f.to;
  return String(legs[i]?.from ?? '').trim() || String(prev ?? '');
}

// Passengers on extra leg i: what the broker typed, else the previous leg's number.
export function legPax(f, i) {
  const own = Number(f.legs?.[i]?.pax);
  if (f.legs?.[i]?.pax != null && String(f.legs[i].pax).trim() !== '' && own >= 0) return own;
  return i ? legPax(f, i - 1) : Number(f.pax) || 0;
}

// Most passengers on board on any leg: the aircraft must seat them all.
export function maxPax(f) {
  const base = Number(f.pax) || 0;
  return f.trip === 'multi' ? Math.max(base, ...(f.legs || []).map((_, i) => legPax(f, i))) : base;
}

// Every leg of the request as { from, to, date, pax }, the first one included.
export function allLegs(f) {
  const pax = Number(f.pax) || 0;
  const first = { from: f.from, to: f.to, date: f.date || '', pax };
  if (f.trip === 'return') return [first, { from: f.to, to: f.from, date: f.returnDate || '', pax }];
  if (f.trip !== 'multi') return [first];
  return [first, ...(f.legs || []).map((l, i) => ({ from: legFrom(f, i), to: l.to, date: l.date || '', pax: legPax(f, i) }))];
}

export function routeTitle(f, dep, arr) {
  const a = place(f.from, dep), b = place(f.to, arr);
  const more = f.trip === 'multi'
    ? (f.legs || []).map((l, i) => {
      const prev = i ? f.legs[i - 1].to : f.to, from = legFrom(f, i);
      return (place(from) === place(prev) ? '' : ' / ' + place(from)) + ' – ' + place(l.to);
    }).join('')
    : f.trip === 'return' ? ' – ' + a : '';
  return `${a} – ${b}${more}, ${maxPax(f) || 1} pax`;
}

// One line per leg for notes and e-mails: "Paris → Genève, le 10/01/2027".
export function legLines(f, label = x => x) {
  const short = t => label(String(t ?? '').split(/[,(]/)[0].trim());
  return allLegs({ ...f, trip: 'multi' }).map(l => `${short(l.from)} → ${short(l.to)}${l.date ? ', le ' + dmy(l.date) : ''}${l.pax ? ', ' + l.pax + ' pax' : ''}`);
}

// { client, isNew, deal }: the client to save (only missing contact fields are filled on an
// existing one) and the broker deal to create at the first stage.
// Every client of the directory for the « Nom du client » list, A to Z, narrowed by what is
// typed (name, contact, e-mail or phone; accents and case ignored).
export function clientOptions(clients, q = '') {
  const words = fold(q).split(/\s+/).filter(Boolean), tel = digits(q);
  return [...(clients || [])].filter(c => c && String(c.name || '').trim())
    .filter(c => {
      if (!words.length) return true;
      const hay = fold([c.name, c.contactName, c.email, c.company].filter(Boolean).join(' '));
      return words.every(w => hay.includes(w)) || (tel.length >= 3 && digits(c.phone).includes(tel));
    })
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr', { sensitivity: 'base' }));
}

// Request form after picking a client: name, e-mail, phone and civility come from the file.
export function fillFromClient(f, c) {
  return { ...f, name: c.name || '', email: c.email || '', phone: c.phone || '', civility: c.civility || f.civility || '' };
}

// { client, isNew }: the client to save for this request. An existing one only gets its
// missing contact fields; a new one is created with what was typed. null without a name.
export function requestClient(f, clients, id = () => crypto.randomUUID()) {
  const found = findClient(clients, f);
  const email = String(f.email || '').trim(), phone = String(f.phone || '').trim();
  if (!found && !String(f.name || '').trim()) return null;
  const client = found
    ? { id: found.id, ...(!found.email && email ? { email } : {}), ...(!found.phone && phone ? { phone } : {}), ...(f.civility && found.civility !== f.civility ? { civility: f.civility } : {}) }
    : { id: id(), name: String(f.name).trim(), type: 'Particulier', email, phone, ...(f.civility ? { civility: f.civility } : {}) };
  return { client, isNew: !found };
}

export function buildRequest(f, clients, { dep, arr, currency = 'EUR', id = () => crypto.randomUUID() } = {}) {
  const { client, isNew } = requestClient(f, clients, id);
  const found = !isNew;
  const lines = [
    f.trip === 'return' ? `Aller-retour${f.returnDate ? ', retour le ' + dmy(f.returnDate) : ''}.`
      : f.trip === 'multi' ? 'Multi-destinations :\n' + legLines(f).map(l => '- ' + l).join('\n') : 'Aller simple.',
    [f.wifi && 'Wi-Fi', f.lav && 'toilettes fermées', f.catering && 'catering'].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()),
    String(f.details || '').trim()
  ].filter(Boolean);
  const deal = {
    id: id(), activity: 'broker', stage: 0, lost: false, clientId: client.id, amount: 0, currency,
    title: routeTitle(f, dep, arr), closeDate: f.date || '', trip: f.trip, returnDate: f.trip === 'return' ? f.returnDate || '' : '',
    legs: f.trip === 'multi' ? (f.legs || []).map((l, i) => ({ from: legFrom(f, i), to: l.to, date: l.date || '', pax: legPax(f, i) })) : [],
    from: f.from, to: f.to, pax: maxPax(f) || 1, note: lines.join('\n')
  };
  return { client, isNew: !found, deal };
}
