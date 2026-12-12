// FBO update of 12 December 2026: the FBO networks' own location pages (Jet Aviation, ExecuJet / Luxaviation,
// Jetex) with the phone and e-mail they publish, plus fee grids that airports publish by aircraft weight (MTOW),
// used by the automatic quote estimate (lib/estimate.js → airportFees).
//
// feeGrid = { currency, basis, bands: [[max tonnes (exclusive), amount], ...], paxFee, validFrom, note }
//   amount: what one turnaround (arrival + departure) costs for an aircraft up to that weight, excluding VAT.
//   paxFee: per passenger and per movement, when published.

const CHECKED = '2026-12-12';
const fbo = f => ({
  network: '', airport: '', airportName: '', city: '', country: '', address: '', phone: '', email: '', website: '',
  hours: '', services: '', fees: '', myRating: 0, notes: '', sources: [], checkedOn: CHECKED, seeded: true, ...f
});
const JA = { label: 'Jet Aviation, liste des sites (12 déc. 2026)', url: 'https://www.jetaviation.com/locations/' };
const ja = (name, airport, airportName, city, country, phone, extra = {}) => fbo({ name: `Jet Aviation ${name}`, network: 'Jet Aviation', airport, airportName, city, country, phone,
  website: 'https://www.jetaviation.com/locations/', services: 'FBO', notes: 'E-mail : passer par le formulaire « Ground Handling Request » du site.', sources: [JA], ...extra });
const lux = slug => ({ label: 'Luxaviation / ExecuJet, fiche du site', url: `https://www.luxaviation.com/location/${slug}/` });
const jetex = slug => ({ label: 'Jetex, fiche du FBO', url: `https://www.jetex.com/network/${slug}/` });
const jx = (city, slug, airport, airportName, country, phone, email, extra = {}) => fbo({ name: `Jetex ${city}`, network: 'Jetex', airport, airportName, city, country, phone, email,
  hours: '24 h/24', website: `https://www.jetex.com/network/${slug}/`, services: 'FBO, assistance au sol, carburant, permis, salon', sources: [jetex(slug)], ...extra });

export const FBO_NEW = [
  // Moyen-Orient
  jx('Dubaï', 'dubai-uae', 'OMDW / DWC', 'Dubaï Al Maktoum', 'Émirats arabes unis', '+971 4 212 4900', 'fbo-dwc@jetex.com', { notes: 'Autre numéro : +971 4 212 4950. Siège mondial de Jetex.' }),
  jx('Abou Dhabi', 'abu-dhabi-uae', 'OMAD / AZI', 'Al Bateen Executive', 'Émirats arabes unis', '+971 2 508 4000', 'fbo-azi@jetex.com', { address: 'Al Muntazah, zone 1, aéroport Al Bateen', notes: 'Portable : +971 54 583 1000.' }),
  jx('Mascate', 'muscat-oman', 'OOMS / MCT', 'Mascate', 'Oman', '+968 2435 6060', 'fbo-mct@jetex.com', { hours: '', notes: 'Portable : +968 9130 0323. Horaires non précisés.' }),
  fbo({ name: 'ExecuJet Dubaï (DXB)', network: 'Luxaviation / ExecuJet', airport: 'OMDB / DXB', airportName: 'Dubaï International', city: 'Dubaï', country: 'Émirats arabes unis',
    address: 'Dubai Airport Free Zone, PO Box 32072', hours: '8 h à minuit, nuit sur demande', phone: '+971 4 601 6363', email: 'fbo.omdb@execujet-me.com', services: 'FBO, affrètement, maintenance', sources: [lux('dubai-international-airport')] }),
  fbo({ name: 'ExecuJet Dubaï (DWC)', network: 'Luxaviation / ExecuJet', airport: 'OMDW / DWC', airportName: 'Dubaï Al Maktoum', city: 'Dubaï', country: 'Émirats arabes unis',
    hours: '24 h/24', phone: '+971 4 601 6453', email: 'fbo.omdb@execujet-me.com', services: 'FBO, affrètement', sources: [lux('dubai-al-maktoum-international-airport')] }),
  ja('Dubaï DXB', 'OMDB / DXB', 'Dubaï International', 'Dubaï', 'Émirats arabes unis', '+971 4 207 3411', { services: 'FBO, maintenance, gestion et affrètement' }),
  ja('Dubaï DWC', 'OMDW / DWC', 'Dubaï Al Maktoum', 'Dubaï', 'Émirats arabes unis', '+971 56 174 3146', { services: 'FBO, maintenance' }),
  ja('Riyad', 'OERK / RUH', 'King Khalid', 'Riyad', 'Arabie saoudite', '+966 11 221 4200'),
  ja('Djeddah', 'OEJN / JED', 'King Abdulaziz', 'Djeddah', 'Arabie saoudite', '+966 12 272 4555', { services: 'FBO, maintenance' }),
  ja('Médine', 'OEMA / MED', 'Prince Mohammad bin Abdulaziz', 'Médine', 'Arabie saoudite', '+966 50 016 9446'),
  fbo({ name: 'Royal Jet FBO Abou Dhabi', network: 'Royal Jet', airport: 'OMAA / AUH', airportName: 'Abou Dhabi International', city: 'Abou Dhabi', country: 'Émirats arabes unis',
    phone: '+971 2 5051 500', email: 'fboauh@royaljetgroup.com', website: 'https://www.royaljetgroup.com', services: 'FBO et salon VIP',
    notes: 'Salon VIP : viploungecs@royaljetgroup.com.', sources: [{ label: 'Royal Jet, contact', url: 'https://www.royaljetgroup.com/contact/' }] }),

  // Afrique
  jx('Casablanca', 'casablanca-morocco', 'GMMN / CMN', 'Mohammed V', 'Maroc', '+212 66 620 6561', 'fbo-cmn@jetex.com', { notes: 'Autre numéro : +212 66 620 6568.' }),
  jx('Rabat', 'rabat-morocco', 'GMME / RBA', 'Rabat-Salé', 'Maroc', '+212 66 620 6563', 'fbo-rba@jetex.com'),
  jx('Agadir', 'agadir-morocco', 'GMAD / AGA', 'Agadir Al Massira', 'Maroc', '+212 697 384 395', 'fbo-aga@jetex.com'),
  fbo({ name: 'Jetex Dakhla', network: 'Jetex', airport: 'GMMH / VIL', airportName: 'Dakhla', city: 'Dakhla', country: 'Maroc', address: 'Aéroport de Dakhla, BP 130',
    phone: '+212 666 206 569', website: 'https://www.jetex.com/network/dakhla-morocco/', services: 'Salon, douane, assistance au sol, carburant, traiteur, hôtels équipage',
    notes: 'E-mail à demander via le site.', sources: [{ label: 'Aviapages, Jetex Dakhla', url: 'https://aviapages.com/fbo/jetex-dakhla' }] }),
  fbo({ name: 'ExecuJet Le Cap', network: 'Luxaviation / ExecuJet', airport: 'FACT / CPT', airportName: 'Le Cap', city: 'Le Cap', country: 'Afrique du Sud', address: 'Tower Road, Cape Town International Airport, 7525',
    phone: '+27 21 934 5764', email: 'fbo.fact@execujet.com', notes: 'Astreinte et hors horaires : +27 82 902 3719.', services: 'FBO, affrètement', sources: [lux('cape-town')] }),
  fbo({ name: 'ExecuJet Seychelles', network: 'Luxaviation / ExecuJet', airport: 'FSIA / SEZ', airportName: 'Seychelles International', city: 'Mahé', country: 'Seychelles', address: 'Pointe Larue, Mahé',
    hours: '24 h/24', phone: '+248 2 598 545', email: 'fbo.fsia@execujet.com', notes: 'Autre numéro (24 h/24) : +248 2 614 615.', services: 'FBO, accueil VVIP', sources: [lux('seychelles')] }),

  // Europe
  fbo({ name: 'ExecuJet Bruxelles', network: 'Luxaviation / ExecuJet', airport: 'EBBR / BRU', airportName: 'Bruxelles-National', city: 'Zaventem', country: 'Belgique', address: 'Bâtiment 28, B-1930 Zaventem',
    hours: 'Semaine 7 h à 22 h ; week-end et fériés 8 h 30 à 17 h 30', phone: '+32 2 720 58 80', email: 'hostess.belgium@execujet.com', services: 'FBO, affrètement', sources: [lux('brussels')] }),
  fbo({ name: 'ExecuJet Munich', network: 'Luxaviation / ExecuJet', airport: 'EDDM / MUC', airportName: 'Munich', city: 'Munich', country: 'Allemagne', address: 'General Aviation Terminal, 85356 Munich-Airport',
    phone: '+49 89 975 95800', email: 'fbo.eddm@execujet.eu', services: 'FBO', sources: [lux('munich')] }),
  fbo({ name: 'ExecuJet Barcelone', network: 'Luxaviation / ExecuJet', airport: 'LEBL / BCN', airportName: 'Barcelone-El Prat', city: 'Barcelone', country: 'Espagne', address: 'Terminal Corporativa, 08820 El Prat de Llobregat',
    phone: '+34 93 298 33 73', email: 'fbo.lebl@execujet.eu', services: 'FBO, affrètement', sources: [lux('barcelona')] }),
  fbo({ name: 'ExecuJet Istanbul (Sabiha Gökçen)', network: 'Luxaviation / ExecuJet', airport: 'LTFJ / SAW', airportName: 'Sabiha Gökçen', city: 'Istanbul', country: 'Turquie', address: 'A53, PO 34912, Kurtköy',
    hours: '24 h/24', phone: '+90 216 588 06 10', email: 'sawops@bilenair.com.tr', notes: 'En partenariat avec Bilen Air Service. 24 h/24 : +90 530 963 55 11.', services: 'FBO', sources: [lux('sabiha-gokcen-international')] }),
  jx('Rome Ciampino', 'rome-italy', 'LIRA / CIA', 'Rome Ciampino', 'Italie', '+39 06 8760 8223', 'fbo-cia@jetex.com', { city: 'Rome', notes: 'Portable : +39 371 392 6615.' }),
  ja('Genève', 'LSGG / GVA', 'Genève', 'Genève', 'Suisse', '+41 58 158 1811', { services: 'FBO, maintenance' }),
  ja('Zurich', 'LSZH / ZRH', 'Zurich', 'Zurich', 'Suisse', '+41 58 158 8466', { services: 'FBO, gestion et affrètement' }),
  ja('Vienne', 'LOWW / VIE', 'Vienne-Schwechat', 'Vienne', 'Autriche', '+43 17 0073 5609', { services: 'FBO, maintenance' }),
  ja('Amsterdam', 'EHAM / AMS', 'Amsterdam-Schiphol', 'Amsterdam', 'Pays-Bas', '+31 20 226 0150'),
  ja('Rotterdam', 'EHRD / RTM', 'Rotterdam La Haye', 'Rotterdam', 'Pays-Bas', '+31 10 298 4949'),
  ja('Düsseldorf', 'EDDL / DUS', 'Düsseldorf', 'Düsseldorf', 'Allemagne', '+49 211 421 7062'),
  fbo({ name: 'Aéroport de Biarritz (aviation d’affaires)', network: 'Aéroport de Biarritz Pays basque', airport: 'LFBZ / BIQ', airportName: 'Biarritz Pays basque', city: 'Biarritz', country: 'France',
    website: 'https://biarritz.aeroport.fr', services: 'Assistance obligatoire, atterrissage, stationnement',
    fees: 'Forfait non basé HT (atterrissage et stationnement + balisage et passagers) : 2 à 4 t : 236,11 € ; 6 à 8 t : 443,30 € ; 10 à 12 t : 750,15 € ; 16 à 18 t : 1 056,21 € ; 22 à 38 t : 1 947,50 € ; 38 à 50 t : 2 388,25 €. Stationnement au-delà de la 1re heure : 0,40 €/t/h (nov.-mars), 1,41 €/t/h (avr.-oct.).',
    notes: 'Tarifs publics à partir du 1er avril 2026. Téléphone et e-mail à compléter.',
    feeGrid: { currency: 'EUR', basis: 'forfait non basé (atterrissage, stationnement, balisage et passagers), HT', validFrom: '2026-04-01',
      bands: [[2, 86.62], [4, 236.11], [6, 379.82], [8, 443.30], [10, 721.17], [12, 750.15], [14, 775.81], [16, 803.16], [18, 1056.21], [20, 1073.47], [22, 1405.45], [38, 1947.50], [50, 2388.25], [100, 2931.50], [9999, 5022.50]], paxFee: null },
    sources: [{ label: 'Aéroport de Biarritz, tarifs publics 2026', url: 'https://biarritz.aeroport.fr/wp-content/uploads/2026/06/tarifs-public-2026-env4.pdf' }] }),

  // Amériques
  ja('Teterboro', 'KTEB / TEB', 'Teterboro', 'New York (Teterboro)', 'États-Unis', '+1 201 462 4000', { services: 'FBO, gestion et affrètement (affrètement : +1 201 462 4100)' }),
  ja('Van Nuys', 'KVNY / VNY', 'Van Nuys', 'Los Angeles (Van Nuys)', 'États-Unis', '+1 818 722 5103'),
  ja('Miami Opa-locka', 'KOPF / OPF', 'Miami-Opa Locka Executive', 'Miami', 'États-Unis', '+1 305 677 9956', { services: 'FBO, gestion et affrètement' }),
  ja('Palm Beach', 'KPBI / PBI', 'Palm Beach International', 'Palm Beach', 'États-Unis', '+1 561 233 7200'),
  ja('Boston', 'KBED / BED', 'Hanscom Field', 'Boston (Bedford)', 'États-Unis', '+1 781 274 0030'),
  ja('Dallas', 'KDAL / DAL', 'Dallas Love Field', 'Dallas', 'États-Unis', '+1 214 350 8523'),
  ja('Houston', 'KHOU / HOU', 'Houston Hobby', 'Houston', 'États-Unis', '+1 713 358 9100'),
  ja('Scottsdale', 'KSDL / SCF', 'Scottsdale', 'Scottsdale', 'États-Unis', '+1 480 866 8270'),
  ja('San Juan', 'TJSJ / SJU', 'Luis Muñoz Marín', 'San Juan', 'Porto Rico', '+1 787 791 7005'),
  jx('Miami', 'miami-usa', 'KOPF / OPF', 'Miami-Opa Locka Executive', 'États-Unis', '+1 305 306 4000', 'a-team@jetex.com'),
  jx('Toluca', 'toluca-mexico', 'MMTO / TLC', 'Toluca (Mexico)', 'Mexique', '+52 722 273 3391', 'fbo-tlc@jetex.com'),
  jx('São Paulo', 'sao-paulo-brazil', 'SBGR / GRU', 'Guarulhos', 'Brésil', '+55 11 97274 0933', 'brazil@jetex.com'),
  fbo({ name: 'ExecuJet Monterrey', network: 'Luxaviation / ExecuJet', airport: 'MMAN / NTR', airportName: 'Del Norte', city: 'Monterrey', country: 'Mexique',
    phone: '+52 81 8342 7020', email: 'adn.fbo@execujetmexico.com', notes: '24 h/24 : +52 81 1500 9576.', services: 'FBO, affrètement', sources: [lux('monterrey')] })
];

// Fee grids and contacts for FBOs already in the directory (matched by name).
export const FBO_UPDATES = [
  { name: 'Jetex Marrakech', phone: '+212 66 620 6562', email: 'fbo-rak@jetex.com', notes: '', sources: [jetex('marrakech-morocco')] },
  { name: 'Jetex Abidjan', phone: '+225 8989 8080', email: 'fbo-abj@jetex.com', hours: '24 h/24', website: 'https://www.jetex.com/network/abidjan-ivory-coast/', notes: '', sources: [jetex('abidjan-ivory-coast')] },
  { name: 'Jetex Le Bourget', phone: '+33 1 7437 2522', email: 'fbo-lbg@jetex.com', hours: '24 h/24', website: 'https://www.jetex.com/network/paris-france/', notes: '', sources: [jetex('paris-france')] },
  { name: 'Jet Aviation Paris', phone: '+33 1 84 87 03 00', notes: '', sources: [JA] },
  { name: 'ExecuJet Johannesburg', address: 'Entrance 1, Lanseria International Airport, 1748', phone: '+27 11 516 2300', email: 'fbo.fala@execujet.co.za', notes: 'Astreinte et hors horaires : +27 82 889 3445.', sources: [lux('johannesburg')] },
  { name: 'BSCA Business Aviation (terminal aviation générale)',
    feeGrid: { currency: 'EUR', basis: 'assistance de base par rotation, HT', validFrom: '2023-01-01', paxFee: 10.07,
      bands: [[3, 128.31], [6, 384.93], [10, 429.26], [13, 478.24], [15, 548.24], [20, 620.56], [24, 691.72], [34, 890.01], [44, 1260.95], [49, 1332.11], [75, 2002.83]],
      note: 'Redevance passager : 10,07 € par passager à l’arrivée et au départ.' } },
  { name: 'Aéroport Dole-Jura (assistance en escale)',
    feeGrid: { currency: 'EUR', basis: 'assistance par rotation, HT', validFrom: '2025-01-01', paxFee: null,
      bands: [[5, 55], [7, 110], [10, 158], [17, 183], [25, 364], [45, 550]] } }
];

export function applyFboUpdates(seed, updates = FBO_UPDATES) {
  const norm = s => String(s || '').trim().toLowerCase();
  const byName = new Map(updates.map(u => [norm(u.name), u]));
  return seed.map(f => {
    const u = byName.get(norm(f.name));
    if (!u) return f;
    const known = new Set((f.sources || []).map(s => s.url));
    return { ...f, ...u, checkedOn: CHECKED, sources: [...(f.sources || []), ...(u.sources || []).filter(s => !known.has(s.url))] };
  });
}
