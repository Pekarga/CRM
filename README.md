# AeroDesk

CRM de bureau pour l'aviation d'affaires, pour Windows et macOS. Il suit trois activités dans un même outil : le courtage de vols (broker), l'exploitation (opérateur) et la vente d'appareils.

## Ce que fait la version 1

| Onglet | Contenu |
| --- | --- |
| Vue d'ensemble | Affaires en cours, montant pondéré, prochains vols, factures en retard, devis à relancer, alertes équipage |
| Pipeline | Un tableau par activité, cartes déplaçables d'une étape à l'autre, fiche d'affaire, création de devis |
| Clients | Fiches clients avec leurs affaires, vols et factures |
| Planning | Vols avec appareil et équipage, conflits signalés, disponibilité de la flotte sur 14 jours |
| Équipages | Heures de vol sur 28 jours (limite européenne de 100 h), échéances de licence et de visite médicale |
| Finance | Encaissements, impayés par ancienneté, factures, devis et export PDF |
| Croissance | Affaires conclues par activité, meilleurs clients, taux de réussite |
| Flotte | Appareils exploités, partenaires, à vendre et vendus |
| Réglages | En-tête des devis, taux du dollar, sauvegardes, données d'exemple |

**Devises :** chaque affaire, devis et facture garde sa devise (euro, dollar ou franc CFA). Les totaux sont convertis dans la devise choisie en haut à droite. Le franc CFA suit la parité fixe (1 € = 655,957 FCFA) ; le taux du dollar se règle dans Réglages.

**Données :** tout reste sur l'ordinateur, dans un fichier `aerodesk-data.json` du dossier de l'application (Réglages > Ouvrir le dossier des données). Une copie datée est gardée chaque jour pendant 14 jours, et on peut exporter ou restaurer une sauvegarde.

## Installer

Chaque envoi sur GitHub fabrique les installateurs (onglet **Actions** du dépôt, puis le dernier passage réussi, rubrique *Artifacts*) :

- **Windows :** `AeroDesk-Windows` contient le `.exe` d'installation. Windows peut afficher « Windows a protégé votre ordinateur » : cliquez sur *Informations complémentaires*, puis *Exécuter quand même*.
- **macOS :** `AeroDesk-macOS` contient le `.dmg` (Mac Intel et Apple Silicon). L'application n'est pas encore signée par Apple : au premier lancement, faites clic droit sur AeroDesk > *Ouvrir*. Si macOS indique que l'application est endommagée, lancez dans le Terminal `xattr -cr /Applications/AeroDesk.app`.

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
