# Maquette 3D du parking intelligent (Groupe 1, Gr_C)

Conception mécanique de la maquette physique : socle modulaire imprimable sur une Bambu Lab A1 avec AMS lite. Le jumeau numérique, la page web et les programmes Arduino ne font pas partie de ce dossier.

**Version actuelle : v02.** Par rapport à la v01, le vissage se fait directement dans le plastique, les bossages passent à Ø 8 mm et un bloc d'essai de vissage est ajouté. Elle comprend la base, la modularisation, les marquages et les pièces d'assemblage. Les supports de composants restent provisoires tant que les composants n'ont pas été mesurés.

## Dossiers

| Dossier | Contenu |
|---|---|
| `01_analyse/` | Analyse des documents et plan d'implantation v0 validé (`ANALYSE_ET_PLAN.md`, `plan_implantation_v0.png`) |
| `scripts/` | Génération reproductible avec Blender 5.3.1 (`bpy`). **Toutes les cotes sont dans `params.py`** |
| `blend/` | `maquette_vNN.blend` : une nouvelle version à chaque génération, aucune n'est écrasée |
| `stl/vNN/` | Un STL par pièce, déjà orienté pour l'impression |
| `rendus/` | Vue de dessus, perspective, dessous des modules, vue éclatée |
| `verif/` | Rapport de vérification automatique (`rapport_vNN.md`) |

## Régénérer la maquette

Les scripts s'exécutent soit avec le module Python `bpy` 5.3.1 (`pip install bpy`, Python 3.13), soit dans Blender 5.3.1 avec `blender -b -P script.py`. Depuis `scripts/`, lancer dans l'ordre :

```bash
python build_maquette.py
```

```bash
python checks.py
```

```bash
python export_stl.py
```

```bash
python render.py 48
```

Rôle de chaque script :

| Script | Rôle |
|---|---|
| `build_maquette.py` | Crée `blend/maquette_vNN.blend` |
| `checks.py` | Contrôle le maillage, les intersections, le volume d'impression, le mouvement des barrières et la masse |
| `export_stl.py` | Produit `stl/vNN/` |
| `render.py` | Produit les rendus Cycles (48 échantillons) |

Pour modifier une cote, on change `params.py` puis on relance les quatre scripts. Les objets du fichier .blend sont rangés en collections, de `01_Base` à `12_Pieces_test`.

## Pièces de la version v01

| Pièce | Nb | Fichier | Couleur | Masse à 100 % |
|---|---|---|---|---|
| Modules A, B, C, D (250 × 175 × 20) | 4 | `1_modules/Module_X.stl` | Gris foncé (asphalte) | env. 190 à 205 g chacun |
| Incrustations des modules | 9 | `1_modules/Module_X_marquage_*.stl` | Blanc, bleu, gris clair | env. 45 g au total |
| Clés papillon | 8 | `2_assemblage/Cle_papillon_*.stl` | Indifférente | 1,7 g chacune |
| Bordures vissées | 7 | `2_assemblage/Bordure_*.stl` | Gris clair | 3,7 à 9,9 g |
| Butées de roue | 5 | `3_finitions/Butee_roue_*.stl` | Gris clair | 0,5 à 0,8 g |
| Pièces de test | 7 | `0_pieces_test/` | Selon la pièce | 36 g |

Visserie : **17 vis M3 × 16 autotaraudeuses pour plastique**, à tête fraisée, **vissées directement dans le PLA, sans insert**. Elles fixent les bordures et passent dans des avant-trous de Ø 2,5 mm percés dans des bossages de Ø 8 mm. Visser à la main, sans serrer à fond. Un même trou supporte 5 à 10 démontages environ.

Total des pièces de la maquette : **environ 880 g de PLA calculés à 100 % de remplissage** d'après `verif/rapport_v01.md`. La masse réelle sera plus faible, mais elle **doit être confirmée dans Bambu Studio**, de même que les temps d'impression.

Ne sont **pas** exportés : les objets `*_PROVISOIRE`, c'est-à-dire les boîtiers et bras de barrière, les supports laser, LDR et ultrason, la borne et le local technique, ainsi que les blocs véhicules. Ils servent uniquement à vérifier l'encombrement.

## Paramètres d'impression recommandés (à valider sur les pièces de test)

- PLA, buse de 0,4 mm, couches de 0,2 mm, **plateau texturé PEI**.
- **Modules** :
  - charger `Module_X.stl` **et** ses `Module_X_marquage_*.stl` **ensemble**, puis répondre « Oui » à « charger comme un seul objet à plusieurs pièces » ;
  - affecter un filament de l'AMS à chaque pièce ;
  - la face asphalte est sur le plateau, donc les changements de couleur ne concernent que les 2 premières couches ;
  - 3 parois, remplissage gyroïde à 15 % ;
  - aucun support : les passages de câbles et les poches de clés sont ouverts vers le haut ;
  - le plateau de 256 × 256 mm laisse environ 80 mm en Y pour la tour de purge.
- **Bordures et clés** : posées à plat, 100 % de remplissage pour les clés.
- **Butées** : ergots vers le haut, comme dans le fichier exporté.
- Jeux de départ, dans `params.py` :

  | Assemblage | Jeu par côté |
  |---|---|
  | Clés papillon | 0,20 mm (`CLR_SLIDE`) |
  | Ergots | 0,20 mm |
  | Vis M3 : passage | Ø 3,4 mm |
  | Vis M3 : avant-trou | Ø 2,5 mm |

## Avant d'imprimer les modules : pièces de test (durée non vérifiée)

1. **Peigne de tolérances.** La plaque compte 5 trous de 6 mm avec un jeu de 0,10 / 0,15 / 0,20 / 0,25 / 0,30 mm, repérés par 1 à 5 encoches. Le tenon fait 6 mm. Noter le plus petit trou où le tenon **glisse à la main**.
2. **Mini-jonction.** Assembler les deux demi-blocs avec la clé. La clé doit entrer par le dessous à la main et sans jeu visible. Si elle force, augmenter `CLR_SLIDE`. Si elle flotte, le diminuer. Puis régénérer.
3. **Échantillon de marquage.** Charger la plaque et `Test_marquage_blanc` comme un seul objet à deux pièces, en deux couleurs. On contrôle la netteté de la ligne et de la flèche, et l'aspect asphalte du plateau texturé.
4. **Bloc d'essai de vissage.** Il porte trois avant-trous de Ø 2,4, 2,5 et 2,6 mm, repérés par 1 à 3 encoches. Visser une vraie vis dans chacun. Retenir le plus petit trou où la vis entre sans fendre le bossage, puis reporter cette valeur dans `M3_PILOT`.

## Notice de montage

1. Poser les 4 modules **à l'envers** sur la table, dans la disposition indiquée en partant de l'avant gauche : A à l'avant gauche, B à l'avant droite, C au fond à gauche, D au fond à droite.
2. Enfoncer les 8 clés papillon dans les poches des joints. Sur les joints, la clé est à cheval entre les deux modules.
3. Retourner l'ensemble, puis visser les 7 bordures au fond et à droite avec les 17 vis M3. Les bordures chevauchent les joints et rigidifient l'ensemble.
4. Insérer les 5 butées de roue dans leurs trous (ergots Ø2 dans Ø2,4 : une goutte de colle si elles bougent).
5. Câblage : les câbles passent par les trous du plateau sous chaque capteur, puis par les passages de 15 × 12 mm ménagés dans les nervures, jusqu'à la trappe de 50 × 40 mm située sous le local technique.

Démontage : dévisser les bordures, retourner l'ensemble et retirer les clés par le dessous. Les modules se séparent sans outil.

## Mesures attendues pour la suite (phase 5 : supports définitifs)

Prendre les cotes au pied à coulisse. Pour les cartes et modules, relever aussi les **entraxes et diamètres des trous de fixation**.

| Élément | Cotes à relever |
|---|---|
| Voitures (3 à 5 modèles) | Longueur, largeur, hauteur, garde au sol, porte-à-faux avant |
| Servomoteur | Modèle (SG90 ?), corps, pattes, hauteur de l'axe, palonnier |
| Laser | Diamètre et longueur |
| Module LDR | Dimensions, position de la cellule |
| Ultrason de la place PMR | Grove Ultrasonic Ranger ou HC-SR04 ? Dimensions |
| Borne d'entrée | RC522, clavier 4×4 (souple ou rigide), écran LCD RGB Grove, LED et buzzer Grove |
| Local technique | Hauteur de la Mega avec son shield et les connecteurs, modèle de NodeMCU, format de la breadboard |
| Visserie disponible | Longueur des vis M3 autotaraudeuses, aimants de 6 × 2 mm |
