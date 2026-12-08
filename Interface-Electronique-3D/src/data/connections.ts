// =====================================================================
//  Cartographie des branchements, broche par broche
//  Source unique pour la vue 3D, le schéma 2D, les fiches et le guide.
//  Pour modifier un branchement : changer l'entrée ici, rien d'autre.
// =====================================================================
import type { ConnectionDef, SignalType, Family, Status } from './types';
import { SRC } from './sources';

export const SIGNAL_COLORS: Record<SignalType, string> = {
  alim: '#e5383b',
  gnd: '#1c1c1f',
  tx: '#f5c518',
  rx: '#2f7cf6',
  capteur: '#2fbf71',
  commande: '#f08c24',
  autre: '#9d5cf0',
};

export const SIGNAL_LABEL: Record<SignalType, string> = {
  alim: 'Alimentation positive',
  gnd: 'Masse GND',
  tx: 'Transmission TX',
  rx: 'Réception RX',
  capteur: 'Signal de capteur',
  commande: 'Signal de commande',
  autre: 'Autre signal (horloge, I2C, clavier)',
};

export const FAMILY_LABEL: Record<Family, string> = {
  alimentation: 'Alimentations',
  masse: 'Masses GND',
  communication: 'Communications',
  capteur: 'Signaux des capteurs',
  commande: 'Signaux de commande',
};

export const STATUS_LABEL: Record<Status, string> = {
  confirme: 'Confirmé (schéma + code)',
  deduit: 'Déduit (une seule source)',
  a_verifier: 'À vérifier',
};

const GROVE = {
  y: { name: 'jaune', hex: '#f2c230' },
  w: { name: 'blanc', hex: '#e8e8e8' },
  r: { name: 'rouge', hex: '#d8282f' },
  k: { name: 'noir', hex: '#1b1b1b' },
};
const groveColor = (k: keyof typeof GROVE) => ({ ...GROVE[k], source: 'Couleur standard des câbles Grove (non photographiée)' });

/** Câble Grove : signal(s) + VCC + GND entre un port du shield et un module. */
function grove(
  port: string,
  module: string,
  sig: { pin: string; modulePin: string; signal: SignalType; func: string; dir: ConnectionDef['direction']; voltage: string; src: string; slot?: '1' | '2' }[],
  opts: { status?: Status; vccFunc?: string; extraSrc?: string[] } = {},
): ConnectionDef[] {
  const sources = [SRC.schema, ...(opts.extraSrc ?? [])];
  const out: ConnectionDef[] = sig.map((s) => ({
    id: `${module}_${s.modulePin.toLowerCase()}`,
    from: { c: 'shield', p: `G${port}_${s.slot ?? '1'}` },
    to: { c: module, p: s.modulePin },
    signal: s.signal,
    physicalColor: groveColor(s.slot === '2' ? 'w' : 'y'),
    cable: 'grove',
    bundle: `grove_${module}`,
    voltage: s.voltage,
    direction: s.dir,
    func: s.func,
    sources: [s.src, ...sources],
    status: opts.status ?? 'confirme',
  }));
  out.push(
    {
      id: `${module}_vcc`,
      from: { c: 'shield', p: `G${port}_3` },
      to: { c: module, p: 'VCC' },
      signal: 'alim',
      physicalColor: groveColor('r'),
      cable: 'grove',
      bundle: `grove_${module}`,
      voltage: '5 V',
      direction: 'aller',
      func: opts.vccFunc ?? 'Alimentation 5 V du module par le câble Grove',
      sources,
      status: opts.status ?? 'confirme',
    },
    {
      id: `${module}_gnd`,
      from: { c: 'shield', p: `G${port}_4` },
      to: { c: module, p: 'GND' },
      signal: 'gnd',
      physicalColor: groveColor('k'),
      cable: 'grove',
      bundle: `grove_${module}`,
      voltage: '0 V',
      direction: 'sans',
      func: 'Masse commune par le câble Grove',
      sources,
      status: opts.status ?? 'confirme',
    },
  );
  return out;
}

const dupontNote = 'Fil Dupont enfiché dans le connecteur traversant du shield (emplacement physique supposé).';

export const CONNECTIONS: ConnectionDef[] = [
  // ------------------------------------------------------------- RFID
  ...(
    [
      ['SDA', 'D53', 'commande', 'aller', 'Sélection du lecteur sur le bus SPI (SS)', 'ligne 34 : #define RFID_SS 53'],
      ['SCK', 'D52', 'autre', 'aller', 'Horloge du bus SPI, imposée par la Mega', 'ligne 34 (commentaire SCK 52) ; SPI matériel de la Mega'],
      ['MOSI', 'D51', 'tx', 'aller', 'Données de la Mega vers le lecteur (Master Out Slave In)', 'ligne 34 (commentaire MOSI 51)'],
      ['MISO', 'D50', 'rx', 'retour', 'Données du lecteur vers la Mega (UID du badge)', 'ligne 34 (commentaire MISO 50)'],
      ['RST', 'D49', 'commande', 'aller', 'Remise à zéro du lecteur au démarrage (PCD_Init)', 'ligne 35 : #define RFID_RST 49'],
    ] as const
  ).map<ConnectionDef>(([p, m, sig, dir, func, line]) => ({
    id: `rfid_${p.toLowerCase()}`,
    from: { c: 'rc522', p },
    to: { c: 'mega', p: m },
    signal: sig,
    cable: 'dupont',
    bundle: 'dupont_rfid',
    voltage: 'Logique 5 V côté Mega, 3,3 V côté lecteur',
    direction: dir,
    func,
    sources: [`${SRC.mega}, ${line}`, SRC.schema],
    status: 'confirme',
    note: dupontNote,
  })),
  {
    id: 'rfid_3v3',
    from: { c: 'rc522', p: '3V3' },
    to: { c: 'mega', p: '3V3' },
    signal: 'alim',
    cable: 'dupont',
    bundle: 'dupont_rfid',
    voltage: '3,3 V',
    direction: 'retour',
    func: 'Alimentation 3,3 V du lecteur par le régulateur 3,3 V de la Mega',
    sources: [SRC.schema],
    status: 'confirme',
    note: dupontNote,
  },
  {
    id: 'rfid_gnd',
    from: { c: 'rc522', p: 'GND' },
    to: { c: 'mega', p: 'GND1' },
    signal: 'gnd',
    cable: 'dupont',
    bundle: 'dupont_rfid',
    voltage: '0 V',
    direction: 'sans',
    func: 'Masse du lecteur',
    sources: [SRC.schema],
    status: 'confirme',
    note: `${dupontNote} Le schéma indique « GND » sans préciser laquelle : la première GND du connecteur POWER est représentée.`,
  },
  // ------------------------------------------------------------- Clavier
  ...(['D36', 'D34', 'D32', 'D30', 'D28', 'D26', 'D24', 'D22'] as const).map<ConnectionDef>((m, i) => ({
    id: `clavier_f${i + 1}`,
    from: { c: 'keypad', p: `F${i + 1}` },
    to: { c: 'mega', p: m },
    signal: 'autre',
    cable: 'nappe',
    bundle: 'nappe_clavier',
    voltage: 'Logique 5 V',
    direction: i < 4 ? 'aller' : 'retour',
    func:
      i < 4
        ? `Ligne L${i + 1} du clavier, lue par la Mega (entrée avec tirage interne)`
        : `Colonne C${i - 3} du clavier, mise à l’état bas tour à tour par la Mega`,
    sources: [`${SRC.mega}, ligne ${i < 4 ? 47 : 48} : ${i < 4 ? 'brochesLignes' : 'brochesColonnes'}`, SRC.schema],
    status: 'confirme',
    note: 'Sens de la nappe « constaté » d’après le code (fil 1 sur 36). Si la nappe est retournée, lignes et colonnes s’inversent (code ligne 49).',
  })),
  // ------------------------------------------------------------- UART Mega -> NodeMCU
  {
    id: 'uart_tx1',
    from: { c: 'shield', p: 'GUART1_2' },
    to: { c: 'breadboard', p: 'a10' },
    signal: 'tx',
    physicalColor: { name: 'blanc', hex: '#e8e8e8', source: 'Code ligne 52 et schéma : « fil blanc = TX1 »' },
    cable: 'grove',
    bundle: 'grove_uart1',
    voltage: '0 / 5 V, 9600 bauds',
    direction: 'aller',
    func: 'Sortie TX1 (Serial1) de la Mega : trame JSON toutes les 500 ms, vers l’entrée du pont diviseur',
    sources: [`${SRC.mega}, lignes 52, 336 et 345`, SRC.schema],
    status: 'confirme',
    note: 'Câble Grove vers fils mâles (adaptateur supposé) jusqu’à la breadboard.',
  },
  {
    id: 'uart_gnd',
    from: { c: 'shield', p: 'GUART1_4' },
    to: { c: 'breadboard', p: 'gnd20' },
    signal: 'gnd',
    physicalColor: groveColor('k'),
    cable: 'grove',
    bundle: 'grove_uart1',
    voltage: '0 V',
    direction: 'sans',
    func: 'Masse de la Mega amenée sur le rail − de la breadboard (masse commune avec la NodeMCU)',
    sources: [SRC.schema],
    status: 'deduit',
    note: 'Le schéma impose une masse commune mais ne dit pas par quel fil : le fil noir du câble Grove UART1 est représenté.',
  },
  {
    id: 'r1_a',
    from: { c: 'r1', p: '1' },
    to: { c: 'breadboard', p: 'c10' },
    signal: 'tx',
    cable: 'insertion',
    voltage: '5 V (TX1 à l’état haut)',
    direction: 'aller',
    func: 'R1 enfichée sur la piste 10 (côté TX1)',
    sources: [SRC.schema],
    status: 'deduit',
    note: 'Trous choisis pour la représentation.',
  },
  {
    id: 'r1_b',
    from: { c: 'r1', p: '2' },
    to: { c: 'breadboard', p: 'c15' },
    signal: 'tx',
    cable: 'insertion',
    voltage: '≈ 3,3 V',
    direction: 'aller',
    func: 'R1 enfichée sur la piste 15 (point milieu du pont)',
    sources: [SRC.schema],
    status: 'deduit',
  },
  {
    id: 'r2_a',
    from: { c: 'r2', p: '1' },
    to: { c: 'breadboard', p: 'd15' },
    signal: 'tx',
    cable: 'insertion',
    voltage: '≈ 3,3 V',
    direction: 'sans',
    func: 'R2 enfichée sur la piste 15 (point milieu du pont)',
    sources: [SRC.schema],
    status: 'deduit',
  },
  {
    id: 'r2_b',
    from: { c: 'r2', p: '2' },
    to: { c: 'breadboard', p: 'gnd15' },
    signal: 'gnd',
    cable: 'insertion',
    voltage: '0 V',
    direction: 'sans',
    func: 'R2 enfichée sur le rail de masse',
    sources: [SRC.schema],
    status: 'deduit',
  },
  {
    id: 'node_rx',
    from: { c: 'breadboard', p: 'a15' },
    to: { c: 'nodemcu', p: 'RX' },
    signal: 'tx',
    cable: 'dupont',
    voltage: '0 / ≈ 3,3 V',
    direction: 'aller',
    func: 'Signal série abaissé à ≈ 3,3 V vers l’entrée RX (GPIO3) de la NodeMCU',
    sources: [SRC.schema, `${SRC.node}, lignes 62 et 81`],
    status: 'confirme',
    caution: 'Débrancher ce fil pendant le téléversement du programme de la NodeMCU (consigne du code NodeMCU).',
  },
  {
    id: 'node_gnd',
    from: { c: 'nodemcu', p: 'GND' },
    to: { c: 'breadboard', p: 'gnd24' },
    signal: 'gnd',
    cable: 'dupont',
    voltage: '0 V',
    direction: 'sans',
    func: 'Masse de la NodeMCU reliée à la masse de la Mega : indispensable pour que le niveau du signal ait un sens',
    sources: [SRC.schema],
    status: 'confirme',
    note: 'Laquelle des 4 broches GND de la NodeMCU : non précisé.',
  },
  // ------------------------------------------------------------- Écran I2C
  ...grove(
    'I2C',
    'lcd',
    [
      { pin: 'D21', modulePin: 'SCL', signal: 'autre', func: 'Horloge du bus I2C (SCL = broche 21)', dir: 'aller', voltage: 'I2C 5 V', src: `${SRC.mega}, ligne 51`, slot: '1' },
      { pin: 'D20', modulePin: 'SDA', signal: 'autre', func: 'Données du bus I2C (SDA = broche 20) : texte et couleur du rétroéclairage', dir: 'bidirectionnel', voltage: 'I2C 5 V', src: `${SRC.mega}, ligne 51`, slot: '2' },
    ],
  ),
  // ------------------------------------------------------------- LED, buzzer
  ...grove('A2', 'led_v', [{ pin: 'A2', modulePin: 'SIG', signal: 'commande', func: 'Allume la LED verte quand une barrière est ouverte', dir: 'aller', voltage: '0 / 5 V', src: `${SRC.mega}, ligne 42` }]),
  ...grove('A4', 'led_r', [{ pin: 'A4', modulePin: 'SIG', signal: 'commande', func: 'Allume la LED rouge 0,8 s en cas de refus', dir: 'aller', voltage: '0 / 5 V', src: `${SRC.mega}, ligne 43` }]),
  ...grove('D4', 'buzzer', [{ pin: 'D4', modulePin: 'SIG', signal: 'commande', func: 'Signal carré 2 kHz (tone) pendant 30, 150 ou 600 ms', dir: 'aller', voltage: '0 / 5 V', src: `${SRC.mega}, lignes 41 et 142` }]),
  // ------------------------------------------------------------- Détection
  ...grove('A0', 'ldr_in', [{ pin: 'A0', modulePin: 'SIG', signal: 'capteur', func: 'Tension de la photorésistance d’entrée : < 500 (≈ 2,4 V) = faisceau coupé', dir: 'retour', voltage: 'Analogique 0-5 V', src: `${SRC.mega}, lignes 36 et 130` }]),
  ...grove('A6', 'ldr_out', [{ pin: 'A6', modulePin: 'SIG', signal: 'capteur', func: 'Tension de la photorésistance de sortie : < 500 = voiture qui sort', dir: 'retour', voltage: 'Analogique 0-5 V', src: `${SRC.mega}, lignes 37 et 130` }]),
  ...grove('D2', 'ultrason', [{ pin: 'D2', modulePin: 'SIG', signal: 'capteur', func: 'Impulsion de déclenchement (Mega → capteur) puis écho (capteur → Mega) sur le même fil', dir: 'bidirectionnel', voltage: '0 / 5 V', src: `${SRC.mega}, lignes 38 et 117-128` }]),
  // Lasers : alimentation seule (fils rouge et bleu documentés)
  ...(['in', 'out'] as const).flatMap<ConnectionDef>((s) => {
    const port = s === 'in' ? 'A10' : 'A12';
    const src = [`${SRC.mega}, ligne 44`, SRC.schema];
    return [
      {
        id: `laser_${s}_vcc`,
        from: { c: 'shield', p: `G${port}_3` },
        to: { c: `laser_${s}`, p: 'VCC' },
        signal: 'alim',
        physicalColor: { name: 'rouge', hex: '#d8282f', source: 'Schéma : « fil rouge »' },
        cable: 'fil',
        bundle: `laser_${s}`,
        voltage: '5 V',
        direction: 'aller',
        func: `Alimentation permanente du laser ${s === 'in' ? 'd’entrée' : 'de sortie'} (port ${port}, alimentation seule)`,
        sources: src,
        status: 'confirme',
        note: 'Raccordement des fils du laser sur la fiche Grove : non documenté.',
      },
      {
        id: `laser_${s}_gnd`,
        from: { c: 'shield', p: `G${port}_4` },
        to: { c: `laser_${s}`, p: 'GND' },
        signal: 'gnd',
        physicalColor: { name: 'bleu', hex: '#2557c9', source: 'Schéma : « fil bleu »' },
        cable: 'fil',
        bundle: `laser_${s}`,
        voltage: '0 V',
        direction: 'sans',
        func: 'Masse du laser',
        sources: src,
        status: 'confirme',
        note: 'Fil bleu = masse : couleur inhabituelle, à ne pas confondre avec un signal.',
      },
    ];
  }),
  // ------------------------------------------------------------- Servos
  ...(['in', 'out'] as const).flatMap<ConnectionDef>((s) => {
    const row = s === 'in' ? 'D7' : 'D6';
    const line = s === 'in' ? 39 : 40;
    const src = [`${SRC.mega}, ligne ${line} et ${s === 'in' ? 354 : 355}`, SRC.schema];
    const base = { cable: 'servo' as const, bundle: `servo_${s}`, sources: src, status: 'confirme' as Status };
    return [
      {
        ...base,
        id: `servo_${s}_pwm`,
        from: { c: 'shield', p: `S${row}_PWM` },
        to: { c: `servo_${s}`, p: 'PWM' },
        signal: 'commande' as SignalType,
        physicalColor: { name: 'orange', hex: '#f07a1a', source: 'Schéma : fil orange' },
        voltage: 'PWM 5 V, période 20 ms',
        direction: 'aller' as const,
        func: `Consigne d’angle de la barrière ${s === 'in' ? 'd’entrée' : 'de sortie'} : 0° fermée, 90° ouverte`,
      },
      {
        ...base,
        id: `servo_${s}_vcc`,
        from: { c: 'shield', p: `S${row}_VCC` },
        to: { c: `servo_${s}`, p: 'VCC' },
        signal: 'alim' as SignalType,
        physicalColor: { name: 'rouge', hex: '#d8282f', source: 'Schéma : fil rouge +' },
        voltage: '5 V',
        direction: 'aller' as const,
        func: 'Alimentation du moteur par le rail 5 V de la Mega',
        caution: 'Alimentation des deux servos par la Mega : capacité en courant à vérifier (voir points de vigilance).',
      },
      {
        ...base,
        id: `servo_${s}_gnd`,
        from: { c: 'shield', p: `S${row}_GND` },
        to: { c: `servo_${s}`, p: 'GND' },
        signal: 'gnd' as SignalType,
        physicalColor: { name: 'marron', hex: '#6b3a1e', source: 'Schéma : fil marron −' },
        voltage: '0 V',
        direction: 'sans' as const,
        func: 'Masse du servo',
      },
    ];
  }),
  // ------------------------------------------------------------- Alimentations USB
  {
    id: 'usb_mega',
    from: { c: 'charger', p: 'USB' },
    to: { c: 'mega', p: 'USB' },
    signal: 'alim',
    cable: 'usb',
    voltage: '5 V',
    direction: 'aller',
    func: 'Alimentation 5 V de la Mega (et de tous les modules) par le port USB-B',
    sources: [`${SRC.plan} : « USB chargeur 5 V 2 A »`],
    status: 'a_verifier',
    caution: 'Branchement déduit d’une mention du plan, non confirmé par le schéma.',
  },
  {
    id: 'usb_node',
    from: { c: 'usb_node', p: 'USB' },
    to: { c: 'nodemcu', p: 'USB' },
    signal: 'alim',
    cable: 'usb',
    voltage: '5 V',
    direction: 'aller',
    func: 'Alimentation 5 V de la NodeMCU par son micro-USB',
    sources: [`${SRC.plan} : « USB NodeMCU »`],
    status: 'a_verifier',
    caution: 'Source de l’alimentation non précisée.',
  },
];

export const CONNECTION_MAP = new Map(CONNECTIONS.map((c) => [c.id, c]));

export function familyOf(c: ConnectionDef): Family {
  if (c.signal === 'alim') return 'alimentation';
  if (c.signal === 'gnd') return 'masse';
  if (c.signal === 'capteur') return 'capteur';
  if (c.id.startsWith('clavier')) return 'commande';
  if (c.signal === 'commande' && !c.id.startsWith('rfid')) return 'commande';
  return 'communication';
}
