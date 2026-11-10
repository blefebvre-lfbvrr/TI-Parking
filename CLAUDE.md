# CLAUDE.md — Projet Parking (Groupe 1, Gr_C)

Contexte pour Claude Code. À placer à la racine du dossier `PROJET`. Répondre en français.

## Le projet

Projet POC du cours « Transmission de l'information » (3A, EPF). Environ 4 semaines, de mi-novembre à mi-décembre 2026. Livrables : maquette fonctionnelle, rapport écrit (fait de fiches signées par leur auteur), soutenance orale. Les dates de rendu et de soutenance ne sont pas encore connues.

**Sujet : gestion de parking.** Parking d'une mairie réservé aux employés munis d'un badge, avec des places PMR attribuées sur autorisation.

| Fonction attendue | Niveau visé |
|---|---|
| Gérer la barrière principale | Badge RFID ou code clavier |
| Gérer les places PMR | Accès si badge autorisé et place libre |
| Détecter chaque place | 1 capteur par place, fiable à 95 % au moins |
| Compter sans erreur | Places normales et PMR séparées |
| Signaler les mouvements | LED + buzzer, sens unique |
| Superviser à distance | Page web, mise à jour en moins de 2 s |

Repères de l'an passé : ouverture de la barrière ≈ 1,1 s, lecture RFID < 50 ms, Wi-Fi stable sur 10 à 15 m.

## Matériel

- 2 cartes Arduino Mega : une pour l'accès, une pour les places
- NodeMCU ESP8266 (carte « NodeMCU 1.0 / ESP-12E ») en point d'accès Wi-Fi autonome
- Servomoteur (barrière), lecteur RFID RC522 + badges (dont PMR), clavier matriciel
- 2 capteurs ultrason HC-SR04 de part et d'autre de la barrière (sens de passage)
- Capteurs infrarouges de place (ou laser + LDR), LED, buzzer, écran LCD I2C

Brochages donnés par l'enseignant : RC522 en SPI sur la Mega (MOSI 51, MISO 50, SCK 52, SS 53, RST 6) ; I2C sur la NodeMCU avec D1 = SCL et D2 = SDA.

## Architecture

    Capteurs --> Arduino Mega --série 9600 bauds--> NodeMCU --Wi-Fi--> Page web

- Sur le schéma de l'enseignant, la carte « places / borne PMR » est reliée au Wi-Fi et la carte « accès » lui parle par radio 433 MHz (HC-12). **Non confirmé** : la liaison entre les deux cartes (radio ou câble) reste à demander.
- Mega TX1 (broche 18) → NodeMCU RX, GND communs. Débrancher le fil RX pendant le téléversement de la NodeMCU.
- La Mega sort du 5 V, la NodeMCU travaille en 3,3 V. Pont diviseur à confirmer avec l'enseignant.

## Équipe

| Pôle | Qui |
|---|---|
| Gestion de projet et documentation (Gantt sur GanttProject, existant, cas d'utilisation, coût, rapport, soutenance) | Jade, Malak |
| Arduino | Roman (carte accès), Fleur (carte places) |
| Maquette | Thomas (conception, fabrication), Fleur (intégration des capteurs) |
| Web | Benjamin (Benji), l'utilisateur |

**Ma partie (Benjamin)** : programme de la NodeMCU, page web, format de la trame JSON, diagrammes de séquence SysML. Ne pas écrire le code des cartes accès et places à la place de Roman et Fleur, sauf demande explicite.

## Fichiers

    PROJET/
    ├── CLAUDE.md
    ├── code.docx                      code exemple de l'enseignant (Mega + ESP8266)
    ├── RESSOURCES - PROG EXEMPLE....pdf   bibliothèques et brochages conseillés
    ├── Projets ... 6 sujets.pptx      présentation des sujets et du plan de travail
    ├── GROUPES_PROJETS.xlsx
    └── WEB_Ben/
        ├── page.html                          SOURCE de la page web
        ├── nodemcu_parking/nodemcu_parking.ino    programme NodeMCU (contient une copie de la page)
        ├── mega_simulateur/mega_simulateur.ino    fausses trames pour tester sans capteurs
        ├── TRAME_JSON.md                      format de la trame, câblage, procédure de test
        ├── diagrammes_sequence.drawio         2 pages : entrée véhicule, place PMR
        └── apercu_*.png                       images pour le rapport

## Règles de travail

1. **`page.html` est la source.** Après chaque modification, recopier son contenu à l'identique dans `nodemcu_parking.ino`, entre `R"=====(` et `)====="`. Les deux doivent rester strictement identiques.
2. **Aucune ressource externe dans la page** (pas de CDN, pas de police en ligne) : le point d'accès n'a pas Internet. HTML, CSS et JavaScript dans un seul fichier, sans bibliothèque.
3. **Pas de bibliothèque Arduino supplémentaire** côté NodeMCU : seulement `ESP8266WiFi.h` et `ESP8266WebServer.h`, comme dans le code exemple. Pas d'ArduinoJson, pas de WebSocket.
4. **Code simple et commenté en français**, au niveau du cours : il doit pouvoir être expliqué en soutenance et mis en annexe du rapport.
5. **Ne jamais bloquer `loop()`** sur la NodeMCU : pas de `delay()`, lecture série caractère par caractère.
6. Tout changement de la trame doit être reporté dans `TRAME_JSON.md`, `page.html`, `nodemcu_parking.ino` et `mega_simulateur.ino`, puis annoncé à Roman et Fleur.
7. Utiliser en priorité les bibliothèques listées dans le PDF RESSOURCES.

## Trame JSON (Mega → NodeMCU)

Une ligne, sans espace, terminée par `\n` (`Serial1.println`), 200 caractères au maximum :

    {"places":[0,1,0,0],"pmr":[0],"bar":0,"nb":1,"id":7,"evt":"entree"}

| Champ | Sens |
|---|---|
| `places` | Une case par place normale. 0 = libre, 1 = occupée. Doit être le premier champ |
| `pmr` | Une case par place PMR. 0 = libre, 1 = occupée |
| `bar` | Barrière. 0 = fermée, 1 = ouverte |
| `nb` | Véhicules comptés à la barrière (entrées moins sorties) |
| `id` | Numéro du dernier événement, +1 à chaque événement |
| `evt` | `entree`, `sortie`, `refus`, `complet`, `pmr_ok`, `pmr_refus` |

- La Mega envoie une trame toutes les 0,5 s, et tout de suite en cas de changement.
- La NodeMCU rejette toute ligne qui ne commence pas par `{"places":[` ou ne finit pas par `}`.
- Le nombre de places n'est pas fixé : la page s'adapte à la longueur des tableaux. Le simulateur utilise 4 places normales et 1 PMR en attendant la réponse de l'enseignant.
- Ce format est une **proposition** : Roman et Fleur ne l'ont pas encore validé.

## Côté NodeMCU et page

- Point d'accès : SSID `PARKING_GROUPE1_C`, mot de passe `parking123`, adresse `http://192.168.4.1`.
- Route `/` : la page (stockée en `PROGMEM`). Route `/data` : `{"age":120,"d":{...dernière trame...}}`, où `age` est le temps en ms depuis la dernière trame valide (999999 si aucune).
- La page lit `/data` toutes les 500 ms. Au-delà de 3000 ms d'âge : « Carte Arduino muette ». Si la requête échoue : « Liaison Wi-Fi perdue ». Sans trame : « En attente de la carte Arduino ».
- Mode démo : la page ouverte en `file://` ou avec `?demo` dans l'adresse fabrique de fausses données.

## État au 10/11/2026

Fait :
- Page web testée dans Chrome avec un faux serveur `/data` : compteurs, plan, journal, messages d'erreur, affichage sur mobile.
- Programme NodeMCU et simulateur Mega écrits.
- Diagrammes de séquence générés.

Non vérifié :
- `nodemcu_parking.ino` et `mega_simulateur.ino` n'ont **jamais été compilés ni téléversés**.
- `diagrammes_sequence.drawio` n'a pas été ouvert dans draw.io (seuls les aperçus PNG ont été contrôlés).
- La liaison série Mega → NodeMCU n'a pas été testée sur le matériel.

## À faire (ma partie)

- [ ] Compiler et téléverser `nodemcu_parking.ino`, vérifier le Wi-Fi et la page sur `192.168.4.1`
- [ ] Téléverser `mega_simulateur.ino`, relier les cartes, vérifier que la page bouge toutes les 3 s
- [ ] Mesurer le délai entre un changement et son affichage (objectif < 2 s) et la portée Wi-Fi, pour le jeu d'essai
- [ ] Faire valider la trame par Roman et Fleur, puis l'ajuster si besoin
- [ ] Ouvrir et corriger les diagrammes de séquence dans draw.io une fois l'architecture confirmée
- [ ] Rédiger mes fiches : test NodeMCU (algorigramme, schéma, code en annexe) et intégration Mega + Node + page web (algorigramme, image de la page, code, schéma)

## Questions en attente pour l'enseignant

- Dates de rendu du rapport et de soutenance
- Nombre de places normales et PMR sur la maquette
- Liaison entre les deux cartes : radio 433 MHz ou câble ; et laquelle est reliée à la NodeMCU
- Pont diviseur 5 V → 3,3 V sur le fil TX1 → RX

## Plan de travail de l'enseignant

| Sem. | Phase | Fiche produite |
|---|---|---|
| S1 | Lancement, étude de l'existant, Gantt | Gantt |
| S1-S2 | Modélisation SysML (cas d'utilisation, séquence) | Diagrammes draw.io |
| S1-S2 | Solutions envisagées, matériel, comparaison | Explication + liste matériel |
| S2 | Tests unitaires de chaque composant | Algorigramme + schéma + code en annexe |
| S2-S3 | Intégration Mega + Node, trame JSON, page web | Algorigramme + image de la page web + code + schéma |
| S4 | Maquette, intégration des capteurs, jeu d'essai | Photos, modélisation, croquis, dimensions |
| S4 | Coût estimé, conclusion | Tableau, texte |

Consigne de l'enseignant : tester chaque composant seul avant toute intégration (RFID et LCD souvent défaillants les années passées).
