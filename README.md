# One Sky CRM

CRM de bureau pour broker en aviation d'affaires, pour Windows et macOS. Il est réglé pour le courtage de vols ; l'exploitation et la vente d'appareils peuvent s'activer dans Réglages.

## Ce que fait la version 1

| Onglet | Contenu |
| --- | --- |
| Vue d'ensemble | Affaires en cours, montant pondéré, prochains vols, factures en retard, devis à relancer, alertes équipage |
| Devis | Nouveau devis à partir du départ, de l'arrivée et du nombre de passagers : distance calculée, opérateurs dont un appareil convient (places, rayon d'action, Wi-Fi, toilettes, catering), classés par vol sans escale et proximité de leur base, avec demande de cotation par e-mail ; tableau des demandes en cours |
| Opérateurs | Annuaire des opérateurs à contacter : localisation, CTA, flotte, particularités, audits de sécurité, votre note, fourchette de prix du marché, historique de leurs cotations |
| FBO | Terminaux et salons privés : aéroport, prestations, tarifs publiés (sinon sur devis), contacts ; choix du FBO de départ et d'arrivée dans chaque affaire |
| Clients | Fiches clients avec leurs affaires, vols et factures |
| Planning | Vols avec appareil et équipage, conflits signalés, disponibilité de la flotte sur 14 jours |
| Équipages | Heures de vol sur 28 jours (limite européenne de 100 h), échéances de licence et de visite médicale |
| Suivi des devis | Devis classés Devis, Envoyés, Validés, Effectués, passage d'un statut au suivant, export PDF ; encaissements, impayés et factures |
| Croissance | Affaires conclues par activité, meilleurs clients, taux de réussite |
| Flotte | Liste des opérateurs avec leurs modèles ; le bouton « Voir les appareils » montre chaque modèle avec une vraie photo du modèle (Wikimedia Commons, licence libre, auteur et licence affichés ; remplaçable par votre propre photo ; un dessin hors connexion) avec le rayon d'action (km et NM), les passagers, le Wi-Fi, la cabine (hauteur, largeur, longueur) et les toilettes, avec les sources ; filtre « distance du vol » |
| Réglages | En-tête des devis, taux du dollar, sauvegardes, données d'exemple |

**Annuaires de départ :** environ 120 opérateurs réels (France, Afrique dont le Maroc, l'Égypte, le Nigeria, le Kenya et l'Afrique du Sud, Europe dont VistaJet, Amériques), leurs appareils avec le rayon d'action de chaque type, et une vingtaine de FBO, tous avec leurs sources publiques et la date de vérification. Les e-mails, téléphones et tarifs ne sont remplis que lorsqu'une source publique les donne ; sinon la fiche indique « à compléter » ou « sur devis ». Les audits de sécurité (ARGUS, Wyvern, IS-BAO) ne sont pas pré-remplis. La fourchette de prix par catégorie vient du guide public de LunaJets (novembre 2026) et ne remplace pas la cotation de l'opérateur.

**Devises :** chaque affaire, devis et facture garde sa devise (euro, dollar ou franc CFA). Les totaux sont convertis dans la devise choisie en haut à droite. Le franc CFA suit la parité fixe (1 € = 655,957 FCFA) ; le taux du dollar se règle dans Réglages.

**Données :** tout reste sur l'ordinateur, dans un fichier `aerodesk-data.json` du dossier de l'application (Réglages > Ouvrir le dossier des données). Une copie datée est gardée chaque jour pendant 14 jours, et on peut exporter ou restaurer une sauvegarde.

## Installer

Téléchargement direct de la dernière version, sans compte GitHub :

- **Windows :** [OneSkyCRM-Setup.exe](https://github.com/Pekarga/CRM/releases/latest/download/OneSkyCRM-Setup.exe). Windows peut afficher « Windows a protégé votre ordinateur » : cliquez sur *Informations complémentaires*, puis *Exécuter quand même*.
- **macOS :** [OneSkyCRM.dmg](https://github.com/Pekarga/CRM/releases/latest/download/OneSkyCRM.dmg) (Mac Intel et Apple Silicon). L'application n'est pas encore signée par Apple : au premier lancement, faites clic droit sur One Sky CRM > *Ouvrir*. Si macOS indique que l'application est endommagée, lancez dans le Terminal `xattr -cr "/Applications/One Sky CRM.app"`.

Toutes les versions : [page des versions](https://github.com/Pekarga/CRM/releases). Pour publier une nouvelle version, augmentez `version` dans `package.json` sur la branche principale : GitHub fabrique les deux installateurs et crée la page de la version.

Signer l'application (certificat Apple Developer et certificat Windows) supprimera ces avertissements ; c'est à prévoir avant de la diffuser à d'autres personnes.

## Développer

```bash
npm install
npm test          # règles métier et stockage
npm start         # construit l'interface et ouvre l'application
npm run dev       # interface seule dans le navigateur (données en mémoire du navigateur)
npm run dist:win  # installateur Windows (sur Windows)
npm run dist:mac  # installateur macOS (sur un Mac)
```

- `electron/` : fenêtre, stockage du fichier de données, export PDF.
- `src/lib/domain.js` : règles métier (devises, statuts de facture, heures d'équipage, conflits de planning).
- `src/views/` : un fichier par onglet.
