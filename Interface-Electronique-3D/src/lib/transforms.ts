// Position des composants selon le niveau d'éclatement, points d'accroche des
// câbles et tracé des courbes. Tout est recalculé à partir des données : un câble
// reste donc accroché à sa broche quelle que soit l'animation.
import * as THREE from 'three';
import { LAYOUT, eclatePos } from '../data/layout';
import { COMPONENT_MAP } from '../data/components';
import type { ConnectionDef, Endpoint, CableKind } from '../data/types';
import { runtime } from '../state/store';
import { pinDef } from './graph';

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);

/** Courbe de facilité pour l'éclatement : les éléments empilés partent en premier. */
const ease = (t: number) => t * t * (3 - 2 * t);

export function localPosition(id: string, e: number): THREE.Vector3 {
  const p = LAYOUT[id];
  const a = p.compact;
  const b = eclatePos(id);
  const t = id === 'shield' ? ease(Math.min(1, e * 1.4)) : ease(e);
  const v = new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  const off = runtime.offsets.get(id);
  if (off) v.add(new THREE.Vector3(...off));
  return v;
}

/** Matrice monde d'un composant (parent compris). */
export function componentMatrix(id: string, e = runtime.explode, out = new THREE.Matrix4()): THREE.Matrix4 {
  const p = LAYOUT[id];
  tmpQ.setFromAxisAngle(UP, THREE.MathUtils.degToRad(p.rotY ?? 0));
  out.compose(localPosition(id, e), tmpQ, ONE);
  if (p.parent) {
    componentMatrix(p.parent, e, tmpM);
    out.premultiply(tmpM.clone());
  }
  return out;
}

const PLUG: Record<CableKind, number> = { dupont: 14, grove: 9, servo: 14, nappe: 14, fil: 0, usb: 18, insertion: 0 };
export const WIRE_RADIUS: Record<CableKind, number> = { dupont: 0.7, grove: 0.62, servo: 0.55, nappe: 0.7, fil: 0.45, usb: 1.9, insertion: 0 };

export interface Anchor {
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  /** Rotation du composant (pour orienter les fiches). */
  q: THREE.Quaternion;
}

/** Où le câble est réellement enfiché : les fils Dupont arrivant sur la Mega
 *  passent par le connecteur traversant du shield quand celui-ci est visible. */
export function physicalEndpoint(e: Endpoint, conn: ConnectionDef, hidden: string[]): Endpoint {
  if (e.c === 'mega' && (conn.cable === 'dupont' || conn.cable === 'nappe') && !hidden.includes('shield')) {
    return { c: 'shield', p: `T_${e.p}` };
  }
  return e;
}

export function anchorOf(e: Endpoint, ex = runtime.explode): Anchor | null {
  const pin = pinDef(e.c, e.p);
  if (!pin || !COMPONENT_MAP.has(e.c)) return null;
  const m = componentMatrix(e.c, ex);
  const pos = new THREE.Vector3(...pin.pos).applyMatrix4(m);
  const q = new THREE.Quaternion();
  m.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  const dir = new THREE.Vector3(...(pin.dir ?? [0, 1, 0])).normalize().applyQuaternion(q);
  return { pos, dir, q };
}

/** Tracé d'un câble : sortie de la fiche dans l'axe de la broche, arche naturelle,
 *  arrivée dans l'axe de la broche de destination. */
export function cableCurve(a: Anchor, b: Anchor, kind: CableKind, lift = 0): THREE.CatmullRomCurve3 {
  const plug = PLUG[kind];
  const a0 = a.pos.clone().addScaledVector(a.dir, plug);
  const b0 = b.pos.clone().addScaledVector(b.dir, plug);
  const dist = a0.distanceTo(b0);
  const lead = Math.min(18, 6 + dist * 0.08);
  const a1 = a0.clone().addScaledVector(a.dir, lead);
  const b1 = b0.clone().addScaledVector(b.dir, lead);
  const top = Math.max(a1.y, b1.y) + Math.min(55, 6 + dist * 0.16) + lift;
  const m1 = a1.clone().lerp(b1, 0.3);
  const m2 = a1.clone().lerp(b1, 0.7);
  m1.y = THREE.MathUtils.lerp(Math.max(m1.y, a1.y), top, 0.85);
  m2.y = THREE.MathUtils.lerp(Math.max(m2.y, b1.y), top, 0.85);
  const pts = [a0, a1, m1, m2, b1, b0];
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

export const plugLength = (k: CableKind) => PLUG[k];
