# Anomalies et points de vigilance

_Généré automatiquement depuis `src/data/` le 08/12/2026 (`npm run docs`). Ne pas modifier à la main._

## Aucun capteur infrarouge dans le code ni le schéma

**Niveau :** 🟠 Attention

La consigne décrit deux capteurs infrarouges (véhicule entrant, place PMR). Le code v4 et le schéma du 08/12/2026 utilisent à la place deux paires laser + photorésistance (entrée A0, sortie A6) et un capteur ultrason Grove pour la place PMR (D2). L’interface représente ce que disent ces deux documents.

**Recommandation :** Confirmer auprès de Roman et Fleur le matériel réellement monté. Si des capteurs IR remplacent ces modules, il suffira de modifier src/data/components.ts et src/data/connections.ts.

**Éléments concernés :** `ldr_in`, `ldr_out`, `laser_in`, `laser_out`, `ultrason`

**Sources :** Parking_Mega.ino (version 4, 08/12/2026) ; Schéma de câblage de la Mega (image 2)

## Lecteur RFID 3,3 V piloté en logique 5 V

**Niveau :** 🔴 Danger matériel

Le RC522 est alimenté en 3,3 V mais ses entrées SCK, MOSI, SS (SDA) et RST reçoivent directement les sorties 5 V de la Mega. La documentation du MFRC522 ne garantit pas la tolérance au 5 V. Ce montage fonctionne souvent mais peut user ou détruire le lecteur ; c’est une cause connue des lecteurs « défaillants ». MISO (3,3 V vers la Mega) est en revanche lu correctement.

**Recommandation :** Ajouter un adaptateur de niveaux (ou un pont diviseur par ligne) sur SCK, MOSI, SS et RST, à faire valider par l’enseignant.

**Éléments concernés :** `rfid_sda`, `rfid_sck`, `rfid_mosi`, `rfid_rst`

**Sources :** Schéma de câblage de la Mega (image 2) ; Valeurs typiques constructeur (non mesurées)

## Deux servos alimentés par le 5 V de la Mega, elle-même alimentée par USB

**Niveau :** 🔴 Danger matériel

Les deux servos prennent leur 5 V sur le bloc servo du shield, c’est-à-dire sur le rail 5 V de la Mega. Par l’USB, ce rail est protégé par un fusible réarmable d’environ 500 mA. Un micro-servo peut appeler 100 à 250 mA en mouvement et environ 650 mA bloqué. S’y ajoutent les lasers, l’écran rétroéclairé, le lecteur RFID et l’ultrason. Risques : redémarrages de la Mega pendant l’ouverture, écran qui clignote, mesures faussées.

**Recommandation :** Mesurer le courant lors d’une ouverture. Si besoin, alimenter les servos par une source 5 V séparée avec la masse reliée à celle de la Mega.

**Éléments concernés :** `servo_in_vcc`, `servo_out_vcc`, `usb_mega`

**Sources :** Schéma de câblage de la Mega (image 2) ; Vue de dessus cotée (image 3) ; Valeurs typiques constructeur (non mesurées)

## Liaison Mega → NodeMCU : niveau abaissé correctement

**Niveau :** 🔵 Information

TX1 de la Mega sort 5 V ; l’ESP8266 accepte 3,3 V. Le pont 1 kΩ / 2 kΩ donne 5 × 2/3 ≈ 3,33 V. La liaison est à sens unique (TX de la NodeMCU libre), ce qui suffit au code : la NodeMCU ne répond jamais à la Mega.

**Recommandation :** Vérifier à l’oscilloscope ou au multimètre (TX1 au repos = niveau haut) que le point milieu est proche de 3,3 V.

**Éléments concernés :** `uart_tx1`, `node_rx`, `r1_a`, `r2_a`

**Sources :** Schéma de câblage de la Mega (image 2) ; Parking_NodeMCU.ino (08/12/2026)

## Conducteur rouge 5 V du câble Grove UART1

**Niveau :** 🟠 Attention

Un câble Grove a 4 conducteurs. Sur le port UART1, le fil rouge porte le 5 V de la Mega. Il ne doit être relié à aucune broche de la NodeMCU, surtout pas à 3V3. Le schéma ne l’utilise pas.

**Recommandation :** Isoler ou couper le fil rouge (et le jaune RX1) du câble UART1 côté NodeMCU.

**Éléments concernés :** `uart_tx1`, `uart_gnd`

**Sources :** Schéma de câblage de la Mega (image 2) ; Parking_Mega.ino (version 4, 08/12/2026)

## Masse commune Mega / NodeMCU indispensable

**Niveau :** 🟠 Attention

Les deux cartes sont alimentées par deux câbles USB différents. Sans fil de masse commun, la NodeMCU ne peut pas interpréter le signal reçu. Le schéma prévoit cette masse ; le fil exact qui la transporte n’est pas précisé.

**Recommandation :** Contrôler la continuité entre GND Mega et GND NodeMCU au multimètre.

**Éléments concernés :** `uart_gnd`, `node_gnd`

**Sources :** Schéma de câblage de la Mega (image 2)

## Fil RX à débrancher pendant le téléversement de la NodeMCU

**Niveau :** 🔵 Information

La broche RX de la NodeMCU est aussi utilisée par son convertisseur USB. Si la Mega émet pendant le téléversement, celui-ci peut échouer.

**Recommandation :** Consigne déjà écrite dans le code NodeMCU : débrancher le fil RX, téléverser, rebrancher.

**Éléments concernés :** `node_rx`

**Sources :** Parking_NodeMCU.ino (08/12/2026)

## Sortie 3,3 V de la Mega limitée

**Niveau :** 🔵 Information

La broche 3.3V de la Mega fournit environ 50 mA. Le RC522 consomme typiquement 13 à 26 mA : c’est suffisant, à condition de ne rien ajouter sur cette broche.

**Recommandation :** Ne pas alimenter d’autre module par la broche 3.3V.

**Éléments concernés :** `rfid_3v3`

**Sources :** Schéma de câblage de la Mega (image 2) ; Valeurs typiques constructeur (non mesurées)

## Lasers allumés en permanence

**Niveau :** 🟠 Attention

Les deux lasers sont reliés directement au 5 V : ils émettent dès la mise sous tension, sans commande. Leur classe n’est pas connue.

**Recommandation :** Vérifier la classe des modules (classe 2 au plus pour une démonstration) et orienter les faisceaux à hauteur de maquette, jamais vers le public.

**Éléments concernés :** `laser_in_vcc`, `laser_out_vcc`

**Sources :** Parking_Mega.ino (version 4, 08/12/2026) ; Schéma de câblage de la Mega (image 2)

## Modèle du capteur ultrason contradictoire

**Niveau :** 🟠 Attention

Le code utilise une seule broche (déclenchement et écho sur D2), ce qui correspond à un Grove Ultrasonic Ranger. La photo d’ambiance montre un HC-SR04, qui a deux broches de signal (Trig et Echo) : il ne fonctionnerait pas avec ce code et ce câblage.

**Recommandation :** Confirmer le modèle monté.

**Éléments concernés :** `ultrason`

**Sources :** Parking_Mega.ino (version 4, 08/12/2026) ; Schéma de câblage de la Mega (image 2) ; Photo d’ambiance (image 1, illustration non contractuelle)

## Documents antérieurs contradictoires

**Niveau :** 🔵 Information

CLAUDE.md (10/11) décrit 2 cartes Mega, une liaison radio HC-12, des HC-SR04, un capteur par place, RST du RFID sur 6 et une autre trame JSON. Le code v4 (08/12) utilise une seule Mega, RST sur 49, la broche 6 pour le servo de sortie, et la trame {"libN":…}. Le code v4 et le schéma sont retenus.

**Recommandation :** Mettre à jour CLAUDE.md et TRAME_JSON.md après validation par l’équipe.

**Éléments concernés :** `mega`, `rfid_rst`, `servo_out_pwm`

**Sources :** CLAUDE.md (10/11/2026, antérieur au code v4) ; Parking_Mega.ino (version 4, 08/12/2026)

## Remarque logicielle : attentes bloquantes dans la Mega

**Niveau :** 🔵 Information

refuser() attend 800 ms (delay) et la détection de sortie 100 ms. Pendant ces attentes, ni les capteurs ni l’envoi de trame ne sont traités. Sans conséquence électrique, mais cela peut retarder l’affichage web.

**Recommandation :** À signaler à Roman ; aucune modification faite ici.

**Éléments concernés :** `mega`

**Sources :** Parking_Mega.ino (version 4, 08/12/2026)

