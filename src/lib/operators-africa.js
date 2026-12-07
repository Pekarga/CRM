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

const BAN_AFRICA_NOTE = 'Flotte et contact réservés aux abonnés de l’annuaire Business Air News : à compléter auprès de l’opérateur.';
const ban = (name, country, city, recnum) => op({ name, country, city, notes: BAN_AFRICA_NOTE, checkedOn: '2026-12-07',
  sources: [{ label: `Business Air News, fiche ${name}`, url: `https://www.businessairnews.com/hb_charterpage.html?recnum=${recnum}` }] });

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
  // Afrique : fiches détaillées (vérifiées le 7 décembre 2026)
  op({
    name: 'Max’air', country: 'Côte d’Ivoire', city: 'Abidjan', airports: 'DIAP Abidjan Félix-Houphouët-Boigny', aocCountry: 'Côte d’Ivoire', aocNumber: '003/2019/PEA/ANAC/DC',
    fleet: '1 Beechcraft King Air B200 (7 passagers, aussi fret)', categories: ['Turbopropulseur'], specialties: 'Groupe IAS (International Aircraft Services)',
    phone: '+225 27 21 58 01 65', email: 'maxair@iasgroup.aero', website: 'https://www.maxairaviation.com', aircraft: [['kingair200', '', 1, '7 passagers']],
    checkedOn: '2026-12-07', sources: [{ label: 'Business Air News, fiche Max’air', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=145178' }]
  }),
  op({
    name: 'Sahel Aviation Service', country: 'Mali', city: 'Bamako', airports: 'GABS Bamako-Sénou', aocCountry: 'Mali', aocNumber: 'ML-001',
    fleet: '4 Beechcraft 1900C (15 pax), 5 Beechcraft 1900D (19 pax, aussi fret), 1 Embraer ERJ-145 (49 pax)', categories: ['Turbopropulseur', 'Gros porteur'],
    phone: '+223 91 83 98 91', email: 'director.general@sahelaviation.com', website: 'https://www.sahelaviationservice.com',
    aircraft: [['b1900d', '', 4, 'Beechcraft 1900C, 15 passagers'], ['b1900d', '', 5, '19 passagers'], ['erj145', '', 1, '49 passagers']],
    checkedOn: '2026-12-07', sources: [{ label: 'Business Air News, fiche Sahel Aviation Service', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=142826' }]
  }),
  op({
    name: 'Tamara Niger Aviation', country: 'Niger', city: 'Niamey', airports: 'DRRN Niamey Diori-Hamani', aocCountry: 'Niger', aocNumber: '004/2018/ANAC/DG/DNSV',
    fleet: '3 Beechcraft 1900D (19 passagers), évacuation sanitaire', categories: ['Turbopropulseur'], specialties: 'Charter passagers et évacuation sanitaire',
    phone: '+227 96 96 15 97', email: 'info@tamaranigeraviation.com', website: 'https://www.tamaranigeraviation.com', aircraft: [['b1900d', '', 3, '19 passagers']],
    checkedOn: '2026-12-07', sources: [{ label: 'Business Air News, fiche Tamara Niger Aviation', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=141220' }]
  }),
  op({
    name: 'Faso Aircraft Services', country: 'Burkina Faso', city: 'Ouagadougou', airports: 'DFFD Ouagadougou', aocCountry: 'Burkina Faso', aocNumber: '001/2019/PEA/ANAC/DG',
    fleet: '3 hélicoptères Airbus AS365 N3 (11 passagers)', specialties: 'Hélicoptères : transport, évacuation sanitaire, offshore, travail aérien. Groupe IAS (International Aircraft Services).',
    phone: '+226 77 00 00 10', email: 'info@ias-helico.com', website: 'https://aviation-fas.com',
    checkedOn: '2026-12-07', sources: [{ label: 'Business Air News, fiche Faso Aircraft Services', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=172813' }]
  }),
  op({
    name: 'Equaflight', country: 'Congo', city: 'Pointe-Noire', airports: 'FCPP Pointe-Noire',
    fleet: 'Falcon 900 (« 900X » selon la source), Beechcraft 1900C, Embraer ERJ-135 (flotte 2019)', categories: ['Turbopropulseur', 'Long-courrier', 'Gros porteur'],
    specialties: 'Charter d’affaires sous la marque Equajet ; groupe Regourd Aviation (Amelia). Certifiée IOSA.', regions: 'Afrique centrale', website: 'https://www.equaflight.com',
    aircraft: [['f900ex', '', 1, '« Falcon 900X » selon la source, version exacte à confirmer'], ['b1900d', '', 1, 'Beechcraft 1900C, 19 places'], ['erj145', '', 1, 'ERJ-135, 37 places']],
    notes: 'Flotte datée de 2019 et compagnie inscrite sur la liste noire de l’UE (comme toutes les compagnies du Congo) : à vérifier. Téléphone et e-mail à compléter.',
    checkedOn: '2026-12-07', sources: [{ label: 'Wikipedia, Equaflight', url: 'https://en.wikipedia.org/wiki/Equaflight' }]
  }),
  op({
    name: 'Cronos Airlines', country: 'Guinée équatoriale', city: 'Malabo', airports: 'FGSL Malabo',
    fleet: '1 Embraer ERJ-145MP, 1 Embraer 175 (août 2025)', categories: ['Gros porteur'], specialties: 'Passagers et fret ; aussi présente à Johannesburg selon Business Air News', website: 'https://cronosair.com/en/',
    aircraft: [['erj145', '', 1, 'ERJ-145MP']], notes: 'Interdite de vol dans l’UE. Téléphone et e-mail à compléter.',
    checkedOn: '2026-12-07', sources: [{ label: 'Wikipedia, Cronos Airlines', url: 'https://en.wikipedia.org/wiki/Cronos_Airlines' }, { label: 'Business Air News, fiche Cronos Airlines', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=146639' }]
  }),
  op({
    name: 'Naweza Airways', country: 'RD Congo', city: 'Kinshasa', airports: 'FZAA Kinshasa N’Djili', fleet: 'Cessna 550 Citation Bravo', categories: ['Jet léger'],
    aircraft: [['citation2', '9S-PFJ', 1, 'Citation Bravo (550), msn 550-1092, arrivé en juin 2024']],
    notes: 'Premier appareil reçu en 2024. Contact à compléter.', checkedOn: '2026-12-07',
    sources: [{ label: 'ch-aviation, « DR Congo’s Naweza Airways adds first aircraft, a C550 » (juillet 2024)', url: 'https://ch-aviation.com/news/142558-dr-congos-naweza-airways-adds-first-aircraft-a-c550' }]
  }),
  op({
    name: 'Westair Aviation', country: 'Namibie', city: 'Windhoek', airports: 'FYWE Windhoek Eros',
    fleet: 'Plus de 30 appareils Embraer, Beechcraft et Cessna, dont des ERJ-145 et ERJ-135 ; Reims-Cessna F406', categories: ['Turbopropulseur', 'Gros porteur'],
    specialties: 'Depuis 1967 ; maison mère de FlyNamibia ; affrètement, industrie minière et pétrolière', regions: 'Afrique australe',
    phone: '+264 83 937 8247', email: 'reservations@westair.com.na', website: 'https://www.westair.com.na', aircraft: [['erj145', '', null, 'ERJ-145 et ERJ-135']],
    notes: 'Adresse : PO Box 407, Aviation Road, Eros Airport, Windhoek. Accueil : reception@westair.com.na.', checkedOn: '2026-12-07',
    sources: [{ label: 'Westair Aviation, page Contact', url: 'https://www.westair.com.na/contact/' }, { label: 'Wikipedia, Westair Aviation', url: 'https://en.wikipedia.org/wiki/Westair_Aviation' }]
  }),
  op({
    name: 'Executive Air', country: 'Zimbabwe', city: 'Harare', airports: 'FVRG Harare', aocCountry: 'Zimbabwe', aocNumber: '177/20',
    fleet: 'Cessna 206, Cessna 208 Grand Caravan (12 places), Beechcraft King Air 200 (8 places)', categories: ['Turbopropulseur'],
    specialties: 'Charter passagers et fret, évacuation sanitaire (avec CIMAS et EMRAS), école de pilotage', regions: 'Zimbabwe, Zambie, Mozambique, Afrique du Sud, Botswana, Namibie',
    phone: '+263 8677 007 547', website: 'https://www.execair.co.zw', aircraft: [['caravan', '', null], ['kingair200', '', null, '8 places']],
    notes: 'Évacuations d’urgence : +263 772 472 593. E-mail via le formulaire de devis du site.', checkedOn: '2026-12-07',
    sources: [{ label: 'Executive Air, site officiel', url: 'https://www.execair.co.zw/' }]
  }),
  op({
    name: 'Flightlink', country: 'Tanzanie', city: 'Dar es Salaam ; Nairobi', airports: 'HTDA Dar es Salaam, HKNW Nairobi Wilson',
    specialties: 'Vols réguliers et affrètement privé (Tanzanie, Kenya, Zanzibar)', regions: 'Afrique de l’Est',
    phone: '+255 750 017 230', email: 'centralreservations@flightlink.co.tz', website: 'https://flightlink.co.tz',
    notes: 'Kenya : reservations.kenya@flightlink.co.tz, +254 207 903 652. WhatsApp : +255 794 938 635. Flotte à compléter.', checkedOn: '2026-12-07',
    sources: [{ label: 'Flightlink, page Contact', url: 'https://flightlink.co.tz/contact' }, { label: 'Business Air News, fiche Flightlink', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=141177' }]
  }),
  op({
    name: 'Kampala Executive Aviation', country: 'Ouganda', city: 'Kampala', airports: 'Aérodrome de Kajjansi',
    fleet: 'Beechcraft 1900D, Cessna 208 Caravan EX, Cessna 210, Cessna 206, Diamond DA42 ; hélicoptères Bell 412 et AS350 B3+', categories: ['Turbopropulseur'],
    aircraft: [['b1900d', '', 1], ['caravan', '', 1, 'Caravan EX']], notes: 'Téléphone et e-mail à compléter.', checkedOn: '2026-12-07',
    sources: [{ label: 'The Flying Engineer, fiche Kampala Executive Aviation', url: 'https://theflyingengineer.com/listing/kampala-executive-aviation/' }, { label: 'Business Air News, fiche KEA', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=142696' }]
  }),
  op({
    name: 'Royal Air Charters', country: 'Zambie', city: 'Lusaka', airports: 'FLKK Lusaka',
    fleet: 'Embraer E145 (9J-TST), 2 Embraer 120 Brasilia, Cessna 208B Grand Caravan, Beechcraft King Air 350 (2019)', categories: ['Turbopropulseur', 'Gros porteur'],
    aircraft: [['erj145', '9J-TST', 1], ['caravan', '', 1], ['kingair350', '', 1]], notes: 'Flotte datée de 2019 : à vérifier. Contact à compléter.', checkedOn: '2026-12-07',
    sources: [{ label: 'ch-aviation, « Zambia’s Royal Air Charters details E145 plans » (2019)', url: 'https://www.ch-aviation.com/news/82233-zambias-royal-air-charters-details-e145-plans' }, { label: 'Business Air News, fiche Royal Air Charters', url: 'https://www.businessairnews.com/hb_charterpage.html?recnum=140232' }]
  }),

  // Pays complétés le 7 décembre 2026 à partir de l’annuaire charter Business Air News (nom et base publics ;
  // flotte et contacts réservés aux abonnés : à compléter auprès de l’opérateur).
  // Algérie
  ban('Air Express Algeria', 'Algérie', 'Hassi Messaoud', 140119),
  ban('Star Aviation Algeria', 'Algérie', 'Hassi Messaoud', 140120),
  ban('Tassili Travail Aérien', 'Algérie', 'Alger', 171441),
  // Bénin
  ban('Benin Airlines', 'Bénin', 'Cotonou', 171442),
  // Botswana
  ban('Air Botswana', 'Botswana', 'Gaborone', 131331),
  ban('Flying Mission Services', 'Botswana', 'Gaborone', 141271),
  ban('Kalahari Air Services', 'Botswana', 'Gaborone', 141261),
  ban('Mack Air', 'Botswana', 'Maun', 141264),
  ban('Major Blue Air', 'Botswana', 'Gaborone ; Maun', 141285),
  ban('Moremi Air Services', 'Botswana', 'Maun', 146646),
  ban('Safari Air Botswana', 'Botswana', 'Maun', 168879),
  // République centrafricaine
  ban('Via Air', 'République centrafricaine', 'Bangui', 168170),
  // Tchad
  ban('Avmax (Tchad)', 'Tchad', 'N’Djamena', 151069),
  // Éthiopie
  ban('Abyssinian Flight Services', 'Éthiopie', 'Addis-Abeba', 139401),
  ban('Aquarius Aviation', 'Éthiopie', 'Addis-Abeba', 147447),
  ban('East African Aviation', 'Éthiopie', 'Addis-Abeba', 151484),
  ban('Ethiopian Airlines (affrètement)', 'Éthiopie', 'Addis-Abeba', 171136),
  ban('National Airways', 'Éthiopie', 'Addis-Abeba', 147653),
  ban('Trans Nation Airways', 'Éthiopie', 'Addis-Abeba', 141293),
  ban('Zemen Flying Service', 'Éthiopie', 'Addis-Abeba', 147651),
  // Côte d’Ivoire
  ban('International Aircraft Services', 'Côte d’Ivoire', 'Abidjan', 140058),
  // Lesotho
  ban('MGC Aviation', 'Lesotho', 'Maseru', 171443),
  // Liberia
  ban('Liberty Aviation Group / Liberty Airlines', 'Liberia', 'Monrovia', 148271),
  // Libye
  ban('Air Libya', 'Libye', 'Benghazi', 170458),
  ban('Hala Air', 'Libye', 'Tripoli', 171447),
  ban('Libyan Air Ambulance', 'Libye', 'Tripoli', 167387),
  ban('United Aviation', 'Libye', 'Tripoli', 139602),
  // Madagascar
  ban('Aeromarine', 'Madagascar', 'Antananarivo', 141267),
  ban('G.S. Aviation', 'Madagascar', 'Antananarivo', 139410),
  ban('HFF Travel Airways', 'Madagascar', 'Antananarivo', 170330),
  ban('Madagascar Trans Air', 'Madagascar', 'Antananarivo', 147662),
  ban('Trans Ocean Airways', 'Madagascar', 'Antananarivo', 141295),
  // Malawi
  ban('Zebu Air', 'Malawi', 'Lilongwe', 174110),
  // Mali
  ban('Malian Aero Company', 'Mali', 'Bamako', 141269),
  // Mauritanie
  ban('Class Aviation', 'Mauritanie', 'Nouakchott', 166644),
  ban('Global Aviation', 'Mauritanie', 'Nouakchott', 166613),
  // Namibie
  ban('Bay Air Aviation', 'Namibie', 'Windhoek ; Walvis Bay ; Tsumeb', 156720),
  ban('Desert Air', 'Namibie', 'Windhoek', 140060),
  ban('Expedite Aviation', 'Namibie', 'Swakopmund ; Tsumeb', 147705),
  ban('Namibia Aviation Services', 'Namibie', 'Windhoek', 172243),
  ban('Scenic Air', 'Namibie', 'Windhoek', 146009),
  ban('Soaring Safaris', 'Namibie', 'Windhoek', 143353),
  // Rwanda
  ban('Akagera Aviation', 'Rwanda', 'Kigali', 140330),
  // Seychelles
  ban('Air Seychelles', 'Seychelles', 'Mahé', 132394),
  ban('Islands Development Company', 'Seychelles', 'Mahé', 163375),
  ban('Zil Air', 'Seychelles', 'Mahé', 140039),
  // Somalie
  ban('Premier Airlines', 'Somalie', 'Mogadiscio ; Nairobi ; Juba', 169588),
  ban('Starsky Aviation', 'Somalie', 'Mogadiscio', 172798),
  // Soudan
  ban('Badr Airlines', 'Soudan', 'Port-Soudan', 131511),
  ban('Blue Bird Aviation', 'Soudan', 'Khartoum', 151238),
  // Tanzanie
  ban('Air Excel', 'Tanzanie', 'Arusha', 140088),
  ban('Air Tanzania', 'Tanzanie', 'Dar es Salaam', 170620),
  ban('Arusha Medivac', 'Tanzanie', 'Arusha', 159940),
  ban('As Salaam Air', 'Tanzanie', 'Zanzibar', 140870),
  ban('Auric Air Services', 'Tanzanie', 'Arusha ; Dar es Salaam ; Mwanza', 140875),
  ban('Coastal Aviation', 'Tanzanie', 'Arusha ; Dar es Salaam', 141252),
  ban('Fly Safari Air Link', 'Tanzanie', 'Dar es Salaam', 141265),
  ban('Fly Zanzibar', 'Tanzanie', 'Zanzibar', 170618),
  ban('Grumeti Air', 'Tanzanie', 'Arusha', 159941),
  ban('Kili Medair Aviation', 'Tanzanie', 'Kilimandjaro', 168253),
  ban('Miracle Air', 'Tanzanie', 'Arusha', 170600),
  ban('My Fly Aviation', 'Tanzanie', 'Zanzibar', 170296),
  ban('Precision Air Services', 'Tanzanie', '', 168250),
  ban('Regional Air Services', 'Tanzanie', 'Arusha', 132055),
  ban('Safari Plus', 'Tanzanie', 'Dar es Salaam', 141214),
  ban('Shine Aviation', 'Tanzanie', '', 159945),
  ban('Tanzanair', 'Tanzanie', 'Dar es Salaam', 139404),
  ban('Tropical Air (Zanzibar)', 'Tanzanie', 'Arusha', 141260),
  ban('Unity Air', 'Tanzanie', 'Zanzibar', 170621),
  ban('Zantas Air Services', 'Tanzanie', 'Arusha', 139405),
  // Tunisie
  ban('Tunisair Express', 'Tunisie', 'Tunis', 171790),
  ban('Tunisavia', 'Tunisie', 'Tunis ; Sfax', 141258),
  // Ouganda
  ban('Aerolink Uganda', 'Ouganda', 'Kampala', 159523),
  ban('Air Serv', 'Ouganda', 'Kampala ; Juba', 139400),
  ban('Asante Aviation', 'Ouganda', 'Kampala', 151488),
  ban('BAR Aviation', 'Ouganda', 'Kampala', 162672),
  ban('Eagle Air', 'Ouganda', 'Kampala ; Arua', 131754),
  ban('Kush Air', 'Ouganda', 'Kampala', 170884),
  // Zambie
  ban('Ngwazi Air Charters', 'Zambie', 'Lusaka ; Ndola', 146908),
  ban('ProCharter Zambia', 'Zambie', 'Lusaka', 140122),
  ban('Proflight Zambia', 'Zambie', 'Lusaka', 140123),
  ban('Staravia Zambia', 'Zambie', 'Lusaka', 140124),
  ban('United Air Charters', 'Zambie', '', 142934),
  ban('Zambia Flying Doctor Service', 'Zambie', 'Ndola', 170727),
  // Zimbabwe
  ban('Guthrie Aviation', 'Zimbabwe', 'Harare', 140613),
  ban('Halsted’s Aviation Corporation', 'Zimbabwe', 'Harare ; Victoria Falls', 141217)
];

export const COVERAGE_AFRICA = {
  covered: ['Afrique du Sud', 'Kenya', 'Maroc', 'Égypte', 'Nigeria', 'Ghana', 'Sénégal', 'Gabon', 'Angola', 'Djibouti', 'Burkina Faso',
    'Algérie', 'Tunisie', 'Libye', 'Éthiopie', 'Tanzanie', 'Ouganda', 'Rwanda', 'Côte d’Ivoire', 'RD Congo', 'Congo', 'Mali', 'Niger', 'Bénin', 'Tchad',
    'Guinée équatoriale', 'Namibie', 'Botswana', 'Zambie', 'Zimbabwe', 'Madagascar', 'Soudan', 'Mauritanie', 'Liberia', 'Lesotho', 'Malawi',
    'République centrafricaine', 'Seychelles', 'Somalie'],
  // No public source listed an aeroplane charter operator based there (December 2026).
  thin: ['Cameroun', 'Togo', 'Guinée', 'Mozambique', 'Maurice', 'Sierra Leone', 'Gambie', 'Cap-Vert', 'Guinée-Bissau', 'Burundi', 'Érythrée',
    'Soudan du Sud', 'Eswatini', 'Comores', 'São Tomé-et-Principe']
};
