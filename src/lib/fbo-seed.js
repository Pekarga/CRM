// Business aviation terminals (FBO) and private lounges, from public sources (December 2026).
// Fees are only filled when the FBO or the airport publishes them, with the source; otherwise "sur devis".

const CHECKED = '2026-12-03';
const fbo = f => ({
  network: '', airport: '', airportName: '', city: '', country: '', address: '', phone: '', email: '', website: '',
  hours: '', services: '', fees: '', myRating: 0, notes: '', sources: [], checkedOn: CHECKED, seeded: true, ...f
});
const TODO = 'Téléphone et e-mail à compléter.';

import { FBO_NEW, applyFboUpdates } from './fbo-update-2026-12.js';

const BASE_FBO_SEED = [
  // Afrique
  fbo({ name: 'Jetex Marrakech', network: 'Jetex', airport: 'GMMX / RAK', airportName: 'Marrakech Ménara', city: 'Marrakech', country: 'Maroc', hours: '24 h/24',
    services: 'Terminal VIP (premier d’Afrique du Nord), douane et immigration au FBO, salon exécutif, salon équipage, traiteur, conciergerie, carburant, hôtels équipage, transport VIP, permis de survol et d’atterrissage, maintenance, parking avions et voitures',
    website: 'https://www.jetex.com/network/marrakech-morocco/', notes: TODO,
    sources: [{ label: 'Jetex, FBO de Marrakech', url: 'https://www.jetex.com/network/marrakech-morocco/' }, { label: 'Aviation Week, terminal VIP de Marrakech', url: 'https://aviationweek.com/air-transport/airports-networks/jetex-inaugurates-north-africas-first-vip-terminal-marrakech' }] }),
  fbo({ name: 'Jetex Abidjan', network: 'Jetex', airport: 'DIAP / ABJ', airportName: 'Félix-Houphouët-Boigny', city: 'Abidjan', country: 'Côte d’Ivoire',
    services: 'FBO ouvert en 2018 (exploitant exclusif du terminal d’aviation d’affaires)', notes: TODO,
    sources: [{ label: 'Forbes Afrique, jets privés en Afrique (août 2026)', url: 'https://forbesafrique.com/jets-prives-lafrique-change-dechelle/' }, { label: 'Business Air News, juillet 2018', url: 'https://www.businessairnews.com/mag_story.html?ident=13849' }] }),
  fbo({ name: 'FCG Ops Africa (Astra Aviation)', airport: 'DIAP / ABJ', airportName: 'Félix-Houphouët-Boigny', city: 'Abidjan', country: 'Côte d’Ivoire', services: 'Assistance au sol et FBO', notes: TODO,
    sources: [{ label: 'Business Air News, juillet 2018', url: 'https://www.businessairnews.com/mag_story.html?ident=13849' }] }),
  fbo({ name: 'ExecuJet Lagos', network: 'Luxaviation / ExecuJet', airport: 'DNMM / LOS', airportName: 'Murtala Muhammed', city: 'Lagos', country: 'Nigeria', services: 'FBO, affrètement, gestion et maintenance', notes: TODO,
    sources: [{ label: 'Luxaviation, FBO de Lagos', url: 'https://www.luxaviation.com/about/locations/lagos-fbo/' }] }),
  fbo({ name: 'McDan Private Jet Terminal', network: 'McDan Group', airport: 'DGAA / ACC', airportName: 'Kotoka', city: 'Accra', country: 'Ghana', services: 'Terminal privé pour jets d’affaires', notes: TODO,
    sources: [{ label: 'MyJoyOnline, terminal privé McDan', url: 'https://myjoyonline.com/mcdan-aviation-outdoors-ultra-modern-private-jet-terminal' }] }),
  fbo({ name: 'ExecuJet Johannesburg', network: 'Luxaviation / ExecuJet', airport: 'FALA / HLA', airportName: 'Lanseria', city: 'Johannesburg', country: 'Afrique du Sud', services: 'FBO, douane, maintenance', notes: TODO,
    sources: [{ label: 'ExecuJet, Johannesburg', url: 'https://execujet.com/?p=1603' }, { label: 'SkyVector, ExecuJet Johannesburg', url: 'https://skyvector.com/fbo/FALA/ExecuJet-Johannesburg' }] }),
  fbo({ name: 'Fireblade Aviation', airport: 'FAOR / JNB', airportName: 'O.R. Tambo', city: 'Johannesburg', country: 'Afrique du Sud', services: 'Terminal privé avec douane et immigration sur place', notes: TODO,
    sources: [{ label: 'AIN, Fireblade (2018)', url: 'https://backend.ainonline.com/aviation-news/business-aviation/2018-12-12/fireblade-aviation-offers-private-gateway-africa' }] }),
  fbo({ name: 'Signature Aviation Cape Town', network: 'Signature Aviation', airport: 'FACT / CPT', airportName: 'Le Cap', city: 'Le Cap', country: 'Afrique du Sud', notes: TODO,
    sources: [{ label: 'FlightAware, Signature Aviation CPT', url: 'https://flightaware.com/resources/airport/FACT/services/FBO/Signature_Aviation_CPT' }] }),

  // Europe
  fbo({ name: 'AviaVIP Bordeaux', network: 'AviaVIP', airport: 'LFBD / BOD', airportName: 'Bordeaux-Mérignac', city: 'Bordeaux', country: 'France', hours: '7 h à 21 h, disponible 24 h/24 sur demande',
    phone: '+33 5 40 54 97 95', email: 'nicolas.vloeberghs@aviavip.com', website: 'https://aviavip.com/network/bordeaux-fbo/', services: 'Terminal d’aviation d’affaires de l’aéroport',
    sources: [{ label: 'Aéroport de Bordeaux, transport aérien à la demande', url: 'https://www.bordeaux.aeroport.fr/professionnels/entreprises/transport-aerien-la-demande' }] }),
  fbo({ name: 'Dassault Falcon Service', network: 'Dassault', airport: 'LFPB / LBG', airportName: 'Paris-Le Bourget', city: 'Le Bourget', country: 'France', services: 'FBO, maintenance Falcon, affrètement', notes: TODO,
    sources: [{ label: 'Acukwik, FBO Dassault Falcon Service', url: 'https://acukwik.com/FBO-Listing/LFPB/DASSAULT-FALCON-SERVICE' }] }),
  fbo({ name: 'Signature Aviation Paris', network: 'Signature Aviation', airport: 'LFPB / LBG', airportName: 'Paris-Le Bourget', city: 'Le Bourget', country: 'France', notes: TODO,
    sources: [{ label: 'Acukwik, Signature Aviation LFPB', url: 'https://acukwik.com/Basic-Info/LFPB/SIGNATURE-AVIATION' }] }),
  fbo({ name: 'Jetex Le Bourget', network: 'Jetex', airport: 'LFPB / LBG', airportName: 'Paris-Le Bourget', city: 'Le Bourget', country: 'France', notes: TODO,
    sources: [{ label: 'Acukwik, Jetex Le Bourget', url: 'https://acukwik.com/Basic-Info/LFPB/JETEX-LE-BOURGET' }] }),
  fbo({ name: 'Universal Aviation Paris', network: 'Universal Aviation', airport: 'LFPB / LBG', airportName: 'Paris-Le Bourget', city: 'Le Bourget', country: 'France', notes: TODO,
    sources: [{ label: 'Universal Aviation, fiche LFPB', url: 'https://www.universalaviation.aero/location-downloadables/lfpb/LFPB_France_Paris_SalesTool.pdf' }] }),
  fbo({ name: 'ExecuJet Paris', network: 'Luxaviation / ExecuJet', airport: 'LFPB / LBG', airportName: 'Paris-Le Bourget', city: 'Le Bourget', country: 'France', notes: TODO,
    sources: [{ label: 'Acukwik, ExecuJet Paris', url: 'https://acukwik.com/Basic-Info/LFPB/EXECUJET-PARIS' }] }),
  fbo({ name: 'Jet Aviation Paris', network: 'Jet Aviation', airport: 'LFPB / LBG', airportName: 'Paris-Le Bourget', city: 'Le Bourget', country: 'France', notes: TODO,
    sources: [{ label: 'Jet Aviation, Paris', url: 'https://www.jetaviation.com/location/paris/' }] }),
  fbo({ name: 'BSCA Business Aviation (terminal aviation générale)', network: 'Aéroport de Charleroi', airport: 'EBCI / CRL', airportName: 'Bruxelles-Charleroi', city: 'Charleroi (Jumet)', country: 'Belgique', address: 'Bâtiment S6, rue des Fusillés 21, B-6040 Jumet',
    services: 'Assistance au sol, nettoyage cabine, groupe de parc, contrôle de sûreté, dégivrage',
    fees: 'Assistance de base par rotation, HT : 384,93 € (3 à 6 t), 429,26 € (6 à 10 t), 478,24 € (10 à 13 t), 548,24 € (13 à 15 t), 620,56 € (15 à 20 t), 691,72 € (20 à 24 t), 890,01 € (24 à 34 t), 1 260,95 € (34 à 44 t). Majoration de 50 % la nuit (19 h 30 à 7 h) et le week-end. Atterrissage 13,63 €/t, stationnement 3,15 €/t/24 h, redevance passager 10,07 €. Grille 2023.',
    notes: 'Tarifs 2023 publiés par l’aéroport, modifiables à tout moment : confirmer avant devis. Contact à compléter.',
    sources: [{ label: 'Aéroport de Charleroi, tarifs d’assistance 2023', url: 'https://www.brussels-charleroi-airport.com/sites/default/files/inline-files/GAT%20HANDLING%20PRICES%202023%20-%20sans%20contact.pdf' }] }),
  fbo({ name: 'Aéroport Dole-Jura (assistance en escale)', network: 'Edeis', airport: 'LFGJ / DLE', airportName: 'Dole-Jura', city: 'Dole', country: 'France',
    phone: '+33 3 84 72 87 25', email: 'operations.dole@edeis.com', website: 'https://dole.aeroport.fr',
    services: 'Assistance au sol, agent, groupe de parc, dégivrage, ouverture hors horaires',
    fees: 'Assistance par catégorie, HT : 55 € (1 à 5 t), 110 € (5 à 7 t), 158 € (7 à 10 t), 183 € (10 à 17 t), 364 € (17 à 25 t), 550 € (25 à 45 t). Stationnement 0,90 €/t/h (2 premières heures offertes). Ouverture de 19 h à 9 h : 420 €/h. Majoration de 25 % de 21 h à 6 h. Guide tarifaire 2025.',
    notes: 'Standard : +33 3 84 72 18 53, dole.aeroport@edeis.com.',
    sources: [{ label: 'Aéroport Dole-Jura, guide tarifaire d’assistance 2025', url: 'https://dole.aeroport.fr/wp-content/uploads/sites/14/2025/06/Dole-FBO-HANDLING-fees-2025.pdf' }] }),
  fbo({ name: 'DC Aviation Stuttgart', network: 'DC Aviation', airport: 'EDDS / STR', airportName: 'Stuttgart', city: 'Stuttgart', country: 'Allemagne', address: 'Flughafen Stuttgart 1, 70629 Stuttgart',
    phone: '+49 711 93306 0', email: 'sales@dc-aviation.com', website: 'https://www.dc-aviation.com/en/stuttgart', services: 'FBO, affrètement, gestion',
    sources: [{ label: 'DC Aviation, Stuttgart', url: 'https://www.dc-aviation.com/en/stuttgart' }, { label: 'DC Aviation, affrètement', url: 'https://dc-aviation.com/en/executive-charter' }] }),

  // Amériques
  fbo({ name: 'Signature Aviation Teterboro', network: 'Signature Aviation', airport: 'KTEB / TEB', airportName: 'Teterboro', city: 'New York (Teterboro)', country: 'États-Unis', notes: TODO,
    sources: [{ label: 'Acukwik, Signature Aviation West KTEB', url: 'https://acukwik.com/Basic-Info/KTEB/SIGNATURE-AVIATION-WEST' }] }),
  fbo({ name: 'Signature Aviation Van Nuys', network: 'Signature Aviation', airport: 'KVNY / VNY', airportName: 'Van Nuys', city: 'Los Angeles (Van Nuys)', country: 'États-Unis', notes: TODO,
    sources: [{ label: 'FlightAware, Signature Aviation VNY East', url: 'https://www.flightaware.com/resources/airport/KVNY/services/FBO/Signature_Aviation_VNY_-_East' }] }),
  fbo({ name: 'Clay Lacy Van Nuys', network: 'Clay Lacy', airport: 'KVNY / VNY', airportName: 'Van Nuys', city: 'Los Angeles (Van Nuys)', country: 'États-Unis', notes: TODO,
    sources: [{ label: 'FlightAware, Clay Lacy Aviation KVNY', url: 'https://ko.flightaware.com/resources/airport/KVNY/services/Service/Clay_Lacy_Aviation' }] }),
  fbo({ name: 'Skyservice Toronto', network: 'Skyservice', airport: 'CYYZ / YYZ', airportName: 'Toronto Pearson', city: 'Toronto', country: 'Canada', notes: TODO,
    sources: [{ label: 'Bombardier, SkyService FBO YYZ', url: 'https://ir.bombardier.com/en/node/1511' }] }),
  fbo({ name: 'Líder Aviação São Paulo', network: 'Líder Aviação', airport: 'SBSP / CGH', airportName: 'Congonhas', city: 'São Paulo', country: 'Brésil', notes: TODO,
    sources: [{ label: 'FlightAware, Líder Aviação SBSP', url: 'https://www.flightaware.com/resources/airport/SBSP/services/FBO/Lider_Avia%C3%A7%C3%A3o' }] }),
  fbo({ name: 'Líder Aviação Rio de Janeiro', network: 'Líder Aviação', airport: 'SBJR', airportName: 'Jacarepaguá', city: 'Rio de Janeiro', country: 'Brésil', notes: TODO,
    sources: [{ label: 'FlightAware, Líder Aviação SBJR', url: 'https://flightaware.com/resources/airport/SBJR/services/FBO/Lider_Aviação' }] })
];

export const FBO_SEED = applyFboUpdates([...BASE_FBO_SEED, ...FBO_NEW]);
