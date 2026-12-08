// =====================================================================
//  Guide de câblage pédagogique : ordre conseillé, SYSTÈME HORS TENSION.
//  Ce n'est pas une procédure validée de mise sous tension.
//  Les connexions « à vérifier » ou à risque sont signalées et exclues des
//  instructions validées.
// =====================================================================
export interface GuideStep {
  title: string;
  connections: string[];
  text: string;
  warnings?: string[];
  /** Étape exclue des instructions validées (affichée à titre d'information). */
  excluded?: boolean;
}

export const GUIDE: GuideStep[] = [
  {
    title: 'Empiler le shield Grove sur la Mega',
    connections: [],
    text: 'Câbles USB débranchés. Aligner toutes les broches du shield sur les connecteurs de la Mega, puis enfoncer de façon régulière, sans tordre de broche.',
    warnings: ['Ne jamais câbler sous tension.'],
  },
  {
    title: 'Masses du pont diviseur et de la NodeMCU',
    connections: ['uart_gnd', 'node_gnd'],
    text: 'Commencer par les masses : relier la masse de la Mega au rail − de la breadboard, puis une broche GND de la NodeMCU au même rail.',
    warnings: ['Le fil qui amène la masse de la Mega (fil noir du câble Grove UART1 représenté) n’est pas précisé par le schéma.'],
  },
  {
    title: 'Pont diviseur 1 kΩ / 2 kΩ',
    connections: ['r1_a', 'r1_b', 'r2_a', 'r2_b'],
    text: 'Placer R1 (1 kΩ : marron, noir, rouge) entre la colonne d’entrée et la colonne du point milieu, puis R2 (2 kΩ : rouge, noir, rouge) entre le point milieu et le rail −.',
    warnings: ['Ne pas inverser R1 et R2 : le point milieu monterait à environ 1,7 V seulement.'],
  },
  {
    title: 'Liaison série TX1 → pont → RX',
    connections: ['uart_tx1', 'node_rx'],
    text: 'Fil blanc du port UART1 (TX1, broche 18) vers l’entrée du pont ; point milieu vers RX de la NodeMCU.',
    warnings: [
      'Ne relier le fil rouge 5 V du câble Grove UART1 à rien.',
      'Débrancher le fil RX pendant chaque téléversement de la NodeMCU.',
    ],
  },
  {
    title: 'Alimentation et masse du lecteur RFID',
    connections: ['rfid_3v3', 'rfid_gnd'],
    text: '3.3V du lecteur vers la broche 3.3V de la Mega, GND vers une masse. Surtout pas sur le 5 V.',
    warnings: ['Le RC522 est un composant 3,3 V.'],
  },
  {
    title: 'Bus SPI du lecteur RFID',
    connections: ['rfid_sda', 'rfid_sck', 'rfid_mosi', 'rfid_miso', 'rfid_rst'],
    text: 'SDA → 53, SCK → 52, MOSI → 51, MISO → 50, RST → 49. IRQ reste libre.',
    warnings: ['Point de vigilance : ces lignes reçoivent 5 V de la Mega alors que le lecteur est en 3,3 V (voir rubrique dédiée).'],
  },
  {
    title: 'Clavier 4×4',
    connections: ['clavier_f1', 'clavier_f2', 'clavier_f3', 'clavier_f4', 'clavier_f5', 'clavier_f6', 'clavier_f7', 'clavier_f8'],
    text: 'Fil 1 sur 36, puis 34, 32, 30 (lignes), 28, 26, 24, 22 (colonnes).',
    warnings: ['Si les touches lues sont incohérentes, la nappe est peut-être retournée : le code prévoit l’ordre inverse (ligne 49).'],
  },
  {
    title: 'Écran LCD RGB (I2C)',
    connections: ['lcd_scl', 'lcd_sda', 'lcd_vcc', 'lcd_gnd'],
    text: 'Un câble Grove entre le port I2C du shield et l’écran. Détrompeur : la fiche ne rentre que dans un sens.',
  },
  {
    title: 'LED verte, LED rouge et buzzer',
    connections: ['led_v_sig', 'led_v_vcc', 'led_v_gnd', 'led_r_sig', 'led_r_vcc', 'led_r_gnd', 'buzzer_sig', 'buzzer_vcc', 'buzzer_gnd'],
    text: 'LED verte sur le port A2-A3, LED rouge sur A4-A5, buzzer sur D4/D5.',
  },
  {
    title: 'Détection d’entrée : photorésistance et laser',
    connections: ['ldr_in_sig', 'ldr_in_vcc', 'ldr_in_gnd', 'laser_in_vcc', 'laser_in_gnd'],
    text: 'Photorésistance d’entrée sur A0-A1. Laser d’entrée sur A10-A11 : fil rouge au VCC, fil bleu à la masse.',
    warnings: ['Laser allumé dès la mise sous tension : ne jamais viser les yeux.', 'Le raccordement des fils du laser sur la fiche Grove n’est pas documenté.'],
  },
  {
    title: 'Détection de sortie : photorésistance et laser',
    connections: ['ldr_out_sig', 'ldr_out_vcc', 'ldr_out_gnd', 'laser_out_vcc', 'laser_out_gnd'],
    text: 'Photorésistance de sortie sur A6-A7, laser de sortie sur A12-A13.',
    warnings: ['Laser allumé dès la mise sous tension.'],
  },
  {
    title: 'Capteur ultrason de la place PMR',
    connections: ['ultrason_sig', 'ultrason_vcc', 'ultrason_gnd'],
    text: 'Câble Grove entre le port D2/D3 et le capteur.',
    warnings: ['Modèle à confirmer : un HC-SR04 (4 broches) ne convient pas à ce câblage.'],
  },
  {
    title: 'Signal des deux servos',
    connections: ['servo_in_pwm', 'servo_in_gnd', 'servo_out_pwm', 'servo_out_gnd'],
    text: 'Servo d’entrée sur la rangée D7 du bloc servo, servo de sortie sur la rangée D6. Fil marron côté GND, orange côté PWM.',
    warnings: ['Respecter le sens : marron = GND, rouge = VCC, orange = signal.'],
  },
  {
    title: 'Alimentation des servos (à valider)',
    connections: ['servo_in_vcc', 'servo_out_vcc'],
    text: 'Fils rouges des servos sur le VCC du bloc servo, comme sur le schéma.',
    warnings: ['Exclu des instructions validées : capacité du 5 V de la Mega à alimenter deux servos non vérifiée.'],
    excluded: true,
  },
  {
    title: 'Alimentations USB (à confirmer)',
    connections: ['usb_mega', 'usb_node'],
    text: 'Dernière étape, après contrôle visuel de tout le câblage : USB de la Mega (chargeur 5 V 2 A d’après le plan) et USB de la NodeMCU.',
    warnings: ['Exclu des instructions validées : branchements déduits du plan, non confirmés par le schéma.', 'La mise sous tension n’est pas couverte par ce guide.'],
    excluded: true,
  },
];
