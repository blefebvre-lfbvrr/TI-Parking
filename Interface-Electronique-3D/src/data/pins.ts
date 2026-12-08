// =====================================================================
//  Coordonnées des broches de chaque composant (repère local, mm)
//  X : vers la droite, Y : vers le haut, Z : vers l'observateur.
//  Les cartes sont posées à plat ; leur face inférieure est en Y = 0.
//  Les modèles 3D (src/models) utilisent les mêmes constantes : une broche
//  dessinée et son point d'accroche de câble sont donc toujours identiques.
// =====================================================================
import type { PinDef } from './types';

export const PITCH = 2.54;
export const PCB = 1.6;

// ---------------------------------------------------------------------
//  Arduino Mega 2560 R3 : 101,6 x 53,34 mm
//  Coordonnées d'origine Arduino (mm, coin inférieur gauche, USB à gauche)
//  converties en repère local (centre de la carte). Bord « bas » de la
//  carte (POWER, ANALOG IN) = côté +Z, vers l'observateur.
//  Tolérance : environ ±0,5 mm (gabarit Arduino Mega R3, non relevé au pied à coulisse).
// ---------------------------------------------------------------------
export const MEGA = { w: 101.6, d: 53.34, header: 8.5 };
export const MEGA_HEADER_TOP = PCB + MEGA.header;
const mx = (xa: number) => +(xa - MEGA.w / 2).toFixed(3);
const mz = (ya: number) => +(-(ya - MEGA.d / 2)).toFixed(3);

interface HeaderSpec {
  group: string;
  x0: number;
  y: number;
  labels: { id: string; label: string; func?: string }[];
}

const megaRows: HeaderSpec[] = [
  {
    group: 'POWER',
    x0: 27.94,
    y: 2.54,
    labels: [
      { id: 'NC', label: 'NC', func: 'Non connectée' },
      { id: 'IOREF', label: 'IOREF', func: 'Référence de tension des E/S (5 V)' },
      { id: 'RESET', label: 'RESET', func: 'Remise à zéro (active à l’état bas)' },
      { id: '3V3', label: '3.3V', func: 'Sortie 3,3 V (régulateur, 50 mA max)' },
      { id: '5V', label: '5V', func: 'Rail 5 V' },
      { id: 'GND1', label: 'GND', func: 'Masse' },
      { id: 'GND2', label: 'GND', func: 'Masse' },
      { id: 'VIN', label: 'VIN', func: 'Entrée d’alimentation 7-12 V' },
    ],
  },
  {
    group: 'ANALOG IN 0-7',
    x0: 50.8,
    y: 2.54,
    labels: Array.from({ length: 8 }, (_, i) => ({
      id: `A${i}`,
      label: `A${i}`,
      func: `Entrée analogique ${i} (CAN 10 bits) / E/S numérique ${54 + i}`,
    })),
  },
  {
    group: 'ANALOG IN 8-15',
    x0: 73.66,
    y: 2.54,
    labels: Array.from({ length: 8 }, (_, i) => ({
      id: `A${i + 8}`,
      label: `A${i + 8}`,
      func: `Entrée analogique ${i + 8} (CAN 10 bits) / E/S numérique ${62 + i}`,
    })),
  },
  {
    group: 'DIGITAL PWM',
    x0: 17.78,
    y: 50.8,
    labels: [
      { id: 'SCL', label: 'SCL', func: 'I2C horloge (reliée à D21)' },
      { id: 'SDA', label: 'SDA', func: 'I2C données (reliée à D20)' },
      { id: 'AREF', label: 'AREF', func: 'Référence analogique' },
      { id: 'GND3', label: 'GND', func: 'Masse' },
      { id: 'D13', label: '13', func: 'E/S numérique, PWM, LED « L »' },
      { id: 'D12', label: '12', func: 'E/S numérique, PWM' },
      { id: 'D11', label: '11', func: 'E/S numérique, PWM' },
      { id: 'D10', label: '10', func: 'E/S numérique, PWM' },
      { id: 'D9', label: '9', func: 'E/S numérique, PWM' },
      { id: 'D8', label: '8', func: 'E/S numérique, PWM' },
    ],
  },
  {
    group: 'DIGITAL PWM',
    x0: 44.7,
    y: 50.8,
    labels: [7, 6, 5, 4, 3, 2, 1, 0].map((n) => ({
      id: `D${n}`,
      label: n === 1 ? 'TX0 1' : n === 0 ? 'RX0 0' : `${n}`,
      func:
        n === 0
          ? 'RX0 : liaison série USB (Serial)'
          : n === 1
            ? 'TX0 : liaison série USB (Serial)'
            : n === 2 || n === 3
              ? `E/S numérique, PWM, interruption externe`
              : 'E/S numérique, PWM',
    })),
  },
  {
    group: 'COMMUNICATION',
    x0: 67.56,
    y: 50.8,
    labels: [
      { id: 'D14', label: 'TX3 14', func: 'TX3 (Serial3)' },
      { id: 'D15', label: 'RX3 15', func: 'RX3 (Serial3)' },
      { id: 'D16', label: 'TX2 16', func: 'TX2 (Serial2)' },
      { id: 'D17', label: 'RX2 17', func: 'RX2 (Serial2)' },
      { id: 'D18', label: 'TX1 18', func: 'TX1 (Serial1) : sortie de la liaison série 1' },
      { id: 'D19', label: 'RX1 19', func: 'RX1 (Serial1)' },
      { id: 'D20', label: 'SDA 20', func: 'I2C données (SDA)' },
      { id: 'D21', label: 'SCL 21', func: 'I2C horloge (SCL)' },
    ],
  },
];

function buildMegaPins(): PinDef[] {
  const pins: PinDef[] = [];
  for (const row of megaRows) {
    row.labels.forEach((l, i) => {
      pins.push({
        id: l.id,
        label: l.label,
        pos: [mx(row.x0 + i * PITCH), MEGA_HEADER_TOP, mz(row.y)],
        kind: 'female',
        func: l.func,
        group: row.group,
      });
    });
  }
  // Double rangée 22-53 (bout droit de la carte) : 5V en haut, GND en bas.
  const xEven = 93.98;
  const xOdd = 96.52;
  const yTop = 48.26;
  pins.push(
    { id: '5V_A', label: '5V', pos: [mx(xEven), MEGA_HEADER_TOP, mz(yTop)], kind: 'female', func: 'Rail 5 V', group: 'DIGITAL 22-53' },
    { id: '5V_B', label: '5V', pos: [mx(xOdd), MEGA_HEADER_TOP, mz(yTop)], kind: 'female', func: 'Rail 5 V', group: 'DIGITAL 22-53' },
  );
  for (let r = 0; r < 16; r++) {
    const y = yTop - (r + 1) * PITCH;
    const even = 22 + r * 2;
    const spi: Record<number, string> = { 50: 'MISO (SPI)', 51: 'MOSI (SPI)', 52: 'SCK (SPI)', 53: 'SS (SPI)' };
    for (const [n, x] of [
      [even, xEven],
      [even + 1, xOdd],
    ] as const) {
      pins.push({
        id: `D${n}`,
        label: `${n}`,
        pos: [mx(x), MEGA_HEADER_TOP, mz(y)],
        kind: 'female',
        func: spi[n] ? `E/S numérique ${n}, ${spi[n]}` : `E/S numérique ${n}`,
        group: 'DIGITAL 22-53',
      });
    }
  }
  const yBot = yTop - 17 * PITCH;
  pins.push(
    { id: 'GND_A', label: 'GND', pos: [mx(xEven), MEGA_HEADER_TOP, mz(yBot)], kind: 'female', func: 'Masse', group: 'DIGITAL 22-53' },
    { id: 'GND_B', label: 'GND', pos: [mx(xOdd), MEGA_HEADER_TOP, mz(yBot)], kind: 'female', func: 'Masse', group: 'DIGITAL 22-53' },
  );
  // Port USB-B (alimentation + programmation) et prise jack
  pins.push(
    { id: 'USB', label: 'USB-B', pos: [mx(-6.4), 7.5, mz(38.1)], dir: [-1, 0, 0], kind: 'usb', func: 'USB-B : alimentation 5 V et programmation', group: 'Connecteurs' },
    { id: 'JACK', label: 'Jack', pos: [mx(-1.9), 6, mz(7.6)], dir: [-1, 0, 0], kind: 'usb', func: 'Prise jack 2,1 mm (7-12 V)', group: 'Connecteurs' },
  );
  return pins;
}

export const megaPins = buildMegaPins();
export const megaPinMap = new Map(megaPins.map((p) => [p.id, p]));
export const MEGA_LAYOUT = { mx, mz };

// ---------------------------------------------------------------------
//  Grove Mega Shield (empilé sur la Mega)
//  - Broches traversantes : mêmes X/Z que la Mega (préfixe « T_ »).
//  - Ports Grove : seuls les ports documentés dans le code et le schéma sont
//    modélisés. Leur emplacement sur la carte est SCHÉMATIQUE (non relevé).
//  Brochage Grove standard : 1 = jaune, 2 = blanc, 3 = rouge (VCC), 4 = noir (GND).
// ---------------------------------------------------------------------
export const SHIELD = { w: 101.6, d: 53.34, stackGap: MEGA_HEADER_TOP + 1.2, header: 8.5, grove: { w: 10, d: 5, h: 6.3 } };
export const SHIELD_PCB_TOP = PCB;
export const SHIELD_HEADER_TOP = PCB + SHIELD.header;

export interface GrovePortSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  rot: 0 | 90;
  pins: { id: string; label: string; routesTo?: string; func: string }[];
}

const gpins = (a: string, b: string, aR?: string, bR?: string) => [
  { id: '1', label: a, routesTo: aR, func: `Signal ${a} (fil jaune du câble Grove)` },
  { id: '2', label: b, routesTo: bR, func: `Signal ${b} (fil blanc du câble Grove)` },
  { id: '3', label: 'VCC', routesTo: '5V', func: 'Alimentation 5 V (fil rouge du câble Grove)' },
  { id: '4', label: 'GND', routesTo: 'GND1', func: 'Masse (fil noir du câble Grove)' },
];

export const grovePorts: GrovePortSpec[] = [
  // Rangée avant (côté ANALOG IN) : regroupée par fonction
  { id: 'A2', label: 'A2-A3', x: -37, z: 13, rot: 0, pins: gpins('A2', 'A3', 'A2', 'A3') },
  { id: 'A4', label: 'A4-A5', x: -25, z: 13, rot: 0, pins: gpins('A4', 'A5', 'A4', 'A5') },
  { id: 'A0', label: 'A0-A1', x: -1, z: 13, rot: 0, pins: gpins('A0', 'A1', 'A0', 'A1') },
  { id: 'A10', label: 'A10-A11', x: -13, z: 13, rot: 0, pins: gpins('A10', 'A11', 'A10', 'A11') },
  { id: 'A6', label: 'A6-A7', x: 23, z: 13, rot: 0, pins: gpins('A6', 'A7', 'A6', 'A7') },
  { id: 'A12', label: 'A12-A13', x: 11, z: 13, rot: 0, pins: gpins('A12', 'A13', 'A12', 'A13') },
  // Rangée arrière (côté DIGITAL / COMMUNICATION)
  { id: 'D2', label: 'D2/D3', x: -38, z: -13, rot: 0, pins: gpins('D2', 'D3', 'D2', 'D3') },
  { id: 'D4', label: 'D4/D5', x: -25, z: -13, rot: 0, pins: gpins('D4', 'D5', 'D4', 'D5') },
  {
    id: 'I2C',
    label: 'I2C',
    x: 12,
    z: -13,
    rot: 0,
    pins: [
      { id: '1', label: 'SCL', routesTo: 'D21', func: 'I2C horloge SCL = D21 (fil jaune)' },
      { id: '2', label: 'SDA', routesTo: 'D20', func: 'I2C données SDA = D20 (fil blanc)' },
      { id: '3', label: 'VCC', routesTo: '5V', func: 'Alimentation 5 V (fil rouge)' },
      { id: '4', label: 'GND', routesTo: 'GND1', func: 'Masse (fil noir)' },
    ],
  },
  {
    id: 'UART1',
    label: 'UART1',
    x: 26,
    z: -13,
    rot: 0,
    pins: [
      { id: '1', label: 'RX1', routesTo: 'D19', func: 'RX1 = D19 (fil jaune) : non utilisé' },
      { id: '2', label: 'TX1', routesTo: 'D18', func: 'TX1 = D18 (fil blanc) : sortie Serial1 vers la NodeMCU' },
      { id: '3', label: 'VCC', routesTo: '5V', func: 'Alimentation 5 V (fil rouge) : ne pas relier à la NodeMCU' },
      { id: '4', label: 'GND', routesTo: 'GND1', func: 'Masse (fil noir)' },
    ],
  },
];

/** Bloc servo 3 broches (GND / VCC / PWM), une rangée par sortie. Position schématique. */
export const servoBlock = { x: -6, z: -15, rows: ['D7', 'D6'] as const };

function buildShieldPins(): PinDef[] {
  const pins: PinDef[] = [];
  // Broches traversantes (empilage)
  for (const p of megaPins) {
    if (p.kind !== 'female') continue;
    pins.push({
      id: `T_${p.id}`,
      label: p.label,
      pos: [p.pos[0], SHIELD_HEADER_TOP, p.pos[2]],
      kind: 'female',
      func: `Traversante : ${p.func ?? ''}`,
      routesTo: p.id,
      group: `Traversant ${p.group}`,
    });
  }
  for (const port of grovePorts) {
    port.pins.forEach((gp, i) => {
      const off = -3 + i * 2;
      pins.push({
        id: `G${port.id}_${gp.id}`,
        label: `${port.label} · ${gp.label}`,
        pos: [port.x + off, SHIELD_PCB_TOP + SHIELD.grove.h, port.z],
        kind: 'grove',
        func: gp.func,
        routesTo: gp.routesTo,
        group: `Port Grove ${port.label}`,
      });
    });
  }
  servoBlock.rows.forEach((row, r) => {
    (['GND', 'VCC', 'PWM'] as const).forEach((lab, i) => {
      pins.push({
        id: `S${row}_${lab}`,
        label: `${row} ${lab}`,
        pos: [servoBlock.x + i * PITCH, SHIELD_PCB_TOP + 8.5, servoBlock.z + r * PITCH],
        kind: 'male',
        func:
          lab === 'PWM'
            ? `Signal PWM ${row} (commande du servo)`
            : lab === 'VCC'
              ? 'Alimentation 5 V du servo'
              : 'Masse du servo',
        routesTo: lab === 'PWM' ? row : lab === 'VCC' ? '5V' : 'GND1',
        group: 'Bloc servo GND/VCC/PWM',
      });
    });
  });
  return pins;
}
export const shieldPins = buildShieldPins();

// ---------------------------------------------------------------------
//  NodeMCU 1.0 (ESP-12E), format « Amica » supposé : 49 x 26 mm
//  Broches mâles tournées vers le bas, rangées espacées de 22,86 mm (0,9").
//  Antenne vers -X, USB vers +X.
// ---------------------------------------------------------------------
export const NODE = { w: 49, d: 26, rowZ: 11.43, pinLen: 8.5 };
const nodeLeft = ['A0', 'RSV', 'RSV', 'SD3', 'SD2', 'SD1', 'CMD', 'SD0', 'CLK', 'GND', '3V3', 'EN', 'RST', 'GND', 'Vin'];
const nodeRight = ['D0', 'D1', 'D2', 'D3', 'D4', '3V3', 'GND', 'D5', 'D6', 'D7', 'D8', 'RX', 'TX', 'GND', '3V3'];
const nodeFunc: Record<string, string> = {
  A0: 'Entrée analogique (0-1 V sur l’ESP, 0-3,3 V via le pont de la carte)',
  RSV: 'Réservée',
  SD3: 'GPIO10 (flash SPI)',
  SD2: 'GPIO9 (flash SPI)',
  SD1: 'MOSI flash',
  CMD: 'CS flash',
  SD0: 'MISO flash',
  CLK: 'Horloge flash',
  GND: 'Masse',
  '3V3': 'Sortie 3,3 V du régulateur',
  EN: 'Activation de la puce',
  RST: 'Remise à zéro',
  Vin: 'Entrée 5 V (si pas d’USB)',
  D0: 'GPIO16',
  D1: 'GPIO5 (SCL par défaut)',
  D2: 'GPIO4 (SDA par défaut)',
  D3: 'GPIO0 (FLASH)',
  D4: 'GPIO2 (LED de l’ESP-12)',
  D5: 'GPIO14 (SCLK)',
  D6: 'GPIO12 (MISO)',
  D7: 'GPIO13 (MOSI)',
  D8: 'GPIO15 (CS)',
  RX: 'GPIO3 = RX0 : entrée de Serial (aussi reliée au convertisseur USB)',
  TX: 'GPIO1 = TX0 : sortie de Serial',
};
function buildNodePins(): PinDef[] {
  const pins: PinDef[] = [];
  const x0 = -(14 * PITCH) / 2 - 2.5;
  const tipY = -NODE.pinLen;
  const mk = (names: string[], z: number, side: string, outZ: number) =>
    names.forEach((n, i) => {
      const id = `${side}${i + 1}_${n}`;
      pins.push({
        id: n === 'RX' || n === 'TX' ? n : id,
        label: n,
        pos: [x0 + i * PITCH, tipY, z],
        dir: [0, -0.85, outZ * 0.5],
        kind: 'male',
        func: nodeFunc[n],
        group: side === 'L' ? 'Rangée gauche' : 'Rangée droite',
      });
    });
  mk(nodeLeft, -NODE.rowZ, 'L', -1);
  mk(nodeRight, NODE.rowZ, 'R', 1);
  // Broche GND de la rangée droite (entre TX et 3V3) choisie pour la représentation
  const g = pins.find((p) => p.id === 'R14_GND');
  if (g) g.id = 'GND';
  pins.push({ id: 'USB', label: 'micro-USB', pos: [NODE.w / 2 + 1.5, 1.5, 0], dir: [1, 0, 0], kind: 'usb', func: 'Micro-USB : alimentation 5 V et téléversement', group: 'Connecteurs' });
  return pins;
}
export const nodePins = buildNodePins();

// ---------------------------------------------------------------------
//  Breadboard 400 points (format supposé) : 82,5 x 54,5 x 8,5 mm
//  Colonnes 1-30 le long de X ; rangées a-e (côté +Z) et f-j ; rails +/- de chaque côté.
// ---------------------------------------------------------------------
export const BB = { w: 82.5, d: 54.5, h: 8.5, cols: 30 };
export const bbHole = (col: number, row: string): [number, number, number] => {
  // Rangées e..a côté +Z (e la plus proche de la rainure centrale), f..j côté -Z
  const x = -((BB.cols - 1) * PITCH) / 2 + (col - 1) * PITCH;
  const iPos = 'edcba'.indexOf(row);
  const iNeg = 'fghij'.indexOf(row);
  const z = iPos >= 0 ? 3.81 + iPos * PITCH : -(3.81 + iNeg * PITCH);
  return [+x.toFixed(3), BB.h, +z.toFixed(3)];
};
export const bbRail = (col: number, rail: 'top-' | 'top+' | 'bot-' | 'bot+'): [number, number, number] => {
  const x = -((BB.cols - 1) * PITCH) / 2 + (col - 1) * PITCH;
  const z = { 'top-': -22.3, 'top+': -19.76, 'bot+': 19.76, 'bot-': 22.3 }[rail];
  return [+x.toFixed(3), BB.h, z];
};
export const breadboardPins: PinDef[] = [
  { id: 'a10', label: 'a10', pos: bbHole(10, 'a'), kind: 'hole', net: 'col10', func: 'Piste 10 (a-e) : entrée du pont diviseur (TX1 5 V)' },
  { id: 'c10', label: 'c10', pos: bbHole(10, 'c'), kind: 'hole', net: 'col10', func: 'Piste 10 (a-e) : patte de R1' },
  { id: 'c15', label: 'c15', pos: bbHole(15, 'c'), kind: 'hole', net: 'col15', func: 'Piste 15 (a-e) : point milieu du pont (≈ 3,3 V)' },
  { id: 'd15', label: 'd15', pos: bbHole(15, 'd'), kind: 'hole', net: 'col15', func: 'Piste 15 (a-e) : patte de R2' },
  { id: 'a15', label: 'a15', pos: bbHole(15, 'a'), kind: 'hole', net: 'col15', func: 'Piste 15 (a-e) : départ vers RX de la NodeMCU' },
  { id: 'gnd15', label: '− (15)', pos: bbRail(15, 'bot-'), kind: 'hole', net: 'railGND', func: 'Rail − : masse commune' },
  { id: 'gnd20', label: '− (20)', pos: bbRail(20, 'bot-'), kind: 'hole', net: 'railGND', func: 'Rail − : masse commune' },
  { id: 'gnd24', label: '− (24)', pos: bbRail(24, 'bot-'), kind: 'hole', net: 'railGND', func: 'Rail − : masse commune' },
];

// ---------------------------------------------------------------------
//  Résistances traversantes (1/4 W supposé) : pattes dans la breadboard
// ---------------------------------------------------------------------
export const resistorPins = (span: number): PinDef[] => [
  { id: '1', label: 'Patte 1', pos: [-span / 2, 0, 0], kind: 'lead', func: 'Patte (non polarisée)' },
  { id: '2', label: 'Patte 2', pos: [span / 2, 0, 0], kind: 'lead', func: 'Patte (non polarisée)' },
];

// ---------------------------------------------------------------------
//  Lecteur RFID RC522 : 60 x 39 mm, connecteur 8 broches sur un petit côté
//  (tourné vers -X dans le repère local). Ordre de la sérigraphie.
// ---------------------------------------------------------------------
export const RC522 = { w: 60, d: 39, pinLen: 8.5 };
const rcNames: [string, string][] = [
  ['SDA', 'SDA = SS / CS (sélection SPI)'],
  ['SCK', 'Horloge SPI'],
  ['MOSI', 'Données Mega → lecteur'],
  ['MISO', 'Données lecteur → Mega'],
  ['IRQ', 'Interruption (non utilisée)'],
  ['GND', 'Masse'],
  ['RST', 'Remise à zéro / mise en veille'],
  ['3.3V', 'Alimentation 3,3 V'],
];
export const rc522Pins: PinDef[] = rcNames.map(([n, f], i) => ({
  id: n === '3.3V' ? '3V3' : n,
  label: n,
  pos: [-RC522.w / 2 + 2.6, PCB + RC522.pinLen, -((rcNames.length - 1) * PITCH) / 2 + i * PITCH],
  kind: 'male',
  func: f,
  group: 'Connecteur 8 broches',
}));

// ---------------------------------------------------------------------
//  Clavier 4x4 à membrane : 69 x 76 mm + nappe ; connecteur femelle 8 points
//  au bout de la nappe (vers -X). Fil 1 = L1 … fil 8 = C4.
// ---------------------------------------------------------------------
export const KEYPAD = { w: 69, d: 76, tail: 62 };
export const keypadPins: PinDef[] = ['L1', 'L2', 'L3', 'L4', 'C1', 'C2', 'C3', 'C4'].map((n, i) => ({
  id: `F${i + 1}`,
  label: `Fil ${i + 1} (${n})`,
  pos: [-KEYPAD.w / 2 - KEYPAD.tail - 6, 2.6, -((8 - 1) * PITCH) / 2 + i * PITCH],
  dir: [-1, 0.15, 0],
  kind: 'ribbon',
  func: n.startsWith('L') ? `Ligne ${n[1]} du clavier (lue par la Mega)` : `Colonne ${n[1]} du clavier (balayée par la Mega)`,
  group: 'Connecteur de nappe',
}));

// ---------------------------------------------------------------------
//  Modules Grove « twig » : connecteur Grove au bord -Z du module
// ---------------------------------------------------------------------
export const groveModulePins = (
  zEdge: number,
  names: [string, string, string, string],
  funcs: [string, string, string, string],
  x = 0,
): PinDef[] =>
  names.map((n, i) => ({
    id: n,
    label: n,
    pos: [x - 3 + i * 2, PCB + 6.3, zEdge],
    kind: 'grove' as const,
    func: funcs[i],
    group: 'Connecteur Grove',
  }));

export const TWIG = { w: 20, d: 20 };
export const LCD = { w: 84, d: 44 };
export const US = { w: 50, d: 25 };

// ---------------------------------------------------------------------
//  Servomoteur (SG90 supposé) : fils orange / rouge / marron sortant du
//  boîtier, connecteur femelle 3 points. Point d'accroche = sortie des fils.
// ---------------------------------------------------------------------
export const SERVO = { w: 22.8, d: 12.2, h: 22.5 };
export const servoPins: PinDef[] = [
  { id: 'PWM', label: 'Signal (orange)', pos: [-SERVO.w / 2 - 0.5, 4.5, 1.2], dir: [-1, 0, 0], kind: 'wire', func: 'Consigne d’angle (impulsion 1-2 ms toutes les 20 ms)' },
  { id: 'VCC', label: '+ (rouge)', pos: [-SERVO.w / 2 - 0.5, 4.5, 0], dir: [-1, 0, 0], kind: 'wire', func: 'Alimentation 4,8-6 V' },
  { id: 'GND', label: '− (marron)', pos: [-SERVO.w / 2 - 0.5, 4.5, -1.2], dir: [-1, 0, 0], kind: 'wire', func: 'Masse' },
];

// ---------------------------------------------------------------------
//  Module laser (tube laiton 6 mm, fils rouge et bleu supposés sortir à l'arrière)
// ---------------------------------------------------------------------
export const LASER = { dia: 6, len: 14 };
export const laserPins: PinDef[] = [
  { id: 'VCC', label: '+ (fil rouge)', pos: [-LASER.len / 2 - 1, 3, 0.8], dir: [-1, 0.2, 0], kind: 'wire', func: 'Alimentation 5 V' },
  { id: 'GND', label: '− (fil bleu)', pos: [-LASER.len / 2 - 1, 3, -0.8], dir: [-1, 0.2, 0], kind: 'wire', func: 'Masse' },
];

// ---------------------------------------------------------------------
//  Chargeur USB et source USB de la NodeMCU
// ---------------------------------------------------------------------
export const chargerPins: PinDef[] = [
  { id: 'USB', label: 'USB-A', pos: [0, 30, 12], dir: [0, 0.4, 1], kind: 'usb', func: 'Sortie USB 5 V (2 A selon le plan)' },
];
export const usbSrcPins: PinDef[] = [
  { id: 'USB', label: 'USB-A', pos: [6, 3, 0], dir: [1, 0, 0], kind: 'usb', func: 'Fiche USB-A : source non précisée' },
];
