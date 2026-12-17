// Example data, dated relative to today, so a new user can explore every screen.
import { addDays, today, DEFAULT_QUOTE_LINES } from './domain.js';

export function buildSample(settings, operators = []) {
  const t = today();
  const d = n => addDays(t, n);
  const id = () => crypto.randomUUID();
  const now = new Date().toISOString();
  const stamp = o => ({ ...o, id: o.id || id(), createdAt: o.createdAt || now });

  const clientRows = [
    ['Groupe Valmont', 'Société', 'Paris', 'Claire Valmont', 'Directrice générale', -150],
    ['Helvetia Partners', 'Société', 'Genève', 'Marc Keller', 'Associé', -120],
    ['Laurent Dubreuil', 'Particulier', 'Lyon', 'Laurent Dubreuil', '', -60],
    ['SkyLink Brokers', 'Broker partenaire', 'Londres', 'James Holt', 'Charter manager', -300],
    ['Maison Ardent', 'Société', 'Paris', 'Inès Ardent', 'Office manager', -40],
    ['Famille Benali', 'Particulier', 'Casablanca', 'Youssef Benali', '', -25],
    ['Nordfjord Capital', 'Société', 'Oslo', 'Erik Lund', 'CFO', -200],
    ['Atelier Mercier', 'Société', 'Bordeaux', 'Paul Mercier', 'Gérant', -90],
    ['Sahel Mining Group', 'Société', 'Dakar', 'Aminata Sow', 'Directrice administrative', -15],
    ['Riviera Events', 'Société', 'Nice', 'Léa Rossi', 'Event manager', -180]
  ];
  const clients = clientRows.map(r => stamp({ name: r[0], type: r[1], city: r[2], contactName: r[3], contactRole: r[4], phone: '+33 1 55 50 12 34', email: r[3].toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').replace(' ', '.') + '@exemple.com', notes: '', createdAt: new Date(Date.parse(t) + r[5] * 864e5).toISOString() }));
  const C = name => clients.find(c => c.name === name).id;
  // A few quick-log entries so the overview's activity log has something to show.
  const at = (n, h) => new Date(Date.parse(d(n) + 'T00:00:00Z') + h * 36e5).toISOString();
  const logFor = (name, entries) => { const c = clients.find(x => x.name === name); c.activity = entries.map(([type, n, h, text]) => ({ id: id(), type, date: at(n, h), text })); };
  logFor('Nordfjord Capital', [['call', 0, 10.25, 'Paris – New York : devis rediscuté, attend la validation du CFO.'], ['email', -1, 15, 'Devis révisé envoyé pour une tournée européenne multi-étapes.'], ['note', -20, 9, "Préfère l'équipage habituel du Global 6000."]]);
  logFor('Groupe Valmont', [['meeting', -2, 11, 'Point contrat cadre Paris – Genève.'], ['call', -6, 16, 'Confirme le vol pour Farnborough.']]);
  clients.find(x => x.name === 'Nordfjord Capital').notes = 'Catering : cuisine norvégienne, vins fins. Discrétion demandée.';
  logFor('Helvetia Partners', [['email', -1, 9.5, 'Demande de comparatif Global 6000 / Falcon 7X.']]);

  const aircraft = [
    ['F-HVLM', 'Cessna Citation XLS+', 9, 2016, 'Exploité'],
    ['F-HADK', 'Embraer Phenom 300E', 7, 2020, 'Exploité'],
    ['F-HCLG', 'Bombardier Challenger 350', 9, 2018, 'Partenaire'],
    ['F-HGLX', 'Bombardier Global 6000', 13, 2015, 'Partenaire'],
    ['F-HFAL', 'Dassault Falcon 2000LX', 10, 2012, 'À vendre', 9800000, 'USD'],
    ['F-HPCN', 'Pilatus PC-12 NGX', 8, 2021, 'À vendre', 4650000, 'EUR']
  ].map(r => stamp({ registration: r[0], type: r[1], seats: r[2], year: r[3], status: r[4], askingPrice: r[5] || '', currency: r[6] || 'EUR', base: 'Paris Le Bourget' }));
  const A = reg => aircraft.find(a => a.registration === reg).id;

  const crew = [
    ['Karim Haddad', 'Commandant de bord', 'Citation XLS+, Phenom 300', 6420, 160, 17],
    ['Thomas Roux', 'Commandant de bord', 'Phenom 300', 4870, 25, 74],
    ['Marc Lefèvre', 'Commandant de bord', 'Citation XLS+', 8100, 270, 180],
    ['Julie Marchand', 'Copilote', 'Citation XLS+', 2150, 270, 128],
    ['Awa Diallo', 'Copilote', 'Phenom 300, Citation XLS+', 1830, 110, 46],
    ['Sofia Benali', 'Personnel de cabine', 'CCA, sécurité cabine', '', 300, 220]
  ].map(r => stamp({ name: r[0], role: r[1], qualifications: r[2], totalHours: r[3], licenceExpiry: d(r[4]), medicalExpiry: d(r[5]), phone: '', notes: '' }));
  const K = name => crew.find(c => c.name === name).id;

  const flights = [
    // A month of Paris – Dakar rotations, which brings two crew members close to the 28-day limit.
    ...Array.from({ length: 14 }, (_, i) => [-26 + i * 2, '07:30', i % 2 ? 'GOBD' : 'LFPB', i % 2 ? 'LFPB' : 'GOBD', 'Sahel Mining Group', 'F-HADK', ['Thomas Roux', 'Awa Diallo'], 6.2, 'Effectué']),
    [-4, '10:00', 'LFLL', 'LFPB', 'Laurent Dubreuil', 'F-HVLM', ['Karim Haddad', 'Julie Marchand'], 1.2, 'Effectué'],
    [2, '09:30', 'LFPB', 'EGLF', 'Groupe Valmont', 'F-HADK', ['Karim Haddad', 'Julie Marchand'], 1.3, 'Planifié'],
    [4, '14:00', 'LFMN', 'LSGG', 'Helvetia Partners', 'F-HVLM', ['Karim Haddad', 'Julie Marchand', 'Sofia Benali'], 1.1, 'Planifié'],
    [5, '08:15', 'LFPB', 'LIML', 'Maison Ardent', 'F-HVLM', ['Marc Lefèvre', 'Julie Marchand', 'Sofia Benali'], 1.4, 'Planifié'],
    [8, '07:45', 'LFPB', 'LSGG', 'Groupe Valmont', 'F-HADK', ['Marc Lefèvre', 'Awa Diallo'], 1.1, 'Planifié'],
    [12, '10:30', 'LFPB', 'KTEB', 'Nordfjord Capital', 'F-HGLX', [], 8.2, 'Planifié']
  ].map(r => stamp({ date: d(r[0]), time: r[1], from: r[2], to: r[3], clientId: C(r[4]), aircraftId: A(r[5]), crewIds: r[6].map(K), blockHours: r[7], passengers: 4, status: r[8], notes: '' }));

  const deals = [
    ['broker', 0, 'Paris – Mykonos, 6 pax', 'Riviera Events', 38500, 'EUR', 15, 'Veut un appareil avec galley chaud.'],
    ['broker', 0, 'Genève – Dubaï A/R', 'Helvetia Partners', 96000, 'EUR', 19, 'Comparer Global 6000 et Falcon 7X.'],
    ['broker', 1, 'Londres – Courchevel', 'SkyLink Brokers', 14200, 'EUR', 9, 'Piste courte : PC-12 ou Phenom.'],
    ['broker', 1, 'Nice – Marrakech', 'Famille Benali', 21800, 'EUR', 17, 'Retour flexible.'],
    ['broker', 2, 'Paris – New York', 'Nordfjord Capital', 112000, 'USD', 12, 'Devis envoyé, relancer jeudi.'],
    ['broker', 3, 'Lyon – Ibiza', 'Laurent Dubreuil', 16400, 'EUR', 6, 'Acompte reçu.'],
    ['broker', 4, 'Oslo – Paris', 'Nordfjord Capital', 23900, 'EUR', -5, ''],
    ['operator', 0, 'Bordeaux – Londres', 'Atelier Mercier', 9800, 'EUR', 13, 'Aller simple, 3 pax.'],
    ['operator', 1, 'Paris – Genève A/R', 'Groupe Valmont', 18600, 'EUR', 8, 'Contrat cadre en discussion.'],
    ['operator', 1, 'Dakar – Bamako A/R', 'Sahel Mining Group', 14500000, 'XOF', 16, 'Rotation mensuelle possible.'],
    ['operator', 2, 'Paris – Milan', 'Maison Ardent', 11200, 'EUR', 5, 'Fashion week, 5 pax.'],
    ['operator', 3, 'Paris – Londres', 'Groupe Valmont', 8900, 'EUR', 2, 'Équipage confirmé.'],
    ['operator', 4, 'Paris – Dakar', 'Sahel Mining Group', 31000000, 'XOF', -9, ''],
    ['sale', 0, 'Achat jet midsize', 'Maison Ardent', 7500000, 'EUR', 118, 'Budget 6 à 8 M€, 8 places minimum.'],
    ['sale', 1, 'Falcon 2000LX F-HFAL', 'Helvetia Partners', 9800000, 'USD', 59, 'Offre à 9,4 M$ reçue.'],
    ['sale', 2, 'PC-12 NGX F-HPCN', 'Famille Benali', 4650000, 'EUR', 27, 'Inspection pré-achat à Bâle.'],
    ['sale', 3, 'Phenom 100EV', 'Atelier Mercier', 3100000, 'EUR', 11, 'Commission 2 %.']
  ].map((r, i) => stamp({ activity: r[0], stage: r[1], title: r[2], clientId: C(r[3]), amount: r[4], currency: r[5], closeDate: d(r[6]), note: r[7], lost: false, createdAt: d(-(1 + (i * 7) % 40)) + 'T09:00:00.000Z' }));

  const year = t.slice(0, 4);
  let qn = 0, fn = 0;
  const quoteFor = (title, status) => {
    const deal = deals.find(x => x.title === title);
    qn++;
    return stamp({ number: `D-${year}-${String(qn).padStart(4, '0')}`, dealId: deal.id, clientId: deal.clientId, date: d(-3), validityDays: 7, currency: deal.currency, route: deal.title, aircraftLabel: 'Citation XLS+ ou équivalent', flightDate: deal.closeDate, passengers: 6, status, lines: DEFAULT_QUOTE_LINES.map(([label, share]) => ({ label, amount: Math.round(deal.amount * share) })) });
  };
  const quotes = [quoteFor('Paris – New York', 'Envoyé'), quoteFor('Paris – Milan', 'Validé'), quoteFor('Lyon – Ibiza', 'Effectué')];

  const invoices = [
    ['Nordfjord Capital', 23900, 'EUR', -5, 25, null],
    ['Laurent Dubreuil', 5200, 'EUR', -4, 26, null],
    ['Groupe Valmont', 17800, 'EUR', -44, -14, null],
    ['Riviera Events', 31400, 'EUR', -100, -70, null],
    ['Sahel Mining Group', 31000000, 'XOF', -9, 21, null],
    ['Helvetia Partners', 42600, 'EUR', -48, -18, -20],
    ['SkyLink Brokers', 12900, 'EUR', -58, -28, -30],
    ['Maison Ardent', 9600, 'EUR', -64, -34, -33],
    ['Atelier Mercier', 62000, 'EUR', -82, -52, -55],
    ['Groupe Valmont', 28400, 'EUR', -112, -82, -80],
    ['Helvetia Partners', 51800, 'EUR', -140, -110, -108],
    ['Nordfjord Capital', 74300, 'USD', -170, -140, -135]
  ].map(r => { fn++; return stamp({ number: `F-${year}-${String(fn).padStart(4, '0')}`, clientId: C(r[0]), amount: r[1], currency: r[2], issueDate: d(r[3]), dueDate: d(r[4]), paidDate: r[5] == null ? '' : d(r[5]), label: 'Vol affrété' }); });

  return {
    version: 1,
    settings: { ...settings, counters: { quote: qn, invoice: fn } },
    clients, operators, aircraft, crew, flights, deals, quotes, invoices
  };
}
