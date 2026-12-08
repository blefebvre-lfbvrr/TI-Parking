# Méthode, sources et limites

## Documents analysés

| Document | Usage | Confiance |
|---|---|---|
| `references_materiel/Parking_Mega.ino` (v4, 08/12/2026) | Brochage de la Mega, fonctionnement, scénarios | Référence principale |
| `references_materiel/Parking_NodeMCU.ino` | Réception série, serveur web, format de la trame | Référence |
| Schéma de câblage de la Mega (image 2) | Brochage, pont diviseur, alimentation 3,3 V du RC522 | Concorde broche par broche avec le code v4 |
| Vue de dessus cotée (image 3) | Implantation, mention de l'alimentation USB | Texte seulement pour l'électronique |
| Vue éclatée de la maquette (image 4) | Contenu du local technique | Indicatif |
| Photo d'ambiance (image 1) | Non utilisée comme preuve (Arduino UNO, 8 places, HC-SR04) | Illustration non contractuelle |
| `CLAUDE.md` (10/11/2026) | Contexte du projet | Antérieur au code v4 : 2 Mega, HC-12, 1 capteur par place, tout cela remplacé |

## Statuts

- **Confirmé** : le schéma de câblage et le code v4 donnent la même broche.
- **Déduit** : une seule source, ou une déduction technique (par exemple le trou exact d'une résistance sur la breadboard).
- **À vérifier** : hypothèse de représentation ou information manquante. Ces branchements sont exclus des instructions validées du guide.

Aucun statut ne signifie « contrôlé sur le matériel ». Aucun composant ni branchement n'a été inventé. Quand une représentation était nécessaire sans information (par exemple la position physique des ports sur le shield Grove), elle est marquée « à vérifier » ou « schématique ».

## Écart avec le cahier des charges : capteurs infrarouges

La consigne indique deux capteurs infrarouges et plus de capteur par place. Le code v4 et le schéma utilisent pour l'entrée et la sortie un couple **laser + photorésistance** (A0 et A6), plus un **capteur à ultrasons à une broche** (D2) sur la place PMR. Aucun capteur infrarouge n'apparaît dans les fichiers fournis : l'interface montre donc ce que disent le code et le schéma, et signale l'écart comme point de vigilance.

## Modèles 3D

Les modèles sont construits en code (`src/models/`), à partir des dimensions publiées des cartes :

- Mega 101,6 × 53,34 mm et pas de 2,54 mm ;
- NodeMCU 49 × 26 mm ;
- RC522 60 × 39 mm ;
- servo SG90, etc.

Les marquages sont dessinés par le navigateur. La position de chaque broche dans la 3D est calculée avec les mêmes constantes que le modèle, donc les câbles aboutissent sur la bonne broche. Le shield Grove est représenté de façon schématique (référence exacte inconnue). Aucun élément décoratif inventé (logo, puce non documentée) n'a été ajouté.

## Vérifications effectuées

- Contrôle de types TypeScript strict et compilation de production.
- Parcours automatisé de tous les modes dans Chromium (Playwright), version compilée comprise :
  - console sans erreur ;
  - captures de chaque mode, d'une fiche, d'une sélection de câble et de l'inspection ;
  - formats téléphone (iPhone 13) et tablette (iPad).
- Concordance des broches : chaque branchement de `connections.ts` cite la ligne du code et/ou le schéma.
- Sécurité :
  - aucun nom de réseau, mot de passe ou UID de badge dans `src/`, `docs/` ou `dist/` ;
  - les fichiers `.ino` ne sont pas copiés dans le site.

Non vérifiable ici : Safari et Firefox réels (testés uniquement via le moteur Chromium), rendu sur GPU réel (rendu logiciel SwiftShader utilisé pour les tests).

## Point de sécurité hors de cette interface

Le dépôt GitHub est **public**. Le fichier `references_materiel/Parking_NodeMCU.ino` contient le nom et le mot de passe du point d'accès Wi-Fi en clair. Ce fichier n'a pas été modifié (consigne : ne pas toucher aux programmes électroniques).

Conseil à transmettre à l'équipe Arduino :

- changer le mot de passe sur la carte ;
- ou rendre le dépôt privé ;
- ou remplacer la valeur par un fichier `secrets.h` non versionné.
