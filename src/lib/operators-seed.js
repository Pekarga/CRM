// Starting directory of real business aviation operators, built from public sources (December 2026).
// Only facts read on the cited pages are filled in. Safety audits (ARGUS, Wyvern, IS-BAO) and prices
// were not confirmed for any operator, so they are left for the broker to check and fill in.

const DGAC = { label: 'DGAC, liste des exploitants avions avec CTA valide (13 janv. 2026)', url: 'https://www.ecologie.gouv.fr/sites/default/files/documents/Liste%20des%20exploitants%20Avions%20ayant%20un%20certificat%20de%20transporteur%20a%C3%A9rien%20valide%20-%20version%2013%20janvier%202026.pdf' };
const CHECKED = '2026-12-03';

const op = o => ({
  country: '', city: '', airports: '', aocCountry: '', aocNumber: '', fleet: '', categories: [], specialties: '',
  regions: '', phone: '', email: '', website: '', safety: '', myRating: 0, notes: '', sources: [], checkedOn: CHECKED,
  seeded: true, ...o
});

export const OPERATOR_SEED = [
  op({
    name: 'Luxaviation France', country: 'France', city: 'Paris Le Bourget', airports: 'LFPB, LFMD (Cannes Mandelieu)',
    fleet: 'Environ 20 appareils basés au Bourget (Dassault, Bombardier, Hawker, Embraer, Cessna, Pilatus dans la flotte du groupe)',
    categories: ['Jet léger', 'Jet moyen', 'Gros porteur', 'Long-courrier'], specialties: 'Affrètement, gestion d’appareils, maintenance ; salon VIP au Bourget',
    regions: 'Europe, international', phone: '+33 1 48 35 90 90', email: 'charter.france@luxaviation.com', website: 'https://www.luxaviation.com/luxaviation-france/',
    notes: 'Nom absent de la liste DGAC de janvier 2026 sous cette forme : vérifier l’entité qui détient le CTA.',
    sources: [{ label: 'Luxaviation France', url: 'https://www.luxaviation.com/luxaviation-france/' }]
  }),
  op({
    name: 'Valljet', country: 'France', city: 'Paris Le Bourget', airports: 'LFPB', aocCountry: 'France', aocNumber: 'FR.AOC.0061',
    fleet: 'Cessna Citation CJ (525A, 525B), Hawker 800XP / 900XP', categories: ['Jet léger', 'Jet moyen'],
    specialties: 'Affrètement sur mesure 24 h/24, fondé en 2007', regions: 'Europe',
    sources: [DGAC, { label: 'CharterScanner, fiche Valljet', url: 'https://charterscanner.com/en/private-jet-operators/982-valljet' }]
  }),
  op({
    name: 'Dassault Falcon Service', country: 'France', city: 'Paris Le Bourget', airports: 'LFPB (maintenance aussi à Bordeaux Mérignac)', aocCountry: 'France', aocNumber: 'FR.AOC.0030 (et FR.AOC.0143 pour Dassault Falcon Service France)',
    fleet: 'Falcon 7X, Falcon 8X, Falcon 900B', categories: ['Gros porteur', 'Long-courrier'],
    specialties: 'Spécialiste Falcon (groupe Dassault) : vols à la demande, gestion d’appareils, FBO et maintenance au Bourget depuis 1967', regions: 'Europe, international',
    sources: [DGAC, { label: 'The Flying Engineer, fiche Dassault Falcon Service', url: 'https://theflyingengineer.com/listing/dassault-falcon-service/' }]
  }),
  op({
    name: 'Unijet', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0065', fleet: 'Falcon 900EX, Falcon 7X',
    categories: ['Gros porteur', 'Long-courrier'], notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'Airlec Air Espace', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0048',
    fleet: 'Citation II, Swearingen SA226-TB, BAe 125-1000, Hawker 900XP, Falcon 900EX', categories: ['Turbopropulseur', 'Jet léger', 'Jet moyen', 'Gros porteur'],
    notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'IXAIR', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0008',
    fleet: 'Citation Mustang (510), Citation CJ (525A, 525B), Bombardier Global (BD700), Falcon 8X', categories: ['Jet très léger', 'Jet léger', 'Long-courrier'],
    notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'Pan Européenne Air Service (PEAS)', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0044',
    fleet: 'Embraer Phenom 100 (EMB500), Phenom 300 (EMB505)', categories: ['Jet très léger', 'Jet léger'], notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'ADM Aviation Executive', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0130',
    fleet: 'Embraer Phenom 300 (EMB505)', categories: ['Jet léger'], notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'Oyonnair', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0058 (Oyonnair / DV Training / DV Motion)',
    fleet: 'Citation Mustang (510), Piaggio P180 Avanti II', categories: ['Turbopropulseur', 'Jet très léger'], notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'Astonjet', country: 'France', aocCountry: 'France', aocNumber: 'FR.AOC.0055', fleet: 'Citation Mustang (510)',
    categories: ['Jet très léger'], notes: 'Base et contact à compléter.', sources: [DGAC]
  }),
  op({
    name: 'GlobeAir', country: 'Autriche', city: 'Linz (Hörsching)', airports: 'LOWL', aocCountry: 'Autriche',
    fleet: 'Flotte de Citation Mustang (présentée comme la plus grande au monde), en pleine propriété', categories: ['Jet très léger'],
    specialties: 'Vols à la demande en Europe, jet card, vols à vide (empty legs)', regions: 'Europe',
    phone: '+43 7221 727400', email: 'customercare@globeair.com', website: 'https://www.globeair.com',
    sources: [{ label: 'GlobeAir', url: 'https://www.globeair.com' }]
  }),
  op({
    name: 'Sam Airways', country: 'Sénégal', city: 'Dakar', airports: 'Dakar (aéroport cité : Yoff Léopold Sédar Senghor)', aocCountry: 'Sénégal',
    fleet: 'Falcon 7X (6V-JMJ)', categories: ['Long-courrier'], specialties: 'Affaires en Afrique de l’Ouest et vers Paris Le Bourget ; CTA sénégalais obtenu en juin 2024',
    regions: 'Afrique de l’Ouest, Europe', notes: 'Contact à compléter.',
    sources: [{ label: 'ch-aviation, juin 2024', url: 'https://ch-aviation.com/news/141770-senegals-sam-airways-obtains-aoc' }]
  }),
  op({
    name: 'Ivory Jet Services', country: 'Djibouti', city: 'Djibouti ; base secondaire Abidjan', airports: 'Djibouti, Abidjan', aocCountry: 'Saint-Marin (CTA européen)',
    fleet: 'Embraer Legacy 600, Falcon 50 (équipé évacuation sanitaire), Falcon 7X', categories: ['Jet moyen', 'Gros porteur', 'Long-courrier'],
    specialties: 'Clients gouvernementaux et entreprises, évacuation sanitaire', regions: 'Afrique, Moyen-Orient, Europe', notes: 'Contact à compléter.',
    sources: [{ label: 'ch-aviation, base d’Abidjan', url: 'https://www.ch-aviation.com/news/145212-djiboutis-ivory-jet-services-opens-new-base-in-abidjan' }]
  }),
  op({
    name: 'VivaJets', country: 'Nigeria', city: 'Lagos ; nouveau hub à Abidjan', airports: 'Lagos, Abidjan', aocCountry: 'Nigeria',
    fleet: 'Challenger 604 (2), Hawker 850XP, Hawker 900XP (selon l’article d’avril 2026)', categories: ['Jet moyen', 'Gros porteur'],
    specialties: 'Affrètement et gestion d’appareils, cible l’Afrique de l’Ouest francophone', regions: 'Afrique de l’Ouest',
    notes: 'Le nombre d’appareils diffère selon les sources : à confirmer. Contact à compléter.',
    sources: [{ label: 'ch-aviation, avril 2026', url: 'https://www.ch-aviation.com/news/166147-nigerias-vivajets-secures-15mn-to-open-abidjan-hub' }]
  })
];

// Market price ranges per hour, whole aircraft, from a broker's public guide. Not an operator's tariff.
export const MARKET_RATES = {
  source: { label: 'LunaJets, tarifs horaires indicatifs tout compris (données du 11 nov. 2026)', url: 'https://www.lunajets.com/en/prices' },
  categories: {
    'Turbopropulseur': [3500, 5100],
    'Jet très léger': [3600, 4100],
    'Jet léger': [3900, 5900],
    'Jet léger supérieur': [5300, 6600],
    'Jet moyen': [5300, 8500],
    'Jet moyen supérieur': [6500, 9300],
    'Gros porteur': [8300, 9300],
    'Long-courrier': [8700, 16100]
  }
};
export const AIRCRAFT_CATEGORIES = Object.keys(MARKET_RATES.categories);
