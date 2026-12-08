// =====================================================================
//  Points de vigilance : anomalies électriques et incohérences documentaires.
//  Aucune correction n'est appliquée au matériel ni aux codes : ces points
//  sont à transmettre aux responsables de la partie électronique.
// =====================================================================
import type { Anomaly } from './types';
import { SRC } from './sources';

export const ANOMALIES: Anomaly[] = [
  {
    id: 'capteurs_ir',
    level: 'attention',
    title: 'Aucun capteur infrarouge dans le code ni le schéma',
    detail:
      'La consigne décrit deux capteurs infrarouges (véhicule entrant, place PMR). Le code v4 et le schéma du 08/12/2026 utilisent à la place deux paires laser + photorésistance (entrée A0, sortie A6) et un capteur ultrason Grove pour la place PMR (D2). L’interface représente ce que disent ces deux documents.',
    related: ['ldr_in', 'ldr_out', 'laser_in', 'laser_out', 'ultrason'],
    recommendation:
      'Confirmer auprès de Roman et Fleur le matériel réellement monté. Si des capteurs IR remplacent ces modules, il suffira de modifier src/data/components.ts et src/data/connections.ts.',
    sources: [SRC.mega, SRC.schema],
  },
  {
    id: 'rc522_5v',
    level: 'danger',
    title: 'Lecteur RFID 3,3 V piloté en logique 5 V',
    detail:
      'Le RC522 est alimenté en 3,3 V mais ses entrées SCK, MOSI, SS (SDA) et RST reçoivent directement les sorties 5 V de la Mega. La documentation du MFRC522 ne garantit pas la tolérance au 5 V. Ce montage fonctionne souvent mais peut user ou détruire le lecteur ; c’est une cause connue des lecteurs « défaillants ». MISO (3,3 V vers la Mega) est en revanche lu correctement.',
    related: ['rfid_sda', 'rfid_sck', 'rfid_mosi', 'rfid_rst'],
    recommendation:
      'Ajouter un adaptateur de niveaux (ou un pont diviseur par ligne) sur SCK, MOSI, SS et RST, à faire valider par l’enseignant.',
    sources: [SRC.schema, SRC.datasheet],
  },
  {
    id: 'servo_alim',
    level: 'danger',
    title: 'Deux servos alimentés par le 5 V de la Mega, elle-même alimentée par USB',
    detail:
      'Les deux servos prennent leur 5 V sur le bloc servo du shield, c’est-à-dire sur le rail 5 V de la Mega. Par l’USB, ce rail est protégé par un fusible réarmable d’environ 500 mA. Un micro-servo peut appeler 100 à 250 mA en mouvement et environ 650 mA bloqué. S’y ajoutent les lasers, l’écran rétroéclairé, le lecteur RFID et l’ultrason. Risques : redémarrages de la Mega pendant l’ouverture, écran qui clignote, mesures faussées.',
    related: ['servo_in_vcc', 'servo_out_vcc', 'usb_mega'],
    recommendation:
      'Mesurer le courant lors d’une ouverture. Si besoin, alimenter les servos par une source 5 V séparée avec la masse reliée à celle de la Mega.',
    sources: [SRC.schema, SRC.plan, SRC.datasheet],
  },
  {
    id: 'uart_niveau',
    level: 'info',
    title: 'Liaison Mega → NodeMCU : niveau abaissé correctement',
    detail:
      'TX1 de la Mega sort 5 V ; l’ESP8266 accepte 3,3 V. Le pont 1 kΩ / 2 kΩ donne 5 × 2/3 ≈ 3,33 V. La liaison est à sens unique (TX de la NodeMCU libre), ce qui suffit au code : la NodeMCU ne répond jamais à la Mega.',
    related: ['uart_tx1', 'node_rx', 'r1_a', 'r2_a'],
    recommendation: 'Vérifier à l’oscilloscope ou au multimètre (TX1 au repos = niveau haut) que le point milieu est proche de 3,3 V.',
    sources: [SRC.schema, SRC.node],
  },
  {
    id: 'grove_vcc_uart',
    level: 'attention',
    title: 'Conducteur rouge 5 V du câble Grove UART1',
    detail:
      'Un câble Grove a 4 conducteurs. Sur le port UART1, le fil rouge porte le 5 V de la Mega. Il ne doit être relié à aucune broche de la NodeMCU, surtout pas à 3V3. Le schéma ne l’utilise pas.',
    related: ['uart_tx1', 'uart_gnd'],
    recommendation: 'Isoler ou couper le fil rouge (et le jaune RX1) du câble UART1 côté NodeMCU.',
    sources: [SRC.schema, SRC.mega],
  },
  {
    id: 'masse_commune',
    level: 'attention',
    title: 'Masse commune Mega / NodeMCU indispensable',
    detail:
      'Les deux cartes sont alimentées par deux câbles USB différents. Sans fil de masse commun, la NodeMCU ne peut pas interpréter le signal reçu. Le schéma prévoit cette masse ; le fil exact qui la transporte n’est pas précisé.',
    related: ['uart_gnd', 'node_gnd'],
    recommendation: 'Contrôler la continuité entre GND Mega et GND NodeMCU au multimètre.',
    sources: [SRC.schema],
  },
  {
    id: 'rx_televersement',
    level: 'info',
    title: 'Fil RX à débrancher pendant le téléversement de la NodeMCU',
    detail:
      'La broche RX de la NodeMCU est aussi utilisée par son convertisseur USB. Si la Mega émet pendant le téléversement, celui-ci peut échouer.',
    related: ['node_rx'],
    recommendation: 'Consigne déjà écrite dans le code NodeMCU : débrancher le fil RX, téléverser, rebrancher.',
    sources: [SRC.node],
  },
  {
    id: 'mega_3v3',
    level: 'info',
    title: 'Sortie 3,3 V de la Mega limitée',
    detail: 'La broche 3.3V de la Mega fournit environ 50 mA. Le RC522 consomme typiquement 13 à 26 mA : c’est suffisant, à condition de ne rien ajouter sur cette broche.',
    related: ['rfid_3v3'],
    recommendation: 'Ne pas alimenter d’autre module par la broche 3.3V.',
    sources: [SRC.schema, SRC.datasheet],
  },
  {
    id: 'laser_securite',
    level: 'attention',
    title: 'Lasers allumés en permanence',
    detail: 'Les deux lasers sont reliés directement au 5 V : ils émettent dès la mise sous tension, sans commande. Leur classe n’est pas connue.',
    related: ['laser_in_vcc', 'laser_out_vcc'],
    recommendation: 'Vérifier la classe des modules (classe 2 au plus pour une démonstration) et orienter les faisceaux à hauteur de maquette, jamais vers le public.',
    sources: [SRC.mega, SRC.schema],
  },
  {
    id: 'ultrason_modele',
    level: 'attention',
    title: 'Modèle du capteur ultrason contradictoire',
    detail:
      'Le code utilise une seule broche (déclenchement et écho sur D2), ce qui correspond à un Grove Ultrasonic Ranger. La photo d’ambiance montre un HC-SR04, qui a deux broches de signal (Trig et Echo) : il ne fonctionnerait pas avec ce code et ce câblage.',
    related: ['ultrason'],
    recommendation: 'Confirmer le modèle monté.',
    sources: [SRC.mega, SRC.schema, SRC.photo],
  },
  {
    id: 'docs_obsoletes',
    level: 'info',
    title: 'Documents antérieurs contradictoires',
    detail:
      'CLAUDE.md (10/11) décrit 2 cartes Mega, une liaison radio HC-12, des HC-SR04, un capteur par place, RST du RFID sur 6 et une autre trame JSON. Le code v4 (08/12) utilise une seule Mega, RST sur 49, la broche 6 pour le servo de sortie, et la trame {"libN":…}. Le code v4 et le schéma sont retenus.',
    related: ['mega', 'rfid_rst', 'servo_out_pwm'],
    recommendation: 'Mettre à jour CLAUDE.md et TRAME_JSON.md après validation par l’équipe.',
    sources: [SRC.claude, SRC.mega],
  },
  {
    id: 'code_bloquant',
    level: 'info',
    title: 'Remarque logicielle : attentes bloquantes dans la Mega',
    detail:
      'refuser() attend 800 ms (delay) et la détection de sortie 100 ms. Pendant ces attentes, ni les capteurs ni l’envoi de trame ne sont traités. Sans conséquence électrique, mais cela peut retarder l’affichage web.',
    related: ['mega'],
    recommendation: 'À signaler à Roman ; aucune modification faite ici.',
    sources: [SRC.mega],
  },
];
