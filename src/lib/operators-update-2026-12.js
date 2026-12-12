// Directory update of 12 December 2026 (ABDEL: « mettre à jour la liste des opérateurs et des FBO ainsi que les
// appareils des opérateurs »).
//   - MIDDLE_EAST_SEED: new operators in the Gulf states and Jordan, with the contacts their own sites publish.
//   - OPERATOR_UPDATES: contacts and fleets found for operators already in the directory, merged by name
//     into the seed (an empty field is filled, a filled one is kept unless the update says otherwise).
// Only what the cited page shows is filled in. Fleet counts are those of the page on the check date.

const CHECKED = '2026-12-12';
const op = o => ({
  country: '', city: '', airports: '', aocCountry: '', aocNumber: '', fleet: '', categories: [], specialties: '',
  regions: '', phone: '', email: '', website: '', safety: '', myRating: 0, notes: '', sources: [], aircraft: [],
  checkedOn: CHECKED, seeded: true, ...o
});
const FE_RIYADH = { label: 'The Flying Engineer, meilleurs opérateurs à Riyad (mai 2026)', url: 'https://theflyingengineer.com/best-private-jet-companies-in-riyadh/' };

export const MIDDLE_EAST_SEED = [
  // Émirats arabes unis
  op({
    name: 'Empire Aviation', country: 'Émirats arabes unis', city: 'Dubaï (zone franche de l’aéroport, unité F-06)', airports: 'OMDB Dubaï, OMDW Dubaï Al Maktoum',
    aocCountry: 'Émirats arabes unis ; Saint-Marin', fleet: 'Flotte gérée : BBJ 737, Global 7500, Global 6500, Global 6000, Global Express XRS, Gulfstream G600, Legacy 650',
    categories: ['Gros porteur', 'Long-courrier'], specialties: 'Gestion d’appareils et affrètement, certificats émirien (A6) et saint-marinais (T7)', regions: 'Moyen-Orient, monde',
    phone: '+971 4 299 8444', email: 'charter@empire.aero', website: 'https://empireaviation.com',
    notes: 'Autres adresses publiées : info@empire.aero, smops@empire.aero (opérations). Bureau de Saint-Marin : +39 549 970913.',
    aircraft: [['bbj', '', null], ['global7500', '', null], ['global6000', '', null, 'Global 6000, Global 6500 et Global Express XRS'], ['g600', '', null], ['legacy600', '', null, 'Legacy 650']],
    sources: [{ label: 'Empire Aviation, contact', url: 'https://empireaviation.com/contact/' }, { label: 'Empire Aviation, flotte', url: 'https://empireaviation.com/our-fleet/' }]
  }),
  op({
    name: 'Royal Jet', country: 'Émirats arabes unis', city: 'Abou Dhabi', airports: 'OMAA Abou Dhabi (FBO et salon VIP)',
    fleet: '8 Boeing Business Jet et 2 Bombardier Global 5000 (guide de flotte 2025)', categories: ['Long-courrier'],
    specialties: 'Affrètement VIP en avions de ligne d’affaires, FBO d’Abou Dhabi', regions: 'Moyen-Orient, monde',
    phone: '+971 2 5051 500', email: 'sales@royaljetgroup.com', website: 'https://www.royaljetgroup.com',
    notes: 'Autres numéros : +971 2 5051 801, +971 2 5051 424. FBO : fboauh@royaljetgroup.com.',
    aircraft: [['bbj', 'A6-RJF', 1], ['bbj', 'A6-RJA', 1], ['bbj', 'A6-RJU', 1], ['bbj', 'A6-RJV', 1], ['bbj', 'A6-DAS', 1], ['bbj', 'A6-AIN', 1], ['bbj', 'A6-RJZ', 1], ['bbj', 'A6-RJK', 1],
      ['global5000', 'A6-RJC', 1], ['global5000', 'A6-RJD', 1]],
    sources: [{ label: 'Royal Jet, contact', url: 'https://www.royaljetgroup.com/contact/' }, { label: 'Royal Jet, guide de flotte 2025', url: 'https://www.royaljetgroup.com/wp-content/uploads/2025/07/RoyalJet_Our_Fleet_Guide_2025.pdf' }]
  }),
  op({
    name: 'ExecuJet Middle East', country: 'Émirats arabes unis', city: 'Dubaï', airports: 'OMDB Dubaï, OMDW Dubaï Al Maktoum',
    specialties: 'Groupe Luxaviation : affrètement, gestion, FBO et maintenance (centre agréé Bombardier)', regions: 'Moyen-Orient',
    phone: '+971 4 601 6300', email: 'enquiries@execujet-me.com', website: 'https://www.luxaviation.com/execujet-middle-east/',
    notes: 'Flotte non détaillée sur la page : à demander.', sources: [{ label: 'Luxaviation, ExecuJet Middle East', url: 'https://luxaviation.com/execujet-middle-east/' }]
  }),
  op({
    name: 'Falcon Aviation Services', country: 'Émirats arabes unis', city: 'Abou Dhabi', airports: 'OMAD Al Bateen',
    specialties: 'Affrètement d’avions et d’hélicoptères, maintenance ; la page d’affrètement ne montre que des hélicoptères (EC130, H130)', regions: 'Émirats arabes unis',
    phone: '+971 2 444 8866', website: 'https://www.falconaviation.ae', notes: 'Autre numéro : +971 2 444 0007. Flotte d’avions d’affaires à confirmer.',
    sources: [{ label: 'Falcon Aviation, affrètement', url: 'https://www.falconaviation.ae/aircraft-charter-service' }]
  }),
  // Qatar
  op({
    name: 'Qatar Executive', country: 'Qatar', city: 'Doha (Qatar Airways Tower 3)', airports: 'OTBD Doha ; base à Malte (LMML)',
    fleet: 'Gulfstream G700 (10 livrés en avril 2026), G650ER (15), Global 5000 (2), Airbus ACJ319 (1)', categories: ['Long-courrier'],
    specialties: 'Filiale d’affaires de Qatar Airways, affrètement mondial', regions: 'Monde',
    phone: '+974 4022 1700', email: 'request@qatarexec.com.qa', website: 'https://www.qatarexec.com.qa',
    aircraft: [['g700', '', 10], ['g650', '', 15, 'G650ER'], ['global5000', '', 2, '1 à Doha, 1 à Malte'], ['acj319', '', 1]],
    sources: [{ label: 'Charter Broker, fiche Qatar Executive', url: 'https://www.charterbroker.aero/direct_detail.html?id=131113' }, { label: 'AIN, 10e G700 (15 avril 2026)', url: 'https://backend.ainonline.com/aviation-news/business-aviation/2026-04-15/qatar-executive-takes-delivery-10th-gulfstream-g700' }, { label: 'Qatar Executive, site officiel', url: 'https://www.qatarexec.com.qa/' }]
  }),
  // Arabie saoudite
  op({
    name: 'NasJet', country: 'Arabie saoudite', city: 'Riyad (aéroport King Khalid)', airports: 'OERK Riyad, OEJN Djeddah',
    fleet: 'Plus de 19 avions gérés (Gulfstream, Bombardier, Airbus, Boeing)', categories: ['Jet moyen', 'Gros porteur', 'Long-courrier'],
    specialties: 'Plus ancien opérateur privé saoudien, centre d’opérations 24 h/24 à Riyad', regions: 'Moyen-Orient, monde',
    phone: '+966 11 261 1199', email: 'sales@nasjet.com.sa', website: 'https://www.nasjet.com.sa', notes: 'Autre numéro : +966 11 261 1100.',
    sources: [{ label: 'The Flying Engineer, fiche NasJet', url: 'https://theflyingengineer.com/listing/charter/nasjet/' }, { label: 'NasJet, site officiel', url: 'https://www.nasjet.com.sa/' }, FE_RIYADH]
  }),
  op({
    name: 'Saudia Private Aviation', country: 'Arabie saoudite', city: 'Djeddah (FBO de l’aéroport King Abdulaziz)', airports: 'OEJN Djeddah, OERK Riyad',
    fleet: 'Plus de 20 appareils dont Global 5000, Challenger 605, Challenger 850, Legacy 650, Hawker 400XP', categories: ['Jet léger', 'Gros porteur', 'Long-courrier'],
    specialties: 'Filiale du groupe Saudia : affrètement, FBO à Djeddah, assistance à Riyad', regions: 'Moyen-Orient',
    aircraft: [['global5000', '', null], ['cl605', '', null], ['cl850', '', null], ['legacy600', '', null, 'Legacy 650'], ['h400xp', '', null]],
    notes: 'Contact de réservation à compléter.', sources: [FE_RIYADH]
  }),
  op({
    name: 'Alpha Star Aviation Services', country: 'Arabie saoudite', city: 'Riyad (aéroport King Khalid)', airports: 'OERK Riyad',
    specialties: 'Affrètement VIP et gestion d’avions de ligne d’affaires (Airbus), King Air 360C', regions: 'Moyen-Orient, monde',
    phone: '+966 11 210 0303', email: 'info@alphastarav.com', website: 'https://www.alphastarav.com', notes: 'Autre numéro : +966 11 210 0909. Flotte détaillée à demander.',
    sources: [{ label: 'Alpha Star, contact', url: 'https://www.alphastarav.com/en/ContactUs.aspx' }, FE_RIYADH]
  }),
  op({ name: 'Sky Prime Aviation', country: 'Arabie saoudite', city: 'Riyad (aéroport King Khalid)', airports: 'OERK Riyad', specialties: 'Affrètement VIP', regions: 'Moyen-Orient',
    notes: 'Contact et flotte à compléter.', sources: [FE_RIYADH] }),
  op({ name: 'PrivatAir Saudi Arabia', country: 'Arabie saoudite', city: 'Djeddah', airports: 'OEJN Djeddah', regions: 'Moyen-Orient',
    notes: 'Contact et flotte à compléter.', sources: [FE_RIYADH] }),
  // Jordanie
  op({
    name: 'Arab Wings', country: 'Jordanie', city: 'Amman', airports: 'OJAM Amman Marka', fleet: 'Gulfstream G550, Embraer Lineage 1000, Legacy 650, Challenger 605, Challenger 604, Hawker 800XP',
    categories: ['Jet moyen', 'Gros porteur', 'Long-courrier'], specialties: 'Premier opérateur privé du Moyen-Orient (1975) : affrètement, évacuation sanitaire, gestion, maintenance, assistance au sol',
    regions: 'Moyen-Orient, Europe, Afrique', phone: '+962 6 489 9791', email: 'aw@arabwings.com.jo', website: 'https://www.arabwings.com.jo', notes: 'Autre numéro : +962 79 610 0547.',
    aircraft: [['g550', '', null], ['lineage1000', '', null], ['legacy600', '', null, 'Legacy 650'], ['cl605', '', null], ['cl604', '', null], ['h800xp', '', null]],
    sources: [{ label: 'Arab Wings, flotte', url: 'https://www.arabwings.com.jo/our-fleet' }, { label: 'Arab Wings, site officiel', url: 'https://www.arabwings.com.jo/' }]
  })
];

const CB = (name, id) => ({ label: `Charter Broker, fiche ${name}`, url: `https://www.charterbroker.aero/direct_detail.html?id=${id}` });

// Updates for operators already in the directory (matched by name).
export const OPERATOR_UPDATES = [
  { name: 'Flyinggroup', phone: '+32 3 286 86 00', email: 'charters@flyinggroup.aero', website: 'https://www.flyinggroup.aero', notes: '',
    airports: 'EBAW Anvers, EHAM Amsterdam, EHRD Rotterdam, EBKT Courtrai, LFLY Lyon-Bron, LFPB Le Bourget, LIMP Parme',
    fleet: '18 appareils : Pilatus PC-24 (5), Falcon 7X (3), Falcon 900LX (2), Falcon 900EX, Falcon 2000LX, Falcon 2000S, Global 5000, Legacy 500, Citation Sovereign, CJ3+, HondaJet Elite',
    categories: ['Jet très léger', 'Jet léger', 'Jet moyen', 'Gros porteur', 'Long-courrier'],
    aircraft: [['pc24', '', 5], ['f7x', '', 3], ['f900lx', '', 2], ['f900ex', '', 1], ['f2000lx', '', 2, '2000LX et 2000S'], ['global5000', '', 1], ['legacy500', '', 1], ['sovereign', '', 1], ['cj3', '', 1, 'CJ3+'], ['hondajet', '', 1, 'HondaJet Elite']],
    sources: [CB('Flyinggroup', 6045)] },
  { name: 'Saxon Air Charter', phone: '+44 1603 518 118', email: 'charter@saxonair.com', website: 'https://www.saxonair.com', notes: '',
    airports: 'EGSH Norwich, EGKB Biggin Hill, EGLF Farnborough, EGSS Stansted', fleet: 'Phenom 300 (2), Learjet 45XR (2), Citation XLS+, CJ1+, CJ1 ; hélicoptères A109SP et H125',
    categories: ['Jet très léger', 'Jet léger', 'Jet léger supérieur'],
    aircraft: [['phenom300', '', 2], ['lj45', '', 2, 'Learjet 45XR'], ['xls', '', 1, 'Citation XLS+']], sources: [CB('Saxon Air Charter', 123159)] },
  { name: 'Air Charter Scotland', phone: '+44 203 598 5392', email: 'info@aircharterscotland.com', website: 'https://www.aircharterscotland.com', notes: '',
    airports: 'EGSS Stansted, EGGW Luton, EGBB Birmingham, LFMN Nice, LPFR Faro, ENGM Oslo', fleet: 'Challenger 350 (2), Citation XL (2), Legacy 650, Legacy 500, Citation Latitude',
    categories: ['Jet léger supérieur', 'Jet moyen', 'Jet moyen supérieur', 'Gros porteur'],
    aircraft: [['cl350', '', 2], ['xls', '', 2, 'Citation XL'], ['legacy600', '', 1, 'Legacy 650'], ['legacy500', '', 1], ['latitude', '', 1]], sources: [CB('Air Charter Scotland', 1387)] },
  { name: 'Chartright Air Group', phone: '+1 800 595 9395', sources: [{ label: 'Chartright, contact', url: 'https://chartright.com/contact/' }] },
  { name: 'Skyservice Business Aviation', phone: '+1 888 759 7591', sources: [{ label: 'Skyservice, contact', url: 'https://www.skyservice.com/contact/' }] },
  { name: 'Líder Aviação', phone: '0800 970 2020 (numéro gratuit au Brésil)', sources: [{ label: 'Líder Aviação, site officiel', url: 'https://www.lideraviacao.com.br/' }] },
  { name: 'Aerolíneas Ejecutivas (ALE)', phone: '+52 722 279 1718', email: 'info@ale.mx', notes: 'Numéro gratuit au Mexique : 800 712 0414.', sources: [{ label: 'Aerolíneas Ejecutivas, site officiel', url: 'https://www.aerolineasejecutivas.com/' }] },
  { name: 'Luxaviation France', airports: 'LFPB (3 rue de Londres, 93350 Le Bourget), LFMD (Cannes Mandelieu)', sources: [{ label: 'Luxaviation, Paris', url: 'https://www.luxaviation.com/location/paris/' }] }
];

// Merge the updates into a seed list (by name, case-insensitive). Notes '' clears the "à compléter" note.
export function applyOperatorUpdates(seed, updates = OPERATOR_UPDATES) {
  const norm = s => String(s || '').trim().toLowerCase();
  const byName = new Map(updates.map(u => [norm(u.name), u]));
  return seed.map(o => {
    const u = byName.get(norm(o.name));
    if (!u) return o;
    const known = new Set((o.sources || []).map(s => s.url));
    return { ...o, ...u, checkedOn: CHECKED, aircraft: u.aircraft || o.aircraft, sources: [...(o.sources || []), ...(u.sources || []).filter(s => !known.has(s.url))] };
  });
}
