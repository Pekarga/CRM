// Aircraft type catalogue with the maximum range published for each type.
// Range is in nautical miles (NM) as published by the cited source; km = NM × 1.852.
// Sources differ in how they measure range (all seats occupied vs. a few passengers, NBAA IFR
// reserves, etc.), so each figure keeps its source and basis. A type without a sourced figure
// keeps rangeNm null: the app shows "à compléter" instead of guessing.

const BJT = 'Business Jet Traveler, fiche technique';
const PJCC = { label: 'Private Jet Card Comparisons, portée par appareil', url: 'https://privatejetcardcomparisons.com/compare/compare-aircrafts-by-range' };
const FULL = 'portée tous sièges occupés';
const ALL_SEATS = 'portée IFR max., vitesse long-courrier, tous sièges occupés';

const t = (key, label, category, rangeNm, seats, cruiseKts, source, basis = '', aliases = []) =>
  ({ key, label, category, rangeNm, seats, cruiseKts, source, basis, aliases });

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
  t('do328', 'Dornier 328', 'Turbopropulseur', null, 30, null, null, '', ['do328', 'dornier 328']),
  t('erj145', 'Embraer ERJ-135 / 145', 'Gros porteur', null, 37, null, null, '', ['erj-145', 'erj-135', 'embraer 145'])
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

