// Aircraft type catalogue with the maximum range published for each type.
// Range is in nautical miles (NM) as published by the cited source; km = NM × 1.852.
// Sources differ in how they measure range (all seats occupied vs. a few passengers, NBAA IFR
// reserves, etc.), so each figure keeps its source and basis. A type without a sourced figure
// keeps rangeNm null: the app shows "à compléter" instead of guessing.

const BJT = 'Business Jet Traveler, fiche technique';
const PJCC = { label: 'Private Jet Card Comparisons, portée par appareil', url: 'https://privatejetcardcomparisons.com/compare/compare-aircrafts-by-range' };
const FULL = 'portée tous sièges occupés';
const PJCC_4PAX = 'portée max. avec 4 passagers (tous sièges occupés non publié)';
const ALL_SEATS = 'portée IFR max., vitesse long-courrier, tous sièges occupés';

const t = (key, label, category, rangeNm, seats, cruiseKts, source, basis = '', aliases = [], mtowT = null) =>
  ({ key, label, category, rangeNm, seats, cruiseKts, source, basis, aliases, mtowT });

export const AIRCRAFT_TYPES = [
  t('c510', 'Cessna Citation Mustang', 'Jet très léger', 718, 4, 340,
    { label: `${BJT} Citation Mustang`, url: 'https://www.bjtonline.com/node/11016' }, ALL_SEATS, ['mustang', 'citation 510']),
  t('phenom100', 'Embraer Phenom 100', 'Jet très léger', 1178, 4, 406,
    { label: 'Embraer, brochure Phenom 100EX', url: 'https://www.embraer.com/media/rkym1sp4/phenom-100ex-brochure-final.pdf' }, '4 occupants, réserves NBAA IFR', ['phenom 100']),
  t('cj2', 'Cessna Citation CJ2 / CJ2+', 'Jet léger', null, null, null, null, '', ['cj2', '525a']),
  t('cj3', 'Cessna Citation CJ3 / CJ3+', 'Jet léger', 1374, 6, 417,
    { label: `${BJT} Citation CJ3+`, url: 'https://bjtonline.com/aircraft/cessna-citation-cj3-0' }, ALL_SEATS, ['cj3', '525b']),
  t('citation2', 'Cessna Citation II', 'Jet léger', null, null, null, null, '', ['citation ii', 'citation 2']),
  t('phenom300', 'Embraer Phenom 300 / 300E', 'Jet léger', 2010, 6, null,
    { label: 'Embraer, brochure Phenom 100EX (tableau comparatif Phenom 300E)', url: 'https://www.embraer.com/media/rkym1sp4/phenom-100ex-brochure-final.pdf' }, '5 occupants, réserves NBAA', ['phenom 300']),
  t('lj45', 'Learjet 45', 'Jet léger supérieur', 1423, 8, null, PJCC, FULL + '', ['learjet 45', 'lear 45']),
  t('xls', 'Cessna Citation XLS / XLS+', 'Jet léger supérieur', 1528, 8, 440,
    { label: `${BJT} Citation XLS+`, url: 'https://www.bjtonline.com/aircraft/cessna-citation-xls-0' }, ALL_SEATS, ['xls']),
  t('sovereign', 'Cessna Citation Sovereign', 'Jet moyen', 2620, null, null, PJCC, FULL + ' ; Sovereign+ : 2 773 NM', ['sovereign']),
  t('c650', 'Cessna Citation III / VI / VII (650)', 'Jet moyen', 1693, null, null, PJCC, FULL + ' (Citation VII) ; Citation III/VI : 1 770 NM', ['cessna 650', 'citation vii', 'citation iii']),
  t('h800xp', 'Hawker 800XP', 'Jet moyen', 2470, 8, 449,
    { label: `${BJT} Hawker 800XP`, url: 'https://www.bjtonline.com/node/10616' }, ALL_SEATS, ['800xp', 'hawker 800', 'bae 125-800', 'bae-125-800']),
  t('h850xp', 'Hawker 850XP', 'Jet moyen', 2525, 8, 452,
    { label: `${BJT} Hawker 850XP`, url: 'https://www.bjtonline.com/node/10986' }, ALL_SEATS, ['850xp']),
  t('h900xp', 'Hawker 900XP', 'Jet moyen', 2733, 8, 452,
    { label: `${BJT} Hawker 900XP`, url: 'https://bjtonline.com/node/11051' }, ALL_SEATS, ['900xp']),
  t('h1000', 'Hawker 1000 (BAe 125-1000)', 'Jet moyen', 2970, 8, 470,
    { label: `${BJT} Hawker 1000`, url: 'https://bjtonline.com/node/10621' }, ALL_SEATS, ['bae 125-1000', 'hawker 1000']),
  t('cl350', 'Bombardier Challenger 350', 'Jet moyen supérieur', 3200, 10, null,
    { label: 'Bombardier, fiche Challenger 350', url: 'https://businessaircraft.bombardier.com/sites/default/files/2024-04/Challenger350-factsheet.pdf' }, '8 passagers, réserves NBAA IFR, Mach 0,80', ['challenger 350']),
  t('cl300', 'Bombardier Challenger 300', 'Jet moyen supérieur', 3065, 8, null, PJCC, FULL + '', ['challenger 300']),
  t('cl601', 'Bombardier Challenger 601', 'Gros porteur', 3080, null, null, PJCC, FULL + ' (601-3A) ; 601-3R : 3 380 NM', ['challenger 601', 'cl-601']),
  t('cl604', 'Bombardier Challenger 604', 'Gros porteur', 3756, 10, 488,
    { label: `${BJT} Challenger 604`, url: 'https://www.bjtonline.com/node/10496' }, ALL_SEATS, ['challenger 604', 'cl-604', 'cl604']),
  t('legacy600', 'Embraer Legacy 600', 'Gros porteur', 3250, 13, 455,
    { label: 'LunaJets, fiche Legacy 600', url: 'https://www.lunajets.com/en/fleet/embraer/legacy-600' }, 'avec réserves IFR', ['legacy 600', 'legacy 650']),
  t('f50', 'Dassault Falcon 50 / 50EX', 'Gros porteur', 3223, 9, 480,
    { label: `${BJT} Falcon 50EX`, url: 'https://bjtonline.com/node/10536' }, ALL_SEATS, ['falcon 50']),
  t('f900b', 'Dassault Falcon 900B', 'Gros porteur', 3450, 12, 500,
    { label: `${BJT} Falcon 900B`, url: 'https://www.bjtonline.com/node/10546' }, ALL_SEATS, ['falcon 900b', '900b']),
  t('f900ex', 'Dassault Falcon 900EX', 'Long-courrier', 4500, 12, 482,
    { label: `${BJT} Falcon 900EX`, url: 'https://www.bjtonline.com/node/10551' }, ALL_SEATS, ['falcon 900ex', '900ex']),
  t('f900lx', 'Dassault Falcon 900LX', 'Long-courrier', 4750, 12, null,
    { label: 'Dassault Falcon, dossier Falcon 900LX', url: 'https://www.dassaultfalcon.com/app/uploads/2023/01/Falcon-900LX-Backgrounder.pdf' }, '6 passagers, réserves NBAA IFR', ['falcon 900lx', '900lx']),
  t('f2000lx', 'Dassault Falcon 2000LX / LXS', 'Gros porteur', 4000, 10, null,
    { label: 'Dassault Falcon, dossier Falcon 2000LXS', url: 'https://www.dassaultfalcon.com/app/uploads/2023/02/Falcon-2000LXS-Backgrounder.pdf' }, '6 passagers, réserves NBAA IFR', ['falcon 2000']),
  t('f7x', 'Dassault Falcon 7X', 'Long-courrier', 5950, 12, null,
    { label: 'Dassault Aviation, Falcon Family at a glance', url: 'https://www.dassault-aviation.com/wp-content/blogs.dir/2/files/2013/05/Falcon_Family_of_Business_Jets_-_at_a_glance.pdf' }, '8 passagers, Mach 0,80, réserves NBAA IFR', ['falcon 7x', '7x']),
  t('f8x', 'Dassault Falcon 8X', 'Long-courrier', 6450, 12, null,
    { label: 'Dassault Falcon, dossier Falcon 900LX (mention du 8X)', url: 'https://www.dassaultfalcon.com/app/uploads/2023/01/Falcon-900LX-Backgrounder.pdf' }, 'chiffre constructeur', ['falcon 8x', '8x']),
  t('global5000', 'Bombardier Global 5000', 'Long-courrier', 5200, 13, null, PJCC, FULL + '', ['global 5000']),
  t('global6000', 'Bombardier Global 6000 / Global Express', 'Long-courrier', 6124, 13, 499,
    { label: 'Jetcraft, présentation Global 6000', url: 'https://www.jetcraft.com/jetstream/2017/11/global-6000-overview-2012-present-2/' }, '8 passagers, règles NBAA', ['global 6000', 'global express', 'bd700', 'bd-700', 'global xrs', 'global']),
  t('g550', 'Gulfstream G550', 'Long-courrier', 6360, null, null, PJCC, FULL + '', ['g550']),
  t('g450', 'Gulfstream G-IV / G450', 'Long-courrier', 3800, null, null, PJCC, FULL + ' (G-IV) ; G450 : 4 070 NM', ['gulfstream iv', 'g-iv', 'g450', 'giv']),
  t('cl650', 'Bombardier Challenger 650', 'Gros porteur', 3756, 12, null, PJCC, FULL + '', ['challenger 650']),
  t('global5500', 'Bombardier Global 5500', 'Long-courrier', 5200, 12, null, PJCC, FULL + '', ['global 5500']),
  t('global7500', 'Bombardier Global 7500', 'Long-courrier', 7005, null, null, PJCC, FULL + '', ['global 7500']),
  t('f6x', 'Dassault Falcon 6X', 'Long-courrier', null, 16, null, null, '', ['falcon 6x']),
  t('g280', 'Gulfstream G280', 'Jet moyen supérieur', 3590, 10, null, PJCC, FULL + '', ['g280']),
  t('g600', 'Gulfstream G600', 'Long-courrier', 6440, 13, null, PJCC, FULL + '', ['g600']),
  t('g650', 'Gulfstream G650 / G650ER', 'Long-courrier', 6520, 16, null, PJCC, FULL + ' ; G650ER : 7 095 NM', ['g650']),
  t('pc24', 'Pilatus PC-24', 'Jet léger', 1525, 8, null, PJCC, FULL + '', ['pc-24', 'pc24']),
  t('latitude', 'Cessna Citation Latitude', 'Jet moyen', 2455, null, null, PJCC, FULL + '', ['latitude']),
  t('longitude', 'Cessna Citation Longitude', 'Jet moyen supérieur', 3422, null, null, PJCC, FULL + '', ['longitude']),
  t('pc12', 'Pilatus PC-12', 'Turbopropulseur', 1765, 9, 290,
    { label: 'Pilatus, page PC-12 (chiffre du PC-12 PRO, dernier modèle)', url: 'https://pilatus-aircraft.com/en/fly/pc-12' }, 'portée max. annoncée par Pilatus pour le PC-12 PRO ; les NG/NGX plus anciens peuvent différer', ['pc-12', 'pc12']),
  t('p180', 'Piaggio P180 Avanti II', 'Turbopropulseur', 752, 6, 363,
    { label: `${BJT} Avanti P180 II`, url: 'https://www.bjtonline.com/node/11526' }, ALL_SEATS, ['p180', 'avanti']),
  t('kingair200', 'Beechcraft King Air 200 / B200', 'Turbopropulseur', null, 8, null, null, '', ['king air 200', 'b200', 'king air b200']),
  t('kingair350', 'Beechcraft King Air 350', 'Turbopropulseur', null, 9, null, null, '', ['king air 350', '350i']),
  t('caravan', 'Cessna 208B Grand Caravan', 'Turbopropulseur', null, 12, null, null, '', ['caravan', '208b']),
  t('merlin', 'Fairchild Merlin (SA226)', 'Turbopropulseur', null, null, null, null, '', ['merlin', 'sa226']),
  t('do328', 'Dornier 328', 'Turbopropulseur', null, 30, null, null, '', ['do328', 'dornier 328'], 14),
  t('erj145', 'Embraer ERJ-135 / 145', 'Gros porteur', null, 37, null, null, '', ['erj-145', 'erj-135', 'embraer 145'], 22),
  t('b1900d', 'Beechcraft 1900 / 1900D', 'Turbopropulseur', 1279, 12, 280,
    { label: `${BJT} Beech 1900D`, url: 'https://www.bjtonline.com/node/11396' }, ALL_SEATS, ['1900d', 'beech 1900', 'beechcraft 1900']),
  t('atr72', 'ATR 72-500 / 72-600', 'Turbopropulseur', 758, 72, null,
    { label: 'ATR, fiche ATR 72-600', url: 'https://www.atr-aircraft.com/wp-content/uploads/2020/07/Factsheets_-_ATR_72-600.pdf' }, 'avec le maximum de passagers (ATR 72-600)', ['atr 72', 'atr72', 'atr 72-600', 'atr 72-500'], 23),
  t('e190', 'Embraer 190 (E190)', 'Gros porteur', 2400, 100, null,
    { label: 'Embraer, fiche technique E190', url: 'https://www.embraercommercialaviation.com/wp-content/uploads/2017/02/Embraer_spec_190_web.pdf' }, 'version LR, tous sièges occupés, croisière longue portée, réserves usuelles', ['e190', 'embraer 190', 'erj-190', 'erj 190'], 51.8),
  t('bbj', 'Boeing Business Jet (BBJ1, 737-700)', 'Long-courrier', 6141, null, null, PJCC, FULL + ' ; BBJ2 : 5 644 NM, BBJ3 : 4 790 NM', ['bbj', 'bbj1', 'boeing business jet', '737-700'], 77.6),
  // Added in December 2026 with the Middle East and European fleets (PJCC table, Conklin & de Decker figures).
  t('g700', 'Gulfstream G700', 'Long-courrier', 7750, null, null, PJCC, PJCC_4PAX, ['g700', 'gulfstream g700']),
  t('acj319', 'Airbus ACJ319 (A319CJ)', 'Long-courrier', 6100, null, null, PJCC, FULL + ' ; 4 passagers : 6 500 NM', ['acj319', 'a319cj', 'a319 cj', 'airbus a319', 'acj 319'], 75.5),
  t('lineage1000', 'Embraer Lineage 1000 / 1000E', 'Long-courrier', 4198, null, null, PJCC, FULL + ' ; Lineage 1000E : 4 242 NM', ['lineage 1000', 'lineage1000'], 54.5),
  t('cl605', 'Bombardier Challenger 605', 'Gros porteur', 3756, null, null, PJCC, FULL + ' ; 4 passagers : 4 123 NM', ['challenger 605', 'cl605', 'cl-605']),
  t('cl850', 'Bombardier Challenger 850', 'Gros porteur', 2456, null, null, PJCC, FULL + ' ; 4 passagers : 3 096 NM', ['challenger 850', 'cl850', 'crj200 vip']),
  t('legacy500', 'Embraer Legacy 500 / Praetor 600', 'Jet moyen supérieur', 2762, null, null, PJCC, FULL + ' (Legacy 500) ; 4 passagers : 3 167 NM', ['legacy 500', 'legacy500']),
  t('h400xp', 'Hawker 400XP / Beechjet 400A', 'Jet léger', 1180, null, null, PJCC, FULL + ' ; 4 passagers : 1 519 NM', ['400xp', 'hawker 400', 'beechjet 400']),
  t('cj4', 'Cessna Citation CJ4', 'Jet léger', 1667, null, null, PJCC, FULL + ' ; 4 passagers : 1 991 NM', ['cj4', '525c']),
  t('hondajet', 'HondaJet (HA-420)', 'Jet très léger', 792, null, null, PJCC, FULL + ' ; 4 passagers : 1 188 NM', ['hondajet', 'ha-420', 'honda jet'])
];

export const TYPE_BY_KEY = Object.fromEntries(AIRCRAFT_TYPES.map(x => [x.key, x]));
export const NM_TO_KM = 1.852;
export const rangeKm = type => (type?.rangeNm ? Math.round(type.rangeNm * NM_TO_KM) : null);

// Guess the catalogue entry from free text such as "Falcon 900EX" or "Hawker 800XP".
export function matchType(text) {
  const s = String(text || '').toLowerCase();
  if (!s) return null;
  let best = null;
  for (const type of AIRCRAFT_TYPES) {
    for (const alias of [type.label.toLowerCase(), ...type.aliases]) {
      if (s.includes(alias) && (!best || alias.length > best.len)) best = { type, len: alias.length };
    }
  }
  return best?.type ?? null;
}


// Cabin size (height, width, length in feet, volume in cubic feet) from one published table.
// Types missing from that table stay without cabin figures ("à compléter").
export const CABIN_SOURCE = { label: 'Private Jet Card Comparisons, taille de cabine par appareil', url: 'https://privatejetcardcomparisons.com/compare/aircraft-by-size/' };
const c = (h, w, l, vol = null, note = '') => ({ h, w, l, vol, note });
export const CABIN = {
  c510: c(4.5, 4.58, 9.8, 163),
  phenom100: c(4.92, 5.08, 11, 212),
  cj2: c(4.75, 4.83, 13.58, 248),
  cj3: c(4.75, 4.83, 15.67, 286),
  citation2: c(4.7, 4.8, 15.75, 292),
  phenom300: c(4.92, 5.08, 17.17, 324),
  lj45: c(4.92, 5.12, 19.75, 415),
  xls: c(5.7, 5.5, 18.5, 422),
  sovereign: c(5.7, 5.5, 25.25, 571),
  c650: c(5.7, 5.5, 18.4, 422),
  h800xp: c(5.75, 6, 21.3, 551),
  h850xp: c(5.75, 6, 21.3, 551),
  h900xp: c(5.75, 6, 21.3, 551),
  h1000: c(5.75, 6, 24.4, 634),
  cl350: c(6.08, 7.17, 23.7, 930),
  cl300: c(6.08, 7.17, 23.7, 930),
  cl601: c(6.1, 8.2, 28.3, 1146),
  cl604: c(6.08, 8.17, 28.4, 1146),
  cl650: c(6.08, 8.17, 28.4, 1146),
  legacy600: c(6, 6.92, 49.8, 1656),
  f50: c(5.9, 6.1, 23.5, 569, 'Falcon 50EX ; Falcon 50 : hauteur 5,8 ft'),
  f900b: c(6.2, 7.7, 33.2, 1270),
  f900ex: c(6.2, 7.7, 33.2, 1270),
  f900lx: c(6.2, 7.7, 33.2, 1270),
  f2000lx: c(6.2, 7.7, 31.2, 1028),
  f7x: c(6.2, 7.7, 39.1, 1506),
  f8x: c(6.2, 7.7, 42.7, 1695),
  global5000: c(6.25, 8.17, 42.47, 1889),
  global5500: c(6.25, 8.17, 42.47, 1889),
  global6000: c(6.25, 8.17, 48.35, 2002),
  global7500: c(6.2, 8.0, 54.5),
  g550: c(6.2, 7.3, 50.1, 1812),
  g450: c(6.2, 7.3, 45.1, 1660),
  g280: c(6.25, 7.2, 32.25, 888),
  g600: c(6.2, 7.7, 51.3, 1884),
  g650: c(6.4, 8.5, 53.6, 2421),
  pc24: c(5.08, 5.58, 23, 501),
  latitude: c(6, 6.42, 21.08, 587),
  longitude: c(6, 6.42, 25.2),
  pc12: c(4.75, 5, 16.9, 356),
  p180: c(5.8, 6.1, 14.9, 393),
  kingair200: c(4.8, 4.5, 16.7, 303),
  kingair350: c(4.8, 4.5, 19.2, 344)
};
export const FT_TO_M = 0.3048;
// A cabin you can stand up in: at least 1.80 m (5.9 ft) of headroom.
export const standUp = cab => (cab ? cab.h * FT_TO_M >= 1.8 : null);

// Wi-Fi and lavatory are not fixed by the aircraft type: they depend on each aircraft's fit-out.
// The app shows what is usual for the category, from one published guide, and says to confirm.
export const AMENITY_SOURCE = { label: 'Paramount Business Jets, équipements de cabine par catégorie', url: 'https://www.paramountbusinessjets.com/blog/research-and-trends/cabin-interior-amenities' };
const VLJ = { wifi: 'souvent aucun, ou connexion air-sol', lav: 'toilettes à rideau ou basiques' };
const LIGHT = { wifi: 'connexion air-sol, parfois satellite', lav: 'toilettes fermées, compactes' };
const MID = { wifi: 'satellite ou air-sol', lav: 'toilettes fermées avec porte et lavabo' };
const HEAVY = { wifi: 'satellite, couverture mondiale', lav: 'grandes toilettes, parfois deux' };
export const AMENITIES = {
  'Jet très léger': VLJ,
  'Jet léger': LIGHT,
  'Jet léger supérieur': LIGHT,
  'Jet moyen': MID,
  'Jet moyen supérieur': MID,
  'Gros porteur': HEAVY,
  'Long-courrier': HEAVY
};
