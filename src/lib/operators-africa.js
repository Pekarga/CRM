// African operators, built country by country from public sources (December 2026).
// Contacts are only filled when a cited page shows them. "aircraft" lists [typeKey, registration, count, note].
// Coverage is uneven: see COVERAGE_AFRICA for countries where no public source listed operators.

const CHECKED = '2026-12-03';
const op = o => ({
  country: '', city: '', airports: '', aocCountry: '', aocNumber: '', fleet: '', categories: [], specialties: '',
  regions: '', phone: '', email: '', website: '', safety: '', myRating: 0, notes: '', sources: [], aircraft: [],
  checkedOn: CHECKED, seeded: true, ...o
});

const BAN_ZA = { label: 'Business Air News, opérateurs charter basés en Afrique du Sud', url: 'https://www.businessairnews.com/hb_charter.html?country=South+Africa' };
const ZA_NOTE = 'Flotte et contact non publics dans l’annuaire Business Air News (fiche payante) : à compléter auprès de l’opérateur.';
const za = (name, city) => op({ name, country: 'Afrique du Sud', city, regions: 'Afrique australe', notes: ZA_NOTE, sources: [BAN_ZA] });

const WILSON = { label: 'Wilson Airport (Nairobi), compagnies basées', url: 'https://wilsonairport.org/airlines/' };
const KAAO = { label: 'Kenya Association of Air Operators, membres titulaires d’un CTA', url: 'https://kaao.co.ke/members/sector/aoc/' };
const TELQUEL = { label: 'TelQuel, « Jets privés » (août 2017)', url: 'https://telquel.ma/2017/08/24/jets-prives-comment-hommes-femmes-daffaires-senvoient-en-lair_1558623' };
const FE_CAIRO = { label: 'The Flying Engineer, opérateurs charter du Caire', url: 'https://theflyingengineer.com/best-private-jet-charter-companies-in-cairo' };
const EWAYS = { label: 'Eways Aviation, panorama de l’aviation nigériane (2020)', url: 'https://eways-aviation.com/blog/business-to-freight-a-deep-look-at-nigerias-diverse-aviation-landscape' };

export const AFRICA_SEED = [
  // Maroc
  op({
    name: 'Air Ocean Maroc', country: 'Maroc', city: 'Rabat (siège) ; Casablanca', airports: 'GMMN Casablanca Mohammed V, GMME Rabat-Salé',
    fleet: 'King Air 200, Challenger 604, Legacy 600, Hawker 800XP, Hawker 850XP, Learjet 45, Global 5000', categories: ['Turbopropulseur', 'Jet léger supérieur', 'Jet moyen', 'Gros porteur', 'Long-courrier'],
    specialties: 'Affrètement d’affaires, hangar de 4 000 m² à Rabat', regions: 'Maroc, Afrique, Europe', phone: '+212 666 195 713', website: 'https://airocean.ma',
    notes: 'Adresse : 1 rue Maamar Al Battani, Agdal, Rabat. E-mail masqué sur la source : à demander par téléphone.',
    aircraft: [['kingair200', 'CN-TKV', 1, '1981, 5 places'], ['cl604', 'CN-TMG', 1, '2003, 9 places'], ['legacy600', 'CN-TMH', 1, '2003, 13 places'], ['h800xp', 'CN-TMB', 1, '2004'], ['h850xp', 'CN-TKC', 1, '2005, 9 places'], ['lj45', 'CN-TME', 1, '1999, 8 places'], ['global5000', '', 1, 'ajout annoncé en mai 2026']],
    sources: [{ label: 'BizJet Journal, fiche Air Ocean Maroc', url: 'https://bizjetjournal.com/private-jet-operators/air-ocean-maroc' }, { label: 'Business Air News, fiche Air Ocean Maroc', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=151685' }]
  }),
  op({ name: 'Sarah Airways', country: 'Maroc', fleet: 'Cessna Citation 650', categories: ['Jet moyen'], aircraft: [['c650', '', 1]],
    notes: 'Base et contact à compléter.', sources: [{ label: 'L’Economiste, aviation d’affaires au Maroc', url: 'https://redac.leconomiste.com/article/1111459-business-aviation-juicy-business-private-jets-morocco' }] }),
  op({ name: 'Real Fly', country: 'Maroc', fleet: 'Cessna Citation Sovereign', categories: ['Jet moyen'], specialties: 'Filiale du groupe CIMAT', aircraft: [['sovereign', '', 1]],
    notes: 'Source de 2017 : activité actuelle et contact à vérifier.', sources: [TELQUEL] }),
  op({ name: 'Africaplane', country: 'Maroc', fleet: 'Bombardier Challenger 300', categories: ['Jet moyen supérieur'], specialties: 'Lié au groupe SNI (Managem)', aircraft: [['cl300', '', 1]],
    notes: 'Source de 2017 : activité actuelle et contact à vérifier.', sources: [TELQUEL] }),
  op({ name: 'Alfa Air', country: 'Maroc', fleet: '5 appareils en 2017 (types non précisés)',
    notes: 'Source de 2017 : activité actuelle, flotte et contact à vérifier.', sources: [TELQUEL] }),

  // Égypte
  op({
    name: 'Smart Aviation', country: 'Égypte', city: 'Le Caire', airports: 'HECA Le Caire', fleet: '5 Citation Sovereign, King Air 350i (et turbopropulseurs Q400 de ligne)',
    categories: ['Turbopropulseur', 'Jet moyen'], website: 'https://www.smartaviation.com.eg', regions: 'Égypte, Moyen-Orient, Afrique',
    aircraft: [['sovereign', '', 5], ['kingair350', '', 1]], notes: 'Téléphone et e-mail à compléter.',
    sources: [{ label: 'Wikipedia, Smart Aviation Company', url: 'https://en.wikipedia.org/wiki/Smart_Aviation_Company' }, FE_CAIRO]
  }),
  op({ name: 'Cairo Jets', country: 'Égypte', city: 'Le Caire', fleet: 'Citation, Gulfstream G550 (12 appareils détenus ou gérés selon la source)', categories: ['Jet moyen', 'Long-courrier'],
    aircraft: [['g550', '', null]], notes: 'Source secondaire : flotte et contact à confirmer.', sources: [FE_CAIRO] }),
  op({ name: 'Royal Jet Egypt', country: 'Égypte', city: 'Le Caire', fleet: 'Boeing Business Jet, Global 6000', categories: ['Long-courrier'], specialties: 'Partenaire égyptien de Royal Jet (Abou Dhabi)',
    aircraft: [['global6000', '', null]], notes: 'Source secondaire : flotte et contact à confirmer.', sources: [FE_CAIRO] }),

  // Afrique de l'Ouest et centrale
  op({ name: 'McDan Aviation', country: 'Ghana', city: 'Accra', airports: 'DGAA Accra', fleet: 'Challenger 604, King Air B200 (et un hélicoptère EC135)',
    categories: ['Turbopropulseur', 'Gros porteur'], specialties: 'Licence de transport de passagers à la demande (GCAA), terminal privé à Accra', regions: 'Afrique de l’Ouest',
    aircraft: [['cl604', '', 1, 'msn 5319'], ['kingair200', '', 1]], notes: 'Contact à compléter.',
    sources: [{ label: 'ch-aviation, licence de McDan Aviation', url: 'https://www.ch-aviation.com/news/134743-ghanas-mcdan-aviation-obtains-operating-licence' }, { label: 'Black Enterprise, mai 2023', url: 'https://www.blackenterprise.com/ghanaian-ceo-add-two-news-planes-to-africas-first-private-jet-service/' }] }),
  op({ name: 'Heliconia–EAN Aero Nigeria', country: 'Nigeria', aocCountry: 'Nigeria', specialties: 'CTA charter délivré par la NCAA le 1er décembre 2025',
    notes: 'Base, flotte et contact à compléter.', sources: [{ label: 'Nairametrics, 1er déc. 2025', url: 'https://nairametrics.com/2025/12/01/ncaa-approves-heliconia-ean-aero-nigeria-for-charter-flight-operations/' }] }),
  op({ name: '3 Horizons Limited', country: 'Nigeria', aocCountry: 'Nigeria', specialties: 'CTA charter obtenu en 2025',
    notes: 'Base, flotte et contact à compléter.', sources: [{ label: 'Nairametrics, 1er déc. 2025', url: 'https://nairametrics.com/2025/12/01/ncaa-approves-heliconia-ean-aero-nigeria-for-charter-flight-operations/' }] }),
  op({ name: 'ExecuJet Nigeria', country: 'Nigeria', city: 'Lagos', airports: 'DNMM Lagos Murtala Muhammed', specialties: 'Charter, gestion et maintenance (groupe Luxaviation)',
    notes: 'Flotte et contact à compléter.', sources: [{ label: 'BusinessDay, 2019', url: 'https://businessday.ng/exclusives/article/private-jets-charter-operators-gain-from-election-campaigns/' }, EWAYS] }),
  op({ name: 'Dornier Aviation Nigeria', country: 'Nigeria', city: 'Kaduna', fleet: '5 Dornier 328-100 dédiés au charter (2020)', categories: ['Turbopropulseur'],
    aircraft: [['do328', '', 5]], notes: 'Situation de 2020 : à vérifier. Contact à compléter.', sources: [EWAYS] }),
  op({ name: 'ANAP Jets', country: 'Nigeria', fleet: 'Legacy 600 (2020)', categories: ['Gros porteur'], aircraft: [['legacy600', '', 1]],
    notes: 'Situation de 2020 : à vérifier. Contact à compléter.', sources: [EWAYS] }),
  op({ name: 'West Link Airlines', country: 'Nigeria', fleet: 'Challenger 601, Challenger 604 (2020)', categories: ['Gros porteur'], aircraft: [['cl601', '', 1], ['cl604', '', 1]],
    notes: 'Situation de 2020 (audit NCAA en cours à l’époque) : vérifier le CTA avant de réserver.', sources: [EWAYS] }),
  op({ name: 'Transair', country: 'Sénégal', city: 'Dakar', notes: 'Flotte et contact à compléter.', sources: [{ label: 'ch-aviation, fiche Transair', url: 'https://www.ch-aviation.com/airlines/TDK' }] }),
  op({ name: 'Arc en Ciel Aviation', country: 'Sénégal', city: 'Dakar', specialties: 'Évacuation sanitaire', notes: 'Source de 2018 : flotte et contact à compléter.',
    sources: [{ label: 'Business Air News, juillet 2018', url: 'https://www.businessairnews.com/mag_story.html?ident=13849' }] }),
  op({ name: 'Air Affaires Gabon', country: 'Gabon', city: 'Libreville', notes: 'Flotte et contact à compléter.', sources: [{ label: 'ch-aviation, fiche Air Affaires Gabon', url: 'https://www.ch-aviation.com/airlines/AAF' }] }),
  op({ name: 'Bestfly', country: 'Angola', city: 'Luanda', specialties: 'Charter et évacuation sanitaire', notes: 'Source de 2018 : flotte et contact à compléter.',
    sources: [{ label: 'Business Air News, juillet 2018', url: 'https://www.businessairnews.com/mag_story.html?ident=13849' }] }),

  // Kenya
  op({ name: 'Penial Air', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: 'Cessna 208B Grand Caravan (12 places) ; hélicoptères AS350 et Bell 206', categories: ['Turbopropulseur'],
    phone: '+254 718 525743', email: 'info@penialair.co.ke', website: 'https://penialair.com', aircraft: [['caravan', '', 1]], sources: [{ label: 'KAAO, fiche Penial Air', url: 'https://kaao.co.ke/members/penial-air/' }] }),
  op({ name: 'AirTraffic Ltd', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', notes: 'Bimoteurs ; flotte et contact non publics sur la source.', sources: [KAAO, { label: 'Business Air News, fiche AirTraffic', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=141515' }] }),
  op({ name: 'Fly ALS (Aircraft Leasing Services)', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: 'Environ 25 appareils : Caravan, Beechcraft 1900D, Dash 8, Citation', categories: ['Turbopropulseur', 'Jet léger'],
    aircraft: [['caravan', '', null]], notes: 'Contact à compléter.', sources: [WILSON] }),
  op({ name: 'Yellow Wings Air Services', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: '3 Cessna Caravan', categories: ['Turbopropulseur'], regions: 'Kenya, Tanzanie',
    aircraft: [['caravan', '', 3]], notes: 'Contact à compléter.', sources: [WILSON] }),
  op({ name: 'Z. Boskovic Air Charters', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: 'Cessna Grand Caravan, King Air B200', categories: ['Turbopropulseur'],
    aircraft: [['caravan', '', null], ['kingair200', '', null]], notes: 'Contact à compléter.', sources: [WILSON] }),
  op({ name: 'Governors’ Aviation', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: '2 Cessna Grand Caravan', categories: ['Turbopropulseur'], specialties: 'Charters safari',
    aircraft: [['caravan', '', 2]], notes: 'Contact à compléter.', sources: [WILSON, KAAO] }),
  op({ name: 'Phoenix Aviation', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: 'Jets, turbopropulseurs et hélicoptères (détail non publié)', notes: 'Flotte et contact à compléter.', sources: [WILSON] }),
  op({ name: 'Aerosim Private Air', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', specialties: 'Transport VIP et charter', notes: 'Flotte et contact à compléter.', sources: [KAAO] }),
  op({ name: 'Mombasa Air Safari', country: 'Kenya', city: 'Mombasa', fleet: 'Cessna 208B Grand Caravan', categories: ['Turbopropulseur'], specialties: 'Safaris', aircraft: [['caravan', '', null]],
    notes: 'Contact à compléter.', sources: [WILSON] }),
  op({ name: 'Airkenya Express', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: 'Twin Otter, Dash 7', categories: ['Turbopropulseur'], specialties: 'Vols safari réguliers et charters',
    phone: '+254 20 391 6000', email: 'info@airkenya.com', website: 'https://airkenya.com', sources: [{ label: 'Airkenya, services', url: 'https://airkenya.com/our-services/' }, WILSON] }),
  op({ name: 'Renegade Air', country: 'Kenya', city: 'Nairobi', airports: 'HKNW Wilson', fleet: '16 appareils dont ATR (48 places) et ATR 72 cargo', categories: ['Turbopropulseur'],
    specialties: 'Charter et location avec équipage (ACMI)', notes: 'Contact à compléter.', sources: [WILSON] }),

  // Afrique du Sud (annuaire Business Air News ; hélicoptères seuls et compagnies régulières exclus)
  op({ name: 'Fair Aviation', country: 'Afrique du Sud', city: 'Johannesburg', airports: 'FAOR O.R. Tambo', fleet: 'King Air B200GT (8 places)', categories: ['Turbopropulseur'],
    phone: '+27 113 954 552', email: 'flight@fairaviation.co.za', website: 'https://www.fairaviation.co.za', aircraft: [['kingair200', '', 1, 'B200GT, 8 places']],
    sources: [{ label: 'Business Air News, fiche Fair Aviation', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=139399' }] }),
  op({ name: 'Federal Airlines', country: 'Afrique du Sud', city: 'Johannesburg', airports: 'FAOR O.R. Tambo', fleet: '7 Cessna 208B Caravan, 4 Pilatus PC-12, 2 Embraer ERJ-135/145', categories: ['Turbopropulseur', 'Gros porteur'],
    specialties: 'Vols vers les lodges et réserves', phone: '+27 113 959 000', email: 'charters@fedair.com', website: 'https://www.fedair.com',
    aircraft: [['caravan', '', 7], ['pc12', '', 4, 'PC-12/45 et PC-12/47E NG'], ['erj145', '', 2]],
    sources: [{ label: 'Business Air News, fiche Federal Airlines', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=141253' }] }),
  za('ExecuJet South Africa', 'Johannesburg (Lanseria, O.R. Tambo) ; Le Cap'),
  za('Fireblade Aviation', 'Johannesburg (O.R. Tambo)'),
  za('Elite Jet', 'Johannesburg (Lanseria)'),
  za('National Airways Corporation (NAC)', 'Johannesburg ; Le Cap'),
  za('Lanseria Flight Centre', 'Johannesburg (Lanseria)'),
  za('Swift Flite', 'Johannesburg (Lanseria) ; Le Cap'),
  za('Phoebus Apollo Aviation', 'Johannesburg (Rand)'),
  za('Unique Air Charter', 'Johannesburg ; Nelspruit ; Pretoria'),
  za('Pambele Aviation', 'Johannesburg'),
  za('Guardian Air', 'Johannesburg (Lanseria) ; Le Cap'),
  op({ name: 'CFS Aviation Group', country: 'Afrique du Sud', city: 'Johannesburg (Lanseria) ; Le Cap', airports: 'FALA Lanseria, FACT Le Cap', aocCountry: 'Afrique du Sud', aocNumber: 'SACAA.AOC.0215',
    fleet: 'King Air B200 (2), Learjet 45 (2), Learjet 45XR, Nextant 400XT, Citation M2, Pilatus PC-12 (6), PC-24', categories: ['Turbopropulseur', 'Jet léger', 'Jet léger supérieur'],
    specialties: 'Aussi connue sous le nom Comair Flight Services', regions: 'Afrique australe', phone: '+27 115 407 640', email: 'charter@flycfs.com', website: 'https://flycfs.com',
    aircraft: [['kingair200', '', 2], ['lj45', '', 3, 'dont un 45XR'], ['pc12', '', 6, 'PC-12/45, /47E NG et NGX'], ['pc24', '', 1]],
    sources: [{ label: 'Charter Broker, fiche CFS Aviation Group', url: 'https://www.charterbroker.aero/direct_detail.html?id=142205' }, BAN_ZA] }),
  za('Maverick Air Charters', 'Johannesburg (Lanseria) ; Nelspruit ; Pretoria (Wonderboom)'),
  za('Sahara African Aviation', 'Nelspruit (Kruger Mpumalanga)'),
  za('Ultimate Aviation Group', 'Johannesburg ; Maputo ; Juba'),
  op({ ...za('Solenta Aviation', 'Johannesburg'), regions: 'Afrique (bases à Bamako et Cotonou)' }),
  za('Resilience Aviation', 'Johannesburg ; Pretoria'),
  za('Legend Aviation', 'Johannesburg ; Durban'),
  za('Majestic Air Charters', 'Johannesburg (Lanseria) ; Pretoria (Wonderboom)'),
  za('Avex Air Transport', 'Johannesburg'),
  za('Aeronautic Solutions', 'Johannesburg ; Pretoria'),
  za('FlyJetstream Aviation', 'Johannesburg ; Pretoria'),
  za('King Air Charter', 'Johannesburg'),
  za('Zenith Air Charter', 'Johannesburg (Lanseria)'),
  za('OwenAir', 'Johannesburg'),
  za('TAB Charters', 'Johannesburg (Lanseria)'),
  za('African Skies Aviation', 'Johannesburg'),
  za('Air du Cap', 'Durbanville'),
  za('Air-Tec Global', 'Plusieurs bases'),
  za('Bassair Aviation', 'Bloemfontein'),
  za('Berg Flying', 'Durban'),
  za('Cashmere Aviation', 'Kimberley'),
  za('CessZani Aviation', 'Nelspruit'),
  za('Civair Helicopters & Aeroplanes', 'Le Cap'),
  za('General Airways', 'Pretoria'),
  za('HALO Aviation', 'Bloemfontein ; Johannesburg'),
  za('Henley Air', 'Johannesburg ; Victoria Falls'),
  za('KZN Aviation', 'Durban'),
  za('MS Aviation', 'Le Cap'),
  za('Powered Flight Charters', 'Pretoria'),
  za('Richards Bay Air Carriers', 'Richards Bay'),
  za('Safomar Aviation Operations', 'Johannesburg'),
  za('Salus Aviation Africa', 'Pretoria'),
  za('Saphire Blue', 'Nelspruit'),
  za('Skyhorse Aviation', 'Pretoria'),
  za('Sunrise Aviation', 'Nelspruit'),
  za('Walker Flying Service', 'Upington'),
  // Burkina Faso (vérifié le 7 décembre 2026)
  op({
    name: 'Kangala Air Express', country: 'Burkina Faso', city: 'Ouagadougou', airports: 'DFFD Ouagadougou ; BBJ exploité surtout depuis Dubaï',
    fleet: 'Boeing BBJ1 (737-700), Gulfstream IV, Gulfstream IV-SP, Beech 1900D, ATR 72-500 (stocké)',
    categories: ['Turbopropulseur', 'Long-courrier'],
    specialties: 'Code OACI KAE. Affrètement d’affaires et VIP (y compris chefs d’État) après l’arrêt de ses lignes régulières en 2025 ; premier Boeing 737 immatriculé au Burkina Faso (juillet 2026). Appel d’offres en cours pour un cargo gros porteur (B767, A330 ou équivalent).',
    regions: 'Afrique de l’Ouest, Moyen-Orient',
    aircraft: [
      ['bbj', 'XT-AKD', 1, 'msn 29024, 1998, 12 sièges (dernière config. connue), basé surtout à Dubaï'],
      ['g450', 'XT-KMA', 1, 'Gulfstream IV, msn 1021'],
      ['g450', 'XT-ABD', 1, 'Gulfstream IV-SP, msn 1237, livré en février 2025'],
      ['b1900d', '', 1],
      ['atr72', '', 1, 'ATR 72-500 en stockage longue durée, remise en service prévue']
    ],
    notes: 'Aussi appelée Kangala Air. Téléphone, e-mail et site non trouvés dans des sources publiques : à compléter auprès de l’opérateur.',
    checkedOn: '2026-12-07',
    sources: [
      { label: 'ch-aviation, « Kangala Air Express adds BBJ1 as Burkina Faso’s first B737 » (juillet 2026)', url: 'https://www.ch-aviation.com/news/169427-kangala-air-express-adds-bbj1-as-burkina-fasos-first-b737' },
      { label: 'ch-aviation, « Burkina Faso’s Kangala Air pivots to business aviation » (mars 2025)', url: 'https://www.ch-aviation.com/news/151849-burkina-fasos-kangala-air-pivots-to-business-aviation' }
    ]
  }),
  op({
    name: 'Air Burkina', country: 'Burkina Faso', city: 'Ouagadougou', airports: 'DFFD Ouagadougou', aocCountry: 'Burkina Faso',
    fleet: '2 Embraer 190 (104 sièges : 12 affaires, 92 économie)', categories: ['Gros porteur'],
    specialties: 'Compagnie nationale (codes 2J / VBW), propose l’affrètement (page « Charter » de son site). Utile pour les vols de groupe et délégations.',
    regions: 'Afrique de l’Ouest et centrale', phone: '+226 71 85 49 00', email: 'nkargougou@airburkina.bf', website: 'https://air-burkina.com',
    aircraft: [['e190', '', 2, '104 sièges (12 affaires, 92 économie)']],
    notes: 'Contact affrètement publié sur la page Charter : +226 71 85 49 00 et +226 25 49 23 38. Fret : +226 25 30 58 69, fret@airburkina.bf.',
    checkedOn: '2026-12-07',
    sources: [
      { label: 'Air Burkina, page Charter (contacts)', url: 'https://air-burkina.com/en/products-and-services/charter' },
      { label: 'Air Burkina, page Fret (contacts)', url: 'https://air-burkina.com/en/products-and-services/freight-services' },
      { label: 'Wikipedia, Air Burkina (flotte, oct. 2025)', url: 'https://en.wikipedia.org/wiki/Air_Burkina' }
    ]
  }),
  op({
    name: 'Liz Aviation', country: 'Burkina Faso', city: 'Ouagadougou', airports: 'DFFD Ouagadougou',
    fleet: 'ATR 72-600 (70 sièges), 4 appareils annoncés en juin 2024', categories: ['Turbopropulseur'],
    specialties: 'Codes L0 / LAZ, compagnie du groupe EBOMAF (lancée en avril 2023). Lignes intérieures et régionales (Bobo-Dioulasso, Lomé–Niamtougou) ; affrètement à demander.',
    regions: 'Burkina Faso, Togo, Afrique de l’Ouest',
    aircraft: [['atr72', 'XT-LIZ', 4, 'ATR 72-600, 70 sièges ; autres immatriculations à compléter']],
    notes: 'ch-aviation la présente comme « Togo’s Liz Aviation » : pays du certificat (CTA) à confirmer. Téléphone, e-mail et site non trouvés dans des sources publiques : à compléter.',
    checkedOn: '2026-12-07',
    sources: [
      { label: 'ch-aviation, « Togo’s Liz Aviation makes Burkinabe debut »', url: 'https://www.ch-aviation.com/news/127172-togos-liz-aviation-makes-burkinabe-debut' },
      { label: 'Billionaires.Africa, flotte portée à quatre appareils (juin 2024)', url: 'https://www.billionaires.africa/2024/06/06/burkinabe-tycoon-mahamadou-bonkoungou-expands-commercial-airline-fleet-to-four-aircrafts/' },
      { label: 'Wikipedia, compagnies aériennes du Burkina Faso', url: 'https://en.wikipedia.org/wiki/List_of_airlines_of_Burkina_Faso' }
    ]
  }),
];

export const COVERAGE_AFRICA = {
  covered: ['Afrique du Sud', 'Kenya', 'Maroc', 'Égypte', 'Nigeria', 'Ghana', 'Sénégal', 'Gabon', 'Angola', 'Djibouti', 'Burkina Faso'],
  thin: ['Algérie', 'Tunisie', 'Libye', 'Éthiopie', 'Tanzanie', 'Ouganda', 'Rwanda', 'Côte d’Ivoire', 'Cameroun', 'RD Congo', 'Congo', 'Mali', 'Niger', 'Togo', 'Bénin', 'Guinée', 'Tchad', 'Guinée équatoriale', 'Mozambique', 'Namibie', 'Botswana', 'Zambie', 'Zimbabwe', 'Madagascar', 'Maurice', 'Soudan']
};
