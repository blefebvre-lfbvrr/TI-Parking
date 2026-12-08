// Pièces élémentaires réutilisées par tous les modèles : PCB, connecteurs,
// boîtiers de puces, composants CMS… (géométries et matériaux partagés).
import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { PITCH } from '../data/pins';

// ------------------------------------------------------------------ matériaux
export const MAT = {
  gold: new THREE.MeshStandardMaterial({ color: '#d6b25e', metalness: 1, roughness: 0.28 }),
  tin: new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 1, roughness: 0.32 }),
  steel: new THREE.MeshStandardMaterial({ color: '#b8bcc4', metalness: 0.95, roughness: 0.22 }),
  brass: new THREE.MeshStandardMaterial({ color: '#c79a3c', metalness: 1, roughness: 0.3 }),
  blackPlastic: new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.55, metalness: 0.05 }),
  darkPlastic: new THREE.MeshStandardMaterial({ color: '#232428', roughness: 0.6 }),
  whitePlastic: new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.5 }),
  epoxy: new THREE.MeshStandardMaterial({ color: '#17181b', roughness: 0.38, metalness: 0.1 }),
  ceramicTan: new THREE.MeshStandardMaterial({ color: '#b89a6a', roughness: 0.6 }),
  ceramicGrey: new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.55 }),
  hole: new THREE.MeshBasicMaterial({ color: '#050506' }),
  copper: new THREE.MeshStandardMaterial({ color: '#c9874a', metalness: 1, roughness: 0.35 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: 0.9 }),
};

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 24);
export const GEO = { box, cyl };

// ------------------------------------------------------------------ PCB
/** Carte en époxy avec bords arrondis, trous de fixation et sérigraphie. */
export function Pcb({
  w,
  d,
  t = 1.6,
  color,
  texture,
  holes = [],
  radius = 1.2,
  y = 0,
  edge = '#c9a66b',
}: {
  w: number;
  d: number;
  t?: number;
  color: string;
  texture?: THREE.Texture;
  holes?: [number, number, number][];
  radius?: number;
  y?: number;
  edge?: string;
}) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const x0 = -w / 2;
    const z0 = -d / 2;
    const r = radius;
    s.moveTo(x0 + r, z0);
    s.lineTo(x0 + w - r, z0);
    s.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + r);
    s.lineTo(x0 + w, z0 + d - r);
    s.quadraticCurveTo(x0 + w, z0 + d, x0 + w - r, z0 + d);
    s.lineTo(x0 + r, z0 + d);
    s.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r);
    s.lineTo(x0, z0 + r);
    s.quadraticCurveTo(x0, z0, x0 + r, z0);
    for (const [hx, hz, hr] of holes) {
      const h = new THREE.Path();
      h.absarc(hx, hz, hr, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 16 });
    // Shape dans le plan XY (Y = Z local) : on bascule pour poser la carte à plat
    g.rotateX(Math.PI / 2);
    g.translate(0, t, 0);
    return g;
  }, [w, d, t, holes, radius]);
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.08 }),
      new THREE.MeshStandardMaterial({ color: edge, roughness: 0.7 }),
    ],
    [color, edge],
  );
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={geo} material={mats} castShadow receiveShadow />
      {texture && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, t + 0.012, 0]}>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial map={texture} transparent roughness={0.5} polygonOffset polygonOffsetFactor={-2} depthWrite={false} />
        </mesh>
      )}
      {holes.map(([hx, hz, hr], i) => (
        <mesh key={i} position={[hx, t / 2, hz]} material={MAT.tin}>
          <torusGeometry args={[hr + 0.55, 0.45, 8, 24]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ connecteurs
/** Rangées de connecteurs femelles (instanciées). positions = centre de chaque contact, au sommet. */
export function FemaleHeaders({ positions, height = 8.5, base = 1.6 }: { positions: [number, number, number][]; height?: number; base?: number }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const hole = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    positions.forEach((p, i) => {
      m.compose(new THREE.Vector3(p[0], base + height / 2, p[2]), new THREE.Quaternion(), new THREE.Vector3(PITCH - 0.04, height, PITCH - 0.04));
      body.current!.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p[0], base + height + 0.01, p[2]), new THREE.Quaternion(), new THREE.Vector3(1.05, 0.02, 1.05));
      hole.current!.setMatrixAt(i, m);
    });
    body.current!.instanceMatrix.needsUpdate = true;
    hole.current!.instanceMatrix.needsUpdate = true;
    body.current!.computeBoundingSphere();
    hole.current!.computeBoundingSphere();
  }, [positions, height, base]);
  return (
    <>
      <instancedMesh ref={body} args={[box, MAT.blackPlastic, positions.length]} castShadow />
      <instancedMesh ref={hole} args={[box, MAT.hole, positions.length]} />
    </>
  );
}

/** Broches mâles (embase plastique + picot doré). tip = sommet du picot. */
export function MalePins({
  positions,
  length = 8.5,
  base = 1.6,
  down = false,
  baseColor = MAT.blackPlastic,
}: {
  positions: [number, number, number][];
  length?: number;
  base?: number;
  down?: boolean;
  baseColor?: THREE.Material;
}) {
  const body = useRef<THREE.InstancedMesh>(null);
  const pin = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const s = down ? -1 : 1;
    positions.forEach((p, i) => {
      m.compose(new THREE.Vector3(p[0], base + s * 1.25, p[2]), new THREE.Quaternion(), new THREE.Vector3(PITCH - 0.05, 2.5, PITCH - 0.05));
      body.current!.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p[0], base + (s * length) / 2, p[2]), new THREE.Quaternion(), new THREE.Vector3(0.64, length, 0.64));
      pin.current!.setMatrixAt(i, m);
    });
    body.current!.instanceMatrix.needsUpdate = true;
    pin.current!.instanceMatrix.needsUpdate = true;
    body.current!.computeBoundingSphere();
    pin.current!.computeBoundingSphere();
  }, [positions, length, base, down]);
  return (
    <>
      <instancedMesh ref={body} args={[box, baseColor, positions.length]} castShadow />
      <instancedMesh ref={pin} args={[box, MAT.gold, positions.length]} />
    </>
  );
}

/** Embase Grove 4 points (pas 2 mm), verticale, détrompeur. */
export function GroveSocket({ position, rot = 0, color = '#f1efe8' }: { position: [number, number, number]; rot?: number; color?: string }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.45 }), [color]);
  return (
    <group position={position} rotation={[0, (rot * Math.PI) / 180, 0]}>
      <mesh position={[0, 3.15, 0]} material={mat} castShadow scale={[10, 6.3, 5]} geometry={box} />
      <mesh position={[0, 6.31, 0]} material={MAT.hole} scale={[8.6, 0.02, 3.4]} geometry={box} />
      {[-3, -1, 1, 3].map((x) => (
        <mesh key={x} position={[x, 5.2, 0]} material={MAT.gold} scale={[0.5, 2.2, 0.5]} geometry={box} />
      ))}
      {/* détrompeurs latéraux */}
      <mesh position={[0, 3.6, 2.7]} material={mat} scale={[3, 4.2, 0.5]} geometry={box} />
    </group>
  );
}

// ------------------------------------------------------------------ puces
/** Boîtier QFP/TQFP avec pattes sur 4 côtés et marquage. */
export function QFP({ size, pins, position, rot = 0, label, sub, t = 1.2 }: { size: number; pins: number; position: [number, number, number]; rot?: number; label: string; sub?: string; t?: number }) {
  const legs = useRef<THREE.InstancedMesh>(null);
  const perSide = pins / 4;
  const pitch = (size - 2) / perSide;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let i = 0;
    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < perSide; k++) {
        const off = -size / 2 + 1 + pitch * (k + 0.5);
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (side * Math.PI) / 2);
        const p = new THREE.Vector3(off, 0.35, size / 2 + 0.6).applyQuaternion(q);
        m.compose(p, q, new THREE.Vector3(Math.max(0.15, pitch * 0.45), 0.25, 1.3));
        legs.current!.setMatrixAt(i++, m);
      }
    }
    legs.current!.instanceMatrix.needsUpdate = true;
    legs.current!.computeBoundingSphere();
  }, [size, perSide, pitch]);
  const tex = useMemo(() => chipTexture(label, sub, size), [label, sub, size]);
  return (
    <group position={position} rotation={[0, (rot * Math.PI) / 180, 0]}>
      <mesh position={[0, t / 2 + 0.15, 0]} scale={[size, t, size]} geometry={box} material={MAT.epoxy} castShadow />
      <mesh position={[0, t + 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial map={tex} transparent roughness={0.6} depthWrite={false} />
      </mesh>
      <instancedMesh ref={legs} args={[box, MAT.tin, pins]} />
    </group>
  );
}

/** Boîtier sans pattes visibles (QFN, SOIC…). */
export function Chip({ w, d, t = 1, position, rot = 0, label, sub, legs = 0, mat = MAT.epoxy }: { w: number; d: number; t?: number; position: [number, number, number]; rot?: number; label?: string; sub?: string; legs?: number; mat?: THREE.Material }) {
  const tex = useMemo(() => (label ? chipTexture(label, sub, Math.max(w, d), w, d) : null), [label, sub, w, d]);
  return (
    <group position={position} rotation={[0, (rot * Math.PI) / 180, 0]}>
      <mesh position={[0, t / 2 + 0.1, 0]} scale={[w, t, d]} geometry={box} material={mat} castShadow />
      {tex && (
        <mesh position={[0, t + 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial map={tex} transparent depthWrite={false} />
        </mesh>
      )}
      {legs > 0 &&
        Array.from({ length: legs }, (_, i) => {
          const x = -w / 2 + (w / legs) * (i + 0.5);
          return (
            <group key={i}>
              <mesh position={[x, 0.3, d / 2 + 0.5]} scale={[0.4, 0.3, 1]} geometry={box} material={MAT.tin} />
              <mesh position={[x, 0.3, -d / 2 - 0.5]} scale={[0.4, 0.3, 1]} geometry={box} material={MAT.tin} />
            </group>
          );
        })}
    </group>
  );
}

const chipCache = new Map<string, THREE.CanvasTexture>();
function chipTexture(label: string, sub: string | undefined, size: number, w = size, d = size) {
  const key = `${label}|${sub}|${w}|${d}`;
  const hit = chipCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  const s = 40;
  c.width = Math.round(w * s);
  c.height = Math.round(d * s);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(210,210,215,0.75)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fs = Math.min(c.width / (label.length * 0.62), c.height * 0.22);
  ctx.font = `600 ${fs}px "Segoe UI",Arial,sans-serif`;
  ctx.fillText(label, c.width / 2, c.height * (sub ? 0.42 : 0.5));
  if (sub) {
    ctx.font = `500 ${fs * 0.62}px "Segoe UI",Arial,sans-serif`;
    ctx.fillText(sub, c.width / 2, c.height * 0.66);
  }
  // repère de la broche 1
  ctx.beginPath();
  ctx.arc(c.width * 0.15, c.height * 0.15, Math.min(c.width, c.height) * 0.05, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  chipCache.set(key, t);
  return t;
}

// ------------------------------------------------------------------ CMS et divers
/** Petits composants CMS (résistances, condensateurs) : liste [x, z, rotDeg, type]. */
export function Smd({ items, y = 1.6 }: { items: [number, number, number, 'r' | 'c' | 'l'][]; y?: number }) {
  return (
    <group position={[0, y, 0]}>
      {items.map(([x, z, r, k], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, (r * Math.PI) / 180, 0]}>
          <mesh position={[0, 0.25, 0]} scale={[1.6, 0.5, 0.8]} geometry={box} material={k === 'r' ? MAT.epoxy : k === 'c' ? MAT.ceramicTan : MAT.ceramicGrey} />
          <mesh position={[-0.72, 0.26, 0]} scale={[0.3, 0.52, 0.82]} geometry={box} material={MAT.tin} />
          <mesh position={[0.72, 0.26, 0]} scale={[0.3, 0.52, 0.82]} geometry={box} material={MAT.tin} />
        </group>
      ))}
    </group>
  );
}

/** LED CMS (0805) avec couleur d'émission. */
export function SmdLed({ position, color, on = false }: { position: [number, number, number]; color: string; on?: boolean }) {
  return (
    <mesh position={position} scale={[1.6, 0.6, 0.9]} geometry={box}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={on ? 2.2 : 0.15} transparent opacity={0.9} toneMapped={!on} />
    </mesh>
  );
}

/** Condensateur électrolytique CMS (cylindre aluminium sur socle noir). */
export function ElCap({ position, r = 3, h = 5.4 }: { position: [number, number, number]; r?: number; h?: number }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} scale={[r * 2.1, 1, r * 2.1]} geometry={box} material={MAT.blackPlastic} />
      <mesh position={[0, 1 + h / 2, 0]} scale={[r, h, r]} geometry={cyl} material={MAT.steel} castShadow />
      <mesh position={[0, 1 + h + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 0.98, 24]} />
        <meshStandardMaterial color="#9aa0a8" metalness={0.9} roughness={0.35} />
      </mesh>
      <mesh position={[r * 0.55, 1 + h + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 0.5, r * 1.7, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#1a1a1a" />
      </mesh>
    </group>
  );
}

/** Quartz en boîtier HC-49 CMS. */
export function Crystal({ position, rot = 0, len = 11 }: { position: [number, number, number]; rot?: number; len?: number }) {
  return (
    <group position={position} rotation={[0, (rot * Math.PI) / 180, 0]}>
      <mesh position={[0, 1.8, 0]} scale={[len, 3.4, 4.6]} material={MAT.steel} castShadow>
        <capsuleGeometry args={[0.5, 0.0001, 8, 16]} />
      </mesh>
      <mesh position={[0, 0.25, 0]} scale={[len + 1, 0.5, 4.8]} geometry={box} material={MAT.blackPlastic} />
    </group>
  );
}

/** Bouton poussoir CMS (6 x 6 ou 3 x 6). */
export function Button({ position, w = 6, d = 3.5, color = '#d9d9d9' }: { position: [number, number, number]; w?: number; d?: number; color?: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]} scale={[w, 1.8, d]} geometry={box} material={MAT.steel} castShadow />
      <mesh position={[0, 2.3, 0]} scale={[w * 0.45, 1.2, d * 0.55]} geometry={box}>
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Prise USB-B femelle (Mega). */
export function UsbB({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 5.5, 0]} scale={[16.3, 11, 12]} geometry={box} material={MAT.steel} castShadow />
      <mesh position={[-8.2, 6.2, 0]} scale={[0.2, 7.2, 8]} geometry={box} material={MAT.hole} />
      <mesh position={[-6.5, 6.2, 0]} scale={[3, 4.5, 5.2]} geometry={box} material={MAT.whitePlastic} />
    </group>
  );
}

/** Prise jack 2,1 mm. */
export function BarrelJack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 5.5, 0]} scale={[14, 11, 9]} geometry={box} material={MAT.blackPlastic} castShadow />
      <mesh position={[-7.01, 6, 0]} rotation={[0, 0, Math.PI / 2]} scale={[3.2, 0.2, 3.2]} geometry={cyl} material={MAT.hole} />
      <mesh position={[-6.9, 6, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 4, 1]} geometry={cyl} material={MAT.tin} />
    </group>
  );
}

/** Prise micro-USB. */
export function MicroUsb({ position, rot = 0 }: { position: [number, number, number]; rot?: number }) {
  return (
    <group position={position} rotation={[0, (rot * Math.PI) / 180, 0]}>
      <mesh position={[0, 1.4, 0]} scale={[5.6, 2.8, 7.6]} geometry={box} material={MAT.steel} castShadow />
      <mesh position={[2.81, 1.5, 0]} scale={[0.05, 1.6, 6]} geometry={box} material={MAT.hole} />
    </group>
  );
}

/** Plaque d'ombre douce sous un module (remplace les ombres portées coûteuses). */
const shadowTex = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
export function SoftShadow({ w, d, y = -0.05 }: { w: number; d: number; y?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} scale={[w * 1.35, d * 1.35, 1]} renderOrder={-1}>
      <planeGeometry />
      <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.6} />
    </mesh>
  );
}
