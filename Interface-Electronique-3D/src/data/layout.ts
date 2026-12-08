// =====================================================================
//  Disposition pédagogique des composants (mm, Y vers le haut)
//  « compact » : 0 % d'éclatement ; « eclate » : 100 %.
//  Cette disposition n'est PAS l'implantation physique dans la maquette.
// =====================================================================
import { bbHole, bbRail } from './pins';

export interface Placement {
  compact: [number, number, number];
  eclate?: [number, number, number];
  /** Rotation autour de l'axe vertical, en degrés. */
  rotY?: number;
  /** Composant porté par un autre (ses coordonnées sont alors locales au parent). */
  parent?: string;
}

const K = 1.85; // facteur d'écartement par défaut à 100 %
const r1a = bbHole(10, 'c');
const r1b = bbHole(15, 'c');
const r2a = bbHole(15, 'd');
const r2b = bbRail(15, 'bot-');

export const LAYOUT: Record<string, Placement> = {
  mega: { compact: [0, 0, 0], eclate: [0, 0, 0] },
  shield: { compact: [0, 13.5, 0], eclate: [0, 78, 0] },
  rc522: { compact: [100, 0, 52], eclate: [205, 30, 128] },
  keypad: { compact: [190, 0, -6], eclate: [300, 10, -20] },
  lcd: { compact: [0, 0, -82], rotY: 180, eclate: [0, 34, -175] },
  breadboard: { compact: [100, 0, -82] },
  r1: { parent: 'breadboard', compact: [(r1a[0] + r1b[0]) / 2, r1a[1], r1a[2]], eclate: [(r1a[0] + r1b[0]) / 2, r1a[1] + 16, r1a[2]] },
  r2: { parent: 'breadboard', compact: [r2a[0], r2a[1], (r2a[2] + r2b[2]) / 2], eclate: [r2a[0], r2a[1] + 16, (r2a[2] + r2b[2]) / 2], rotY: -90 },
  nodemcu: { compact: [100, 16, -132], eclate: [205, 34, -275] },
  servo_in: { compact: [-138, 0, -72], rotY: 180 },
  servo_out: { compact: [-104, 0, -92], rotY: 180 },
  buzzer: { compact: [-66, 0, -64] },
  ultrason: { compact: [-140, 0, 8], rotY: 90 },
  charger: { compact: [-150, 0, 70], rotY: 90 },
  usb_node: { compact: [205, 16, -132], eclate: [330, 34, -275], rotY: 180 },
  led_v: { compact: [-98, 0, 64] },
  led_r: { compact: [-72, 0, 64] },
  laser_in: { compact: [-44, 0, 64] },
  ldr_in: { compact: [-18, 0, 64] },
  laser_out: { compact: [12, 0, 64] },
  ldr_out: { compact: [38, 0, 64] },
};

export function eclatePos(id: string): [number, number, number] {
  const p = LAYOUT[id];
  if (p.eclate) return p.eclate;
  return [p.compact[0] * K, p.compact[1] + 12, p.compact[2] * K];
}
