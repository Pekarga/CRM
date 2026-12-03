// Operators outside France and Africa (Europe, Americas), from public sources (December 2026).
// Contacts are only filled when a cited page shows them; otherwise the notes say "à compléter".

const CHECKED = '2026-12-03';
const op = o => ({
  country: '', city: '', airports: '', aocCountry: '', aocNumber: '', fleet: '', categories: [], specialties: '',
  regions: '', phone: '', email: '', website: '', safety: '', myRating: 0, notes: '', sources: [], aircraft: [],
  checkedOn: CHECKED, seeded: true, ...o
});

const PJCC_TOP = { label: 'Private Jet Card Comparisons, 30 plus grands opérateurs américains en 2025 (heures de vol ARGUS)', url: 'https://privatejetcardcomparisons.com/2026/02/23/2025s-30-biggest-charter-fractional-private-jet-companies/' };
const FE_TOP = { label: 'The Flying Engineer, grands opérateurs charter (début 2026)', url: 'https://theflyingengineer.com/best-private-jet-charter-companies/' };
const GVA = { label: 'Aéroport de Genève, taxis aériens et affrètement', url: 'https://www.gva.ch/en/Site/Passagers/Contacts/Taxis-aeriens-Affretement-charter' };
const TODO = 'Téléphone et e-mail de réservation à compléter.';

export const WORLD_SEED = [
  // Europe
  op({
    name: 'VistaJet', country: 'Malte', city: 'Luqa (siège) ; flotte mondiale', aocCountry: 'Malte', aocNumber: 'MT-17',
    fleet: 'Environ 360 appareils (Bombardier Challenger et Global), modèle par abonnement', categories: ['Jet moyen supérieur', 'Gros porteur', 'Long-courrier'],
    specialties: 'Programme d’heures par abonnement et vols à la demande dans le monde entier ; groupe Vista (avec XO et Air Hamburg, devenu VistaJet GmbH)',
    regions: 'Monde', phone: '+44 800 955 7500', website: 'https://www.vistajet.com',
    notes: 'Le numéro est celui de la page contact de Malte. E-mail de réservation non publié (seulement l’adresse presse) : passer par le formulaire du site.',
    sources: [{ label: 'VistaJet, contact Malte', url: 'https://vwprep.vistajet.com/contact-us/malta' }, FE_TOP, PJCC_TOP]
  }),
  op({
    name: 'XO (groupe Vista)', country: 'États-Unis', fleet: 'Flotte du groupe Vista, réservation à la demande', categories: ['Jet léger', 'Jet moyen', 'Gros porteur', 'Long-courrier'],
    specialties: 'Réservation de vols à la demande et vols partagés (marque du groupe Vista)', regions: 'Amériques, Europe', website: 'https://flyxo.com', notes: TODO, sources: [FE_TOP]
  }),
  op({
    name: 'NetJets Europe', country: 'Portugal', city: 'Lisbonne (Paço de Arcos)', fleet: 'Propriété partagée de jets d’affaires (de la Citation Latitude au Global 7500 dans la flotte du groupe)',
    categories: ['Jet moyen', 'Gros porteur', 'Long-courrier'], specialties: 'Propriété partagée et cartes de vol ; pas d’affrètement ponctuel ouvert au public', regions: 'Europe',
    website: 'https://www.netjets.com', notes: TODO, sources: [{ label: 'IAB UK, fiche NetJets Europe', url: 'https://www.iabuk.com/member-directory/netjets-europe' }, FE_TOP]
  }),
  op({
    name: 'DC Aviation', country: 'Allemagne', city: 'Stuttgart', airports: 'EDDS Stuttgart ; bases à Munich, Malte, Dubaï, San Marin, Aruba ; FBO à Nice',
    fleet: 'Falcon 2000LXS (10 places), Falcon 2000S, Citation XLS Gen2 (7 places), Gulfstream G550, G650ER (13 places)', categories: ['Jet léger supérieur', 'Gros porteur', 'Long-courrier'],
    specialties: 'Affrètement, gestion d’appareils, FBO', regions: 'Europe, Moyen-Orient', phone: '+49 711 93306 0', email: 'sales@dc-aviation.com', website: 'https://www.dc-aviation.com',
    aircraft: [['f2000lx', '', null, 'Falcon 2000LXS'], ['xls', '', null, 'Citation XLS Gen2'], ['g550', '', null], ['g650', '', null, 'G650ER']],
    sources: [{ label: 'DC Aviation, affrètement', url: 'https://dc-aviation.com/en/executive-charter' }]
  }),
  op({
    name: 'TAG Aviation', country: 'Suisse', city: 'Genève', airports: 'Genève, Farnborough, Jersey, Londres Luton, Rome Ciampino, Dubaï, Hong Kong, Singapour, Kuala Lumpur, Macao, Hangzhou',
    fleet: 'Challenger 604, Challenger 650 (2), Global 5500, Global Express, Falcon 6X (2), Phenom 300E (2), Gulfstream G650ER (3), G280, G550, G600, G450, Pilatus PC-24',
    categories: ['Jet léger', 'Jet moyen supérieur', 'Gros porteur', 'Long-courrier'], specialties: 'Gestion et affrètement de gros porteurs, réputée pour les Gulfstream', regions: 'Europe, Moyen-Orient, Asie',
    phone: '+41 22 717 01 00', email: 'charter.europe@tagaviation.com', website: 'https://www.tagaviation.com',
    aircraft: [['cl604', '', 1], ['cl650', '', 2], ['global5500', '', 1], ['global6000', '', 1, 'Global Express'], ['f6x', '', 2], ['phenom300', '', 2, 'Phenom 300E'], ['g650', '', 3, 'G650ER'], ['g280', '', 1], ['g550', '', 1], ['g600', '', 1], ['g450', '', 1, 'G450'], ['pc24', '', 1]],
    sources: [{ label: 'Charter Broker, fiche TAG Aviation', url: 'https://www.charterbroker.aero/operator_detail.shtml?recnum=205' }, FE_TOP]
  }),
  op({ name: 'Albinati Aeronautics', country: 'Suisse', city: 'Genève', airports: 'LSGG Genève', website: 'https://www.albinati.aero', notes: TODO,
    sources: [GVA, { label: 'ch-aviation, premier Falcon 6X', url: 'https://www.ch-aviation.com/news/142314-albinati-aeronautics-aims-for-swiss-quality-takes-first-6x' }], aircraft: [['f6x', '', null]], fleet: 'Falcon 6X (premier livré en 2024) et autres gros porteurs', categories: ['Long-courrier'] }),
  op({ name: 'Global Jet', country: 'Suisse', city: 'Genève ; Paris Le Bourget, Nice, Luxembourg, Madrid, Lisbonne, Dubaï…', airports: 'LSGG Genève, LFPB Le Bourget, LFMN Nice, ELLX Luxembourg ; base sans appareil à Casablanca',
    fleet: 'Plus de 40 appareils : Global 7500 (4), Global 6000 (2), Global XRS (3), Falcon 7X (4), Falcon 8X, Falcon 6X, Falcon 900LX, Falcon 2000LX/S, Gulfstream G650ER (3), G600, G550, G200 (2), Challenger 350, Praetor 500, Citation Latitude, Phenom 300, PC-24, ACJ318/319/320/330, BBJ',
    categories: ['Jet léger', 'Jet moyen', 'Gros porteur', 'Long-courrier'], specialties: 'Gestion et affrètement de gros porteurs et d’avions de ligne VIP', regions: 'Europe, Moyen-Orient, Asie',
    phone: '+41 22 939 30 85', email: 'sales@globaljet.ch', website: 'https://globaljet.aero',
    aircraft: [['global7500', '', 4], ['global6000', '', 5, 'Global 6000 et Global XRS'], ['f7x', '', 4], ['f8x', '', 1], ['f6x', '', 1], ['f900lx', '', 1], ['f2000lx', '', 3, '2000LX et 2000S'], ['g650', '', 3, 'G650ER'], ['g600', '', 1], ['g550', '', 1], ['cl350', '', 1], ['latitude', '', 1], ['phenom300', '', 1], ['pc24', '', 1]],
    sources: [{ label: 'Charter Broker, fiche Global Jet', url: 'https://www.charterbroker.aero/direct_detail.html?id=3950' }, GVA] }),
  op({ name: 'Jet Aviation', country: 'Suisse', city: 'Genève ; réseau mondial', specialties: 'Groupe General Dynamics : FBO, gestion et affrètement (environ 170 appareils gérés)', website: 'https://www.jetaviation.com', notes: TODO, sources: [GVA, FE_TOP, PJCC_TOP] }),
  op({ name: 'Sparfell', country: 'Suisse', city: 'Genève', airports: 'LSGG Genève', website: 'https://www.sparfell.aero', notes: TODO, sources: [GVA] }),
  op({ name: 'Luxaviation', country: 'Luxembourg', city: 'Luxembourg ; réseau européen', fleet: 'Environ 260 appareils gérés', specialties: 'Plus grand opérateur d’Europe selon la source ; filiales ExecuJet, Luxaviation UK (ex-London Executive Aviation), Luxaviation France', regions: 'Europe, Moyen-Orient, Afrique, Asie', website: 'https://www.luxaviation.com', notes: TODO, sources: [FE_TOP] }),
  op({ name: 'Gestair', country: 'Espagne', city: 'Madrid', website: '', notes: 'Site, téléphone et e-mail à compléter.', sources: [{ label: 'The Flying Engineer, fiche Gestair', url: 'https://theflyingengineer.com/listing/gestair/' }] }),
  op({ name: 'Sirio', country: 'Italie', city: 'Milan Linate', airports: 'LIML Milan Linate', specialties: 'Société sœur de Flexjet, hangar de maintenance à Linate', notes: TODO, sources: [{ label: 'ch-aviation, Sirio', url: 'https://www.ch-aviation.com/news/140929-italys-sirio-hopes-to-attract-more-international-owners' }] }),
  op({ name: 'Jetfly', country: 'Luxembourg', city: 'Luxembourg', fleet: 'Pilatus PC-12 et PC-24 en propriété partagée', categories: ['Turbopropulseur', 'Jet léger'], aircraft: [['pc12', '', null], ['pc24', '', null]], notes: TODO,
    sources: [{ label: 'Paperjam, 25 ans de Jetfly', url: 'https://en.paperjam.lu/article/luxembourgs-jetfly-celebrates-a-quarter-century-of-private-jets' }] }),
  op({ name: 'Elit’Avia', country: 'Slovénie', specialties: 'Gestion et affrètement, Europe de l’Est et CEI ; appareils gérés au Nigeria et au Ghana', fleet: 'Environ 30 appareils gérés (Global 6000, Global XRS, Falcon 2000…)', regions: 'Europe, CEI, Afrique de l’Ouest', notes: TODO, sources: [FE_TOP, { label: 'Aviation Week, Elit’Avia en Afrique de l’Ouest', url: 'https://aviationweek.com/business-aviation/elitavia-expands-its-operations-west-africa' }] }),
  op({ name: 'Comlux', country: 'Suisse / Malte', specialties: 'Affrètement VIP sur avions de ligne aménagés (ACJ, BBJ)', categories: ['Long-courrier'], website: 'https://comlux.com', notes: TODO, sources: [{ label: 'Comlux, affrètement VIP', url: 'https://comlux.com/vip-charter-by-comlux/' }] }),
  op({ name: 'Air Alsie', country: 'Danemark', city: 'Sønderborg', website: 'https://alsie.com', notes: TODO, sources: [{ label: 'Air Alsie, charter', url: 'https://www.alsie.com/charter/' }] }),
  op({ name: 'Avcon Jet', country: 'Autriche', city: 'Vienne', specialties: 'Exploite notamment un Challenger 604 basé à Accra pour Vertis Aviation (2021)', notes: TODO, sources: [{ label: 'CharterScanner, fiche Avcon Jet', url: 'https://charterscanner.com/en/private-jet-operators/4-avcon-jet-ag' }, { label: 'Aviation Week, Challenger 604 à Accra', url: 'https://aviationweek.com/business-aviation/vertis-aviation-adds-ghana-based-challenger-604-serve-africa' }] }),

  // Amériques
  op({ name: 'NetJets', country: 'États-Unis', city: 'Columbus (Ohio)', fleet: 'Environ 800 appareils, de la Citation Latitude au Global 7500', categories: ['Jet moyen', 'Jet moyen supérieur', 'Gros porteur', 'Long-courrier'], specialties: 'N°1 mondial de la propriété partagée (719 086 heures en 2025)', regions: 'Amériques, monde', website: 'https://www.netjets.com', notes: TODO, aircraft: [['latitude', '', null], ['longitude', '', null], ['cl350', '', null], ['global7500', '', null]], sources: [PJCC_TOP, FE_TOP] }),
  op({ name: 'Flexjet', country: 'États-Unis', city: 'Cleveland (Ohio)', fleet: 'Environ 250 appareils', specialties: 'Propriété partagée et location (284 533 heures en 2025) ; possède PrivateFly, Sentient Jet et Sirio', regions: 'Amériques, Europe', phone: '+1 866 309 2214', website: 'https://flexjet.com', notes: 'E-mail de réservation non publié : formulaire sur le site.', sources: [{ label: 'Flexjet, demande d’information', url: 'https://flexjet.com/inquire' }, PJCC_TOP, FE_TOP] }),
  op({ name: 'Wheels Up', country: 'États-Unis', fleet: 'Environ 190 appareils, King Air et jets légers', categories: ['Turbopropulseur', 'Jet léger'], specialties: 'Abonnement et vols à la demande (82 318 heures en 2025)', regions: 'Amériques', website: 'https://wheelsup.com', notes: TODO, sources: [PJCC_TOP, FE_TOP] }),
  op({ name: 'flyExclusive', country: 'États-Unis', city: 'Kinston (Caroline du Nord)', specialties: 'Affrètement et propriété partagée (73 080 heures en 2025)', regions: 'Amériques', website: 'https://www.flyexclusive.com', notes: TODO, sources: [PJCC_TOP] }),
  op({ name: 'PlaneSense', country: 'États-Unis', fleet: 'Pilatus PC-12 et PC-24', categories: ['Turbopropulseur', 'Jet léger'], aircraft: [['pc12', '', null], ['pc24', '', null]], specialties: 'Propriété partagée (57 801 heures en 2025)', regions: 'Amériques', website: 'https://www.planesense.com', notes: TODO, sources: [PJCC_TOP] }),
  op({ name: 'Solairus Aviation', country: 'États-Unis', specialties: 'Gestion et affrètement ; a repris l’activité charter et gestion de Clay Lacy en 2026 (57 517 heures en 2025)', regions: 'Amériques', website: 'https://www.solairus.aero', notes: TODO, sources: [PJCC_TOP, { label: 'AIN, Solairus reprend Clay Lacy (août 2026)', url: 'https://www.ainonline.com/aviation-news/business-aviation/2026-08-07/solairus-acquire-clay-lacy-air-charter-management-biz' }] }),
  op({ name: 'Jet Linx', country: 'États-Unis', city: 'Omaha (Nebraska) ; bases régionales', specialties: 'Jet card et gestion (32 995 heures en 2025)', regions: 'Amériques', website: 'https://www.jetlinx.com', notes: TODO, sources: [PJCC_TOP] }),
  op({ name: 'Airshare', country: 'États-Unis', specialties: 'Propriété partagée (32 053 heures en 2025)', regions: 'Amériques', website: 'https://www.flyairshare.com', notes: TODO, sources: [PJCC_TOP] }),
  op({ name: 'Nicholas Air', country: 'États-Unis', specialties: 'Abonnement et propriété partagée (22 562 heures en 2025)', regions: 'Amériques', notes: 'Site, téléphone et e-mail à compléter.', sources: [PJCC_TOP] }),
  op({ name: 'Chartright Air Group', country: 'Canada', city: 'Toronto (Mississauga)', specialties: 'Affrètement et gestion d’appareils', regions: 'Amériques', website: 'https://chartright.com', notes: TODO, sources: [{ label: 'Chartright, Toronto', url: 'https://chartright.com/locations/toronto/' }] }),
  op({ name: 'Skyservice Business Aviation', country: 'Canada', city: 'Toronto', specialties: 'Affrètement, gestion, FBO', regions: 'Amériques', website: 'https://www.skyservice.com', notes: TODO, sources: [{ label: 'Skyservice, affrètement', url: 'https://www.skyservice.com/charters/' }] }),
  op({ name: 'Líder Aviação', country: 'Brésil', city: 'São Paulo, Rio de Janeiro, Belo Horizonte', specialties: 'Plus grand opérateur d’aviation d’affaires du Brésil : affrètement, FBO, hélicoptères', regions: 'Amérique du Sud', website: 'https://www.lideraviacao.com.br', notes: TODO, sources: [{ label: 'Líder Aviação, affrètement', url: 'https://www.lideraviacao.com.br/en/aircraft-charter' }] }),
  op({ name: 'TAM Aviação Executiva', country: 'Brésil', city: 'São Paulo', specialties: 'Affrètement, vente et maintenance d’appareils', regions: 'Amérique du Sud', notes: 'Site, téléphone et e-mail à compléter.', sources: [{ label: 'Aviapages, TAM Business Aviation', url: 'https://aviapages.com/company/tam-business-aviation' }] }),
  op({ name: 'Aerolíneas Ejecutivas (ALE)', country: 'Mexique', city: 'Toluca', specialties: 'Plus grand opérateur d’aviation d’affaires du Mexique ; partenariat avec Aeroméxico pour les jets privés', regions: 'Amérique du Nord, Amérique latine', website: 'https://www.aerolineasejecutivas.com', notes: TODO, sources: [{ label: 'ch-aviation, Aeroméxico Private Jets', url: 'https://www.ch-aviation.com/news/78567-aerolineas-ejecutivas-establishes-aeromxico-private-jets' }] })
];
