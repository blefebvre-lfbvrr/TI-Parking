# Maquette 3D du parking : analyse et plan général (phases 1 et 2)

Version v0 du 08/12/2026. **Document à valider avant toute modélisation définitive.**
Plan associé : `plan_implantation_v0.png`, produit par `plan_implantation.py`, qui est paramétrable.

## 1. Sources analysées et cohérence

| Source | Ce qu'elle apporte | Fiabilité pour la conception |
|---|---|---|
| Photo 1, maquette « Hot Wheels » | Ambiance : asphalte, marquages, borne, barrière rayée, LCD, grillage | **Illustration seulement.** Elle montre une Arduino **UNO**, 8 places, une seule voie avec une seule barrière et un panneau de marque déposée. Aucune cote n'en est tirée |
| Schéma de câblage | Liste réelle des composants et leur type (Grove ou Dupont) | Bonne pour la liste. Aucune dimension |
| Vue de dessus cotée | Socle de 500 × 350 mm, places de 55 × 100 mm, place PMR de 75 × 100 mm, deux voies, local technique de 200 × 92 mm | Bonne, c'est la base du plan v0 |
| Vue éclatée | Socle en carton plume de 5 mm, marquages peints ou imprimés, éléments posés, local technique | Montre une solution « bas coût » non imprimée en 3D |
| `CLAUDE.md` (Benjamin, 10/11) | Deux cartes Mega, 2 capteurs HC-SR04 à la barrière, 1 capteur infrarouge par place | **Plus ancien que le schéma.** Il est en contradiction avec lui (voir les questions) |

Incohérences relevées :

1. **Position de la place PMR.** Elle est à droite (P5) sur la vue de dessus, à gauche sur la photo et dans la consigne. Le plan v0 la met à gauche, contre les voies.
2. **Nombre de cartes Mega.** Le schéma en montre une, `CLAUDE.md` en annonce deux. Cela change le volume du local technique.
3. **Capteurs.** Le schéma prévoit 2 paires laser et LDR plus 1 ultrason PMR, sans aucun capteur sur les places ordinaires. Je suis le schéma et n'ajoute aucun capteur.
4. **Modèle d'ultrason.** Le schéma indique un port Grove avec un seul signal SIG, donc probablement un *Grove Ultrasonic Ranger*. La photo montre un HC-SR04, qui a 4 broches et un autre encombrement.
5. **Terre-plein.** Sur la vue de dessus, il mesure environ 15 mm et doit recevoir le laser d'entrée et la LDR de sortie dos à dos. C'est trop étroit : le plan v0 le porte à 25 mm.

## 2. Composants à intégrer mécaniquement

| Composant | Emplacement | Dimensions |
|---|---|---|
| Arduino Mega et Grove Mega Shield | Local technique | Mega R3 : 101,6 × 53,3 mm d'après la spécification officielle, à vérifier car les clones varient. Hauteur avec le shield : **à mesurer** |
| NodeMCU ESP8266 | Local technique | **À mesurer** : la version Amica fait environ 49 × 26 mm, la version LoLin environ 58 × 31 mm |
| Breadboard avec le pont 1 kΩ / 2 kΩ | Local technique | **À mesurer** : mini ou demi-format |
| Lecteur RFID (RC522 probable) | Borne d'entrée | **À mesurer** |
| Clavier 4×4 | Borne d'entrée | **À mesurer**, et préciser s'il est souple (membrane) ou rigide |
| Écran LCD RGB Grove | Borne d'entrée | **À mesurer** |
| LED verte, LED rouge, buzzer (Grove) | Borne d'entrée | **À mesurer** : taille du module et entraxe des trous |
| 2 servomoteurs (fils orange, rouge, marron) | Boîtiers de barrière | **À mesurer** : SG90 ou MG90S ? Mesurer aussi les pattes et l'axe |
| 2 lasers (alimentation seule) | Voies, à 20 mm après le pivot | **À mesurer** : diamètre du tube et longueur |
| 2 LDR (module avec signal D1) | Voies, face au laser | **À mesurer** |
| Ultrason de la place PMR | Fond de la place PMR | **À mesurer** |

Règle appliquée : tant qu'une cote est inconnue, le support est modélisé comme un **gabarit paramétrique provisoire**, nommé `*_PROVISOIRE`. Il n'est jamais exporté comme pièce définitive.

## 3. Implantation proposée (v0)

Origine au coin avant gauche. X va de 0 à 500 mm, Y va de 0 à 350 mm vers le fond.

| Zone | X (mm) | Y (mm) | Remarque |
|---|---|---|---|
| Voie d'entrée | 0 à 175 | 90 à 150 | Largeur 60 mm |
| Terre-plein | 0 à 175 | 150 à 175 | 25 mm, contre 15 mm sur la vue de dessus |
| Voie de sortie | 0 à 175 | 175 à 235 | Largeur 60 mm |
| Pivots des barrières | 110 | Boîtiers hors des voies | Bras d'environ 62 mm qui se lève à la verticale |
| Faisceaux laser | environ 130 | En travers de chaque voie | Hauteur proposée : 12 mm au-dessus de la chaussée |
| Place PMR | 175 à 250 | 238 à 338 | 75 × 100 mm, ultrason au fond |
| Places P1 à P4 | 250 à 470 | 238 à 338 | 55 × 100 mm chacune |
| Allée | 175 à 494 | 100 à 238 | Profondeur 138 mm, sens unique en boucle |
| Local technique | 290 à 490 | 8 à 100 | 200 × 92 mm, toit amovible ventilé |
| Borne d'entrée | 15 à 80 | 15 à 70 | En façade avant, accessible au public pendant la démo |
| Bordures | Fond et côté droit | Largeur 6 mm | |

Vérifications de circulation, en attendant la mesure des voitures :

- Une voiture 1:64 mesure environ 70 à 80 mm sur 30 à 35 mm, ce qui reste **à mesurer**. Avec une place de 55 mm, il reste plus de 10 mm de chaque côté pour la saisir à la main.
- Le rayon de braquage d'une voiture réelle (environ 5,5 m) donne 86 mm à l'échelle 1:64. L'allée de 138 mm permet de sortir des places ordinaires. En revanche, un demi-tour d'un seul tenant demanderait environ 170 mm. On ne peut pas non plus entrer directement dans la place PMR depuis la voie d'entrée, il faut une manœuvre. Les voitures étant poussées à la main, ce n'est pas bloquant, mais c'est à savoir.
- L'ultrason a une portée minimale d'environ 3 cm (valeur courante, à confirmer selon le modèle). Une butée de roue placée à 30 mm du capteur l'empêche de mesurer trop près.

## 4. Stratégie de conception

- **Scripts `bpy`** reproductibles, avec tous les paramètres dans un seul fichier `params.py`. Ils s'exécutent en mode sans interface ici (module `bpy` 5.3.1), ou dans Blender 5.3.1 sur votre PC. BlendRelay n'est pas joignable depuis cette session dans le cloud.
- Collections Blender prévues : `01_Base`, `02_Modules`, `03_Places`, `04_Marquages`, `05_Barrieres`, `06_Supports_capteurs`, `07_Supports_electronique`, `08_Cables`, `09_Local_technique`, `10_Vehicules_reference`, `11_Deco`.
- Socle creux : un plateau de 2 mm, avec en dessous des nervures de 18 mm qui forment les **canaux de câbles**. Un trou de 10 mm traverse le plateau sous chaque capteur.
- Barrière : un boîtier en deux coques. Le servo s'y glisse par le haut et se maintient par ses pattes, avec 2 vis. Le bras se clipse sur le palonnier. Un couvercle se démonte sans outil.
- Laser et LDR : chacun dans un support à **lumière oblongue de ±3 mm**, pour un réglage en hauteur et en position. La LDR est placée au fond d'un tube pare-lumière, pour limiter la lumière ambiante.
- Local technique : un bâtiment au-dessus du socle, avec des fentes d'aération et un toit maintenu par aimants ou par clips. Les ouvertures pour l'USB de la Mega, sa prise d'alimentation et l'USB de la NodeMCU sont côté bord. Les câbles descendent sous le plateau par une trappe.

## 5. Découpage pour l'impression (Bambu Lab A1, 256 × 256 mm)

- **4 modules de 250 × 175 mm** (A, B, C, D). Les découpes sont placées sur des lignes du marquage : X = 250 sur la ligne entre PMR et P1, Y = 175 sur la rive de la voie de sortie.
- Assemblage : des **clés « papillon » (doubles queues d'aronde) insérées par en dessous** dans les nervures, imprimées à part. Il n'y a aucun ergot qui dépasse, donc les modules restent dans 250 mm. Deux pions assurent l'alignement à chaque jonction, et les **bordures vissées en M3** chevauchent les joints. Pour démonter, on retire les clés.
- Impression **face visible contre le plateau texturé PEI**. On obtient un aspect asphalte naturel, sans support, puisque les nervures sont tournées vers le haut.
- Marquages, deux options selon votre équipement :
  - **avec AMS lite** : marquages blancs incrustés dans les 2 premières couches, à fleur de la surface ;
  - **sans AMS** : peinture au pochoir imprimé (marqueur Posca) ou vinyle adhésif découpé.
- Jeux de départ, à confirmer par des pièces de test :

  | Type d'assemblage | Jeu par côté |
  |---|---|
  | Serré | 0,10 mm |
  | Glissant (clés papillon, pions) | 0,20 mm |
  | Démontable (couvercles, servos) | 0,30 mm |

- Pièces de test à imprimer avant les modules, moins de 2 h au total :
  1. un peigne de tolérances ;
  2. une jonction réduite avec sa clé papillon ;
  3. un logement de servo ;
  4. un support laser et un support LDR ;
  5. un échantillon de marquage.
- Estimation **grossière** pour le socle : environ 600 g de PLA et 25 à 35 h d'impression. Avec les éléments, on atteint environ 800 g, soit presque une bobine. Ces valeurs sont à confirmer dans Bambu Studio. Si c'est trop, il existe une variante hybride : une plaque de MDF ou de carton plume avec uniquement les éléments imprimés.

## 6. Questions ouvertes

1. Plan v0 : faut-il valider, en particulier la place PMR à gauche contre les voies, le terre-plein de 25 mm et la borne en façade avant ?
2. Voitures : mesurer 3 à 5 modèles (longueur, largeur, hauteur, garde au sol).
3. Composants du §2 : donner la référence exacte et les cotes au pied à coulisse. Les entraxes de trous sont prioritaires.
4. Matériel : combien de cartes Mega (1 ou 2) ? Les capteurs de place ordinaire sont-ils bien abandonnés ?
5. Impression : l'A1 a-t-elle l'AMS lite ? Quels filaments et quelles couleurs sont disponibles ? Quel budget en grammes et en heures ?
6. Visserie disponible : vis M3, inserts à chaud, aimants de 6 × 2 mm ?
7. Socle : entièrement imprimé (proposition v0) ou variante hybride MDF / carton plume ?
