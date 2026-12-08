// Câbles électriques : un tube par conducteur, recalculé dès qu'une extrémité bouge.
// Fiches modélisées : Dupont (boîtier noir), Grove (boîtier blanc), servo, USB.
import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { CONNECTIONS, SIGNAL_COLORS } from '../data/connections';
import type { ConnectionDef } from '../data/types';
import { anchorOf, cableCurve, physicalEndpoint, plugLength, WIRE_RADIUS, type Anchor } from '../lib/transforms';
import { useUI, runtime } from '../state/store';
import { curves } from './registry';
import type { Vis } from '../lib/visibility';

const SEG = 72;
const RAD = 7;

export function cableColor(c: ConnectionDef, physical: boolean): string {
  if (physical && c.physicalColor) return c.physicalColor.hex;
  return SIGNAL_COLORS[c.signal];
}

const PLUG_MAT: Record<string, THREE.Material> = {
  dupont: new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.5 }),
  nappe: new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.5 }),
  servo: new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 }),
  grove: new THREE.MeshStandardMaterial({ color: '#efeee8', roughness: 0.45 }),
  usb: new THREE.MeshStandardMaterial({ color: '#202124', roughness: 0.45 }),
};
const METAL = new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.25 });
const box = new THREE.BoxGeometry(1, 1, 1);

/** Dimensions des fiches (largeur, épaisseur) selon le type de câble. */
const PLUG_SIZE: Record<string, [number, number]> = {
  dupont: [2.5, 2.5],
  nappe: [2.5, 2.5],
  servo: [2.5, 2.4],
  grove: [2.0, 5.0],
  usb: [11, 7.5],
};

function Plug({ conn, end, opacity }: { conn: ConnectionDef; end: 'from' | 'to'; opacity: number }) {
  const ref = useRef<THREE.Group>(null);
  const hidden = useUI((s) => s.hidden);
  const kind = conn.cable;
  const len = plugLength(kind);
  // Côté composant « fil » (servo, laser) : pas de fiche, les fils sortent du boîtier
  const isBareEnd = (kind === 'servo' || kind === 'fil') && end === 'to';
  const mat = useMemo(() => {
    const m = (PLUG_MAT[kind] ?? PLUG_MAT.dupont).clone();
    return m;
  }, [kind]);
  useEffect(() => {
    if (mat.transparent !== opacity < 1) mat.needsUpdate = true; // recompilation du shader
    mat.transparent = opacity < 1;
    mat.opacity = opacity;
    mat.depthWrite = opacity > 0.5;
  }, [opacity, mat]);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const e = physicalEndpoint(conn[end], conn, hidden);
    const a = anchorOf(e);
    if (!a) return;
    g.position.copy(a.pos);
    // orientation dans le repère du composant : la largeur de la fiche suit la rangée de broches
    const localDir = a.dir.clone().applyQuaternion(a.q.clone().invert());
    g.quaternion.copy(a.q).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), localDir));
  });
  if (isBareEnd || len === 0 || kind === 'insertion') return null;
  const [w, t] = PLUG_SIZE[kind] ?? [2.5, 2.5];
  return (
    <group ref={ref}>
      <mesh position={[0, len / 2, 0]} scale={[w, len, t]} geometry={box} material={mat} castShadow />
      {kind === 'usb' && <mesh position={[0, -3, 0]} scale={[w * 0.75, 6, t * 0.55]} geometry={box} material={METAL} />}
      {(kind === 'dupont' || kind === 'nappe') && <mesh position={[0, -1.2, 0]} scale={[0.64, 2.4, 0.64]} geometry={box} material={METAL} />}
    </group>
  );
}

function CableImpl({ conn, opacity, active, reveal }: { conn: ConnectionDef; opacity: number; active: boolean; reveal?: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const pick = useRef<THREE.Mesh>(null);
  const key = useRef('');
  const revealStart = useRef<number | null>(null);
  const physical = useUI((s) => s.physicalColors);
  const hidden = useUI((s) => s.hidden);
  const mode = useUI((s) => s.mode);
  const guideStep = useUI((s) => s.guideStep);
  const hovered = useUI((s) => s.hover?.type === 'connection' && s.hover.id === conn.id);
  const selected = useUI((s) => s.selection?.type === 'connection' && s.selection.id === conn.id);
  const color = cableColor(conn, physical);
  const r = WIRE_RADIUS[conn.cable];

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: conn.signal === 'gnd' ? 0.32 : 0.42,
        metalness: 0.05,
        emissive: color,
        emissiveIntensity: 0,
      }),
    [color, conn.signal],
  );
  useEffect(() => {
    if (mat.transparent !== opacity < 1) mat.needsUpdate = true; // recompilation du shader
    mat.transparent = opacity < 1;
    mat.opacity = opacity;
    mat.depthWrite = opacity > 0.5;
    const lift = conn.signal === 'gnd' ? 0.18 : 0;
    mat.emissiveIntensity = hovered || selected ? 0.85 : active ? 0.4 : lift;
    if (conn.signal === 'gnd') mat.emissive.set(hovered || selected || active ? '#9aa4b2' : '#3a3f48');
    else mat.emissive.set(color);
  }, [opacity, hovered, selected, active, mat, color, conn.signal]);

  // Animation d'apparition (guide de câblage)
  const isNew = mode === 'guide' && !!reveal;
  useEffect(() => {
    revealStart.current = isNew ? performance.now() : null;
  }, [isNew, guideStep]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const a = anchorOf(physicalEndpoint(conn.from, conn, hidden));
    const b = anchorOf(physicalEndpoint(conn.to, conn, hidden));
    if (!a || !b) return;
    const k = keyOf(a, b);
    if (k !== key.current) {
      key.current = k;
      const curve = cableCurve(a, b, conn.cable, liftFor(conn));
      curves.set(conn.id, curve);
      const g = new THREE.TubeGeometry(curve, SEG, r, RAD, false);
      m.geometry.dispose();
      m.geometry = g;
      const pg = new THREE.TubeGeometry(curve, 24, Math.max(2.4, r * 3), 5, false);
      pick.current!.geometry.dispose();
      pick.current!.geometry = pg;
    }
    // apparition progressive
    const geo = m.geometry as THREE.BufferGeometry;
    if (revealStart.current !== null && geo.index) {
      const t = Math.min(1, (performance.now() - revealStart.current) / 1400);
      const prog = runtime.reveal.get(conn.id);
      const v = prog === undefined ? t : Math.max(t, prog);
      geo.setDrawRange(0, Math.ceil((geo.index.count * v) / 6) * 6);
      if (t >= 1) revealStart.current = null;
    } else if (geo.index && geo.drawRange.count !== Infinity) {
      geo.setDrawRange(0, Infinity);
    }
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (opacity < 0.3) return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    useUI.getState().set({ hover: { type: 'connection', id: conn.id, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } });
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (opacity < 0.3) return;
    e.stopPropagation();
    const h = useUI.getState().hover;
    if (h?.type === 'connection' && h.id === conn.id && Math.hypot(h.x - e.nativeEvent.clientX, h.y - e.nativeEvent.clientY) < 16) return;
    useUI.getState().set({ hover: { type: 'connection', id: conn.id, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } });
  };
  const onOut = () => {
    document.body.style.cursor = '';
    const h = useUI.getState().hover;
    if (h?.type === 'connection' && h.id === conn.id) useUI.getState().set({ hover: null });
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (opacity < 0.3 || e.delta > 4) return;
    e.stopPropagation();
    useUI.getState().select({ type: 'connection', id: conn.id });
  };

  return (
    <group>
      <mesh ref={mesh} material={mat} castShadow>
        <bufferGeometry />
      </mesh>
      <mesh ref={pick} visible={false} onPointerOver={onOver} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick}>
        <bufferGeometry />
        <meshBasicMaterial />
      </mesh>
      <Plug conn={conn} end="from" opacity={Math.max(opacity, 0.15)} />
      <Plug conn={conn} end="to" opacity={Math.max(opacity, 0.15)} />
    </group>
  );
}

function keyOf(a: Anchor, b: Anchor) {
  const f = (v: THREE.Vector3) => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
  return f(a.pos) + f(a.dir) + f(b.pos) + f(b.dir);
}

/** Décalage d'arche par faisceau, pour limiter les croisements. */
function liftFor(c: ConnectionDef): number {
  if (c.bundle === 'nappe_clavier') return 6;
  if (c.bundle === 'dupont_rfid') return c.to.p === '3V3' || c.to.p === 'GND1' ? 16 : 2;
  if (c.cable === 'usb') return -8;
  return 0;
}

const Cable = memo(CableImpl);

export function Cables({ vis }: { vis: Vis }) {
  return (
    <group>
      {CONNECTIONS.map((c) => {
        const v = vis.conn.get(c.id)!;
        if (!v.visible) return null;
        return <Cable key={c.id} conn={c} opacity={v.opacity} active={v.active} reveal={v.reveal} />;
      })}
    </group>
  );
}
