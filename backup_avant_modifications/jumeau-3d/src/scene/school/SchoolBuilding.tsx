import { useMemo } from 'react';
import * as THREE from 'three';
import { SCHOOL } from '../../config/site';
import { paintedTexture, tex } from '../materials';
import { Block, InstancedBoxes, type BoxSpec } from '../site/primitives';

// Bâtiment scolaire : représentation extérieure uniquement (pas d'intérieur,
// pas de capteurs). Il complète le contexte architectural de l'établissement.

const mats = {
  wall: new THREE.MeshStandardMaterial({ map: tex.concrete(), color: '#efe9dd', roughness: 0.9 }),
  band: new THREE.MeshStandardMaterial({ color: '#c8c1b3', roughness: 0.85 }),
  plinth: new THREE.MeshStandardMaterial({ color: '#a19b91', roughness: 0.9 }),
  coping: new THREE.MeshStandardMaterial({ color: '#b9b3a8', roughness: 0.8 }),
  roof: new THREE.MeshStandardMaterial({ color: '#8e9296', roughness: 0.95 }),
  glass: new THREE.MeshStandardMaterial({ color: '#3d4b56', metalness: 0.55, roughness: 0.14 }),
  frame: new THREE.MeshStandardMaterial({ color: '#545b61', roughness: 0.5, metalness: 0.4 }),
  sill: new THREE.MeshStandardMaterial({ color: '#d2ccc1', roughness: 0.8 }),
  door: new THREE.MeshStandardMaterial({ color: '#4d6578', roughness: 0.6, metalness: 0.2 }),
  hallGlass: new THREE.MeshStandardMaterial({ color: '#9fb6c3', transparent: true, opacity: 0.42, metalness: 0.3, roughness: 0.06, depthWrite: false }),
  steel: new THREE.MeshStandardMaterial({ color: '#b5bcc1', roughness: 0.45, metalness: 0.6 }),
  equipment: new THREE.MeshStandardMaterial({ color: '#a7acb0', roughness: 0.6, metalness: 0.3 }),
  wallPlain: new THREE.MeshStandardMaterial({ color: '#ebe5d9', roughness: 0.9 }),
  clearGlass: new THREE.MeshStandardMaterial({ color: '#b9ccd6', transparent: true, opacity: 0.28, metalness: 0.2, roughness: 0.05, depthWrite: false }),
  floor: new THREE.MeshStandardMaterial({ color: '#c9c2b4', roughness: 0.8 }),
  interior: new THREE.MeshStandardMaterial({ color: '#e4ded2', roughness: 0.9 }),
  classDoor: new THREE.MeshStandardMaterial({ color: '#7d6a55', roughness: 0.7 }),
  ceilingLight: new THREE.MeshStandardMaterial({ color: '#f7f6f0', emissive: '#fffbe9', emissiveIntensity: 0.9 }),
};
mats.wall.userData.tile = 3;

type Facade = 'est' | 'ouest' | 'sud' | 'nord';

// Fenêtres d'une façade : cadres, vitrages, meneaux et appuis
function windows(facade: Facade, plane: number, centers: number[], skip: (c: number, floor: number) => boolean = () => false) {
  const frames: BoxSpec[] = [];
  const glass: BoxSpec[] = [];
  const sills: BoxSpec[] = [];
  const out = facade === 'est' || facade === 'sud' ? 1 : -1;
  const alongX = facade === 'sud' || facade === 'nord';
  const box = (n0: number, n1: number, y0: number, y1: number, c0: number, c1: number): BoxSpec => {
    const a = Math.min(plane + out * n0, plane + out * n1);
    const b = Math.max(plane + out * n0, plane + out * n1);
    return alongX ? [[c0, y0, a], [c1, y1, b]] : [[a, y0, c0], [b, y1, c1]];
  };
  SCHOOL.floors.forEach(([y0, y1], f) => {
    for (const c of centers) {
      if (skip(c, f)) continue;
      frames.push(box(0, 0.07, y0 - 0.06, y1 + 0.06, c - 1.26, c + 1.26));
      frames.push(box(0, 0.12, y0, y1, c - 0.03, c + 0.03));
      glass.push(box(0, 0.1, y0, y1, c - 1.2, c + 1.2));
      sills.push(box(0, 0.2, y0 - 0.12, y0 - 0.04, c - 1.32, c + 1.32));
    }
  });
  return { frames, glass, sills };
}

function range(a: number, b: number, step: number) {
  const r: number[] = [];
  for (let v = a; v <= b + 1e-6; v += step) r.push(v);
  return r;
}

// Volume d'aile : murs, soubassement, bandeau d'étage, acrotère et toiture-terrasse
function Wing({ x0, x1, z0, z1, h, solid = true }: { x0: number; x1: number; z0: number; z1: number; h: number; solid?: boolean }) {
  const t = 0.25;
  return (
    <group>
      {solid && <Block min={[x0, 0, z0]} max={[x1, h, z1]} material={mats.wall} />}
      {solid ? (
        <Block min={[x0 - 0.04, 0, z0 - 0.04]} max={[x1 + 0.04, 0.6, z1 + 0.04]} material={mats.plinth} />
      ) : (
        // Aile creusée (couloirs) : soubassement en périphérie seulement, ouvert sur le hall
        <>
          <Block min={[x0 - 0.04, 0, z0 - 0.04]} max={[x0 + 0.3, 0.6, z1 + 0.04]} material={mats.plinth} />
          <Block min={[x0, 0, z0 - 0.04]} max={[x1 + 0.04, 0.6, z0 + 0.3]} material={mats.plinth} />
          <Block min={[x0, 0, z1 - 0.3]} max={[x1 + 0.04, 0.6, z1 + 0.04]} material={mats.plinth} />
          <Block min={[x1 - 0.25, 0, z0]} max={[x1 + 0.04, 0.6, SCHOOL.hall.z0]} material={mats.plinth} />
          <Block min={[x1 - 0.25, 0, SCHOOL.hall.z1]} max={[x1 + 0.04, 0.6, z1]} material={mats.plinth} />
        </>
      )}
      <Block min={[x0 - 0.06, 3.72, z0 - 0.06]} max={[x1 + 0.06, 4.0, z1 + 0.06]} material={mats.band} />
      <Block min={[x0 + t, h, z0 + t]} max={[x1 - t, h + 0.08, z1 - t]} material={mats.roof} cast={false} />
      <Block min={[x0 - 0.08, h, z0 - 0.08]} max={[x1 + 0.08, h + 0.6, z0 + t]} material={mats.coping} />
      <Block min={[x0 - 0.08, h, z1 - t]} max={[x1 + 0.08, h + 0.6, z1 + 0.08]} material={mats.coping} />
      <Block min={[x0 - 0.08, h, z0]} max={[x0 + t, h + 0.6, z1]} material={mats.coping} />
      <Block min={[x1 - t, h, z0]} max={[x1 + 0.08, h + 0.6, z1]} material={mats.coping} />
    </group>
  );
}

function Hall() {
  const hl = SCHOOL.hall;
  const sign = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: paintedTexture('enseigne-ecole', (ctx, w, h) => {
          ctx.fillStyle = '#2f3a42';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#eef0ee';
          ctx.font = 'bold 82px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('G R O U P E   S C O L A I R E', w / 2, h / 2 + 4);
        }, 1600, 128),
      }),
    [],
  );
  const mullions: BoxSpec[] = range(hl.z0, hl.z1, 1.25).map((z) => [[hl.x1 - 0.06, 0, z - 0.05], [hl.x1 + 0.06, hl.h - 0.3, z + 0.05]]);
  mullions.push([[hl.x1 - 0.06, 2.55, hl.z0], [hl.x1 + 0.06, 2.65, hl.z1]]);
  return (
    <group>
      <Block min={[hl.x0, 0, hl.z0]} max={[hl.x1, hl.h - 0.3, hl.z1]} material={mats.hallGlass} cast={false} />
      <InstancedBoxes boxes={mullions} material={mats.frame} />
      <Block min={[hl.x0, hl.h - 0.3, hl.z0 - 0.5]} max={[hl.x1 + 0.5, hl.h, hl.z1 + 0.5]} material={mats.coping} />
      <mesh material={sign} position={[hl.x1 + 0.51, hl.h - 0.15, (hl.z0 + hl.z1) / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[9.6, 0.28]} />
      </mesh>
      {/* Portes d'entrée */}
      <Block min={[hl.x1 - 0.08, 0, -4.2]} max={[hl.x1 + 0.04, 2.4, -1.8]} material={mats.door} />
    </group>
  );
}

function Preau() {
  const p = SCHOOL.preau;
  const cols = [p.z0 + 0.3, p.z0 + 4.2, p.z0 + 8.1, p.z1 - 0.3];
  return (
    <group>
      <Block min={[p.x0, p.h - 0.25, p.z0]} max={[p.x1, p.h, p.z1]} material={mats.coping} />
      <Block min={[p.x1 - 0.18, p.h - 0.45, p.z0]} max={[p.x1, p.h - 0.25, p.z1]} material={mats.steel} />
      {cols.map((z) => (
        <mesh key={z} material={mats.steel} position={[p.x1 - 0.3, (p.h - 0.25) / 2, z]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, p.h - 0.25, 12]} />
        </mesh>
      ))}
    </group>
  );
}


// Aile des classes : couloirs vitrés côté cour (rez-de-chaussée et étage).
// Les salles de classe restent un volume plein : seuls les couloirs sont visibles.
export const CORRIDOR_INNER_X = -86.8;

function CorridorWing() {
  const m = SCHOOL.main;
  const hall = SCHOOL.hall;
  const xi = CORRIDOR_INNER_X;
  const xa = m.x1 - 0.25;
  const xb = m.x1;
  const parts = useMemo(() => {
    const centers = range(m.z0 + 3, m.z1 - 3, 3.6);
    const skip0 = (c: number) => c > hall.z0 - 1.5 && c < hall.z1 + 1.5;
    // rangées de la façade : [bas, haut, niveau de fenêtre (-1 : aucune)]
    const rows: [number, number, number][] = [
      [0, 1.0, -1],
      [1.0, 2.7, 0],
      [2.7, 3.72, -1],
      [3.72, 4.7, -1],
      [4.7, 6.4, 1],
      [6.4, m.h, -1],
    ];
    const cuts = new Set<number>([m.z0, m.z1, hall.z0, hall.z1]);
    centers.forEach((c) => {
      cuts.add(c - 1.2);
      cuts.add(c + 1.2);
    });
    const zs = [...cuts].filter((z) => z >= m.z0 && z <= m.z1).sort((a, b) => a - b);
    const solid: BoxSpec[] = [];
    const glass: BoxSpec[] = [];
    for (const [y0, y1, f] of rows) {
      let run: number | null = null;
      for (let i = 0; i < zs.length - 1; i++) {
        const za = zs[i], zb = zs[i + 1], zc = (za + zb) / 2;
        const inHall = y1 <= 3.72 + 1e-6 && zc > hall.z0 && zc < hall.z1;
        const inWin = f >= 0 && centers.some((c) => Math.abs(zc - c) < 1.2 && !(f === 0 && skip0(c)));
        if (inWin) glass.push([[xa + 0.17, y0, za], [xa + 0.21, y1, zb]]);
        const isSolid = !inHall && !inWin;
        if (isSolid && run === null) run = za;
        if (!isSolid && run !== null) {
          solid.push([[xa, y0, run], [xb, y1, za]]);
          run = null;
        }
      }
      if (run !== null) solid.push([[xa, y0, run], [xb, y1, zs[zs.length - 1]]]);
    }
    // cadres des fenêtres du couloir (montants, traverses et meneau, sans panneau plein)
    const frames: BoxSpec[] = [];
    SCHOOL.floors.forEach(([y0, y1], f) => {
      for (const c of centers) {
        if (f === 0 && skip0(c)) continue;
        const o0 = xb, o1 = xb + 0.07, w = 0.06;
        frames.push([[o0, y0 - w, c - 1.26], [o1, y0, c + 1.26]], [[o0, y1, c - 1.26], [o1, y1 + w, c + 1.26]]);
        frames.push([[o0, y0, c - 1.26], [o1, y1, c - 1.2]], [[o0, y0, c + 1.2], [o1, y1, c + 1.26]]);
        frames.push([[o0, y0, c - 0.03], [xb + 0.1, y1, c + 0.03]]);
      }
    });
    // portes des salles de classe, sur la paroi intérieure du couloir
    const doors: BoxSpec[] = [];
    for (let z = m.z0 + 5; z < m.z1 - 3; z += 7.2)
      for (const y of [0.05, 3.97]) doors.push([[xi, y, z - 0.5], [xi + 0.05, y + 2.1, z + 0.5]]);
    const lights: BoxSpec[] = [];
    for (let z = m.z0 + 2.5; z < m.z1 - 1; z += 4)
      for (const y of [3.62, m.h - 0.32]) lights.push([[-85.8, y, z - 0.6], [-85.2, y + 0.04, z + 0.6]]);
    return { solid, glass, doors, lights, frames };
  }, [m, hall, xa, xb, xi]);
  return (
    <group>
      {/* Volume des salles de classe (non développées) */}
      <Block min={[m.x0, 0, m.z0]} max={[xi, m.h, m.z1]} material={mats.wall} />
      {/* Couloirs : sol, plancher d'étage, plafond, extrémités */}
      <Block min={[xi, 0, m.z0]} max={[xa, 0.05, m.z1]} material={mats.floor} cast={false} />
      <Block min={[xi, 3.72, m.z0]} max={[xa, 3.97, m.z1]} material={mats.floor} />
      <Block min={[xi, m.h - 0.25, m.z0]} max={[xa, m.h, m.z1]} material={mats.interior} />
      <Block min={[xi, 0, m.z0]} max={[xb, m.h, m.z0 + 0.25]} material={mats.wall} />
      <Block min={[xi, 0, m.z1 - 0.25]} max={[xb, m.h, m.z1]} material={mats.wall} />
      {/* Façade sur cour : trumeaux, allèges et bandeaux pleins, vitrages transparents */}
      <InstancedBoxes boxes={parts.solid} material={mats.wallPlain} />
      <InstancedBoxes boxes={parts.glass} material={mats.clearGlass} cast={false} />
      <InstancedBoxes boxes={parts.frames} material={mats.frame} cast={false} />
      <InstancedBoxes boxes={parts.doors} material={mats.classDoor} cast={false} />
      <InstancedBoxes boxes={parts.lights} material={mats.ceilingLight} cast={false} />
    </group>
  );
}

export function SchoolBuilding() {
  const { main: m, north: n } = SCHOOL;
  const win = useMemo(() => {
    const hall = SCHOOL.hall;
    const parts = [
      // Aile des classes : façade sur cour (est) et façade arrière (ouest)
      // (façade sur cour : cadres et appuis seulement, vitrages transparents dans CorridorWing)
      { ...windows('est', m.x1, range(m.z0 + 3, m.z1 - 3, 3.6), (c, f) => f === 0 && c > hall.z0 - 1.5 && c < hall.z1 + 1.5), glass: [] as BoxSpec[], frames: [] as BoxSpec[] },
      windows('ouest', m.x0, range(m.z0 + 3, m.z1 - 3, 3.6)),
      windows('sud', m.z1, [m.x0 + 4, m.x0 + 9, m.x0 + 14]),
      // Aile nord : façade sur cour (sud) et façade arrière (nord)
      windows('sud', n.z1, range(m.x1 + 3.5, n.x1 - 3, 3.6)),
      windows('nord', n.z0, range(n.x0 + 3, n.x1 - 3, 3.6)),
      windows('est', n.x1, [n.z0 + 4, n.z1 - 4]),
    ];
    return {
      frames: parts.flatMap((p) => p.frames),
      glass: parts.flatMap((p) => p.glass),
      sills: parts.flatMap((p) => p.sills),
    };
  }, [m, n]);

  return (
    <group>
      <Wing {...m} solid={false} />
      <CorridorWing />
      <Wing {...n} />
      <InstancedBoxes boxes={win.glass} material={mats.glass} cast={false} />
      <InstancedBoxes boxes={win.frames} material={mats.frame} cast={false} />
      <InstancedBoxes boxes={win.sills} material={mats.sill} cast={false} />
      <Hall />
      <Preau />
      {/* Issues de secours */}
      <Block min={[m.x1 - 0.05, 0, m.z0 + 1.2]} max={[m.x1 + 0.06, 2.3, m.z0 + 2.9]} material={mats.door} />
      <Block min={[m.x1 - 0.05, 0, m.z1 - 2.9]} max={[m.x1 + 0.06, 2.3, m.z1 - 1.2]} material={mats.door} />
      <Block min={[n.x1 - 8, 0, n.z1 - 0.05]} max={[n.x1 - 6, 2.3, n.z1 + 0.06]} material={mats.door} />
      {/* Équipements techniques en toiture */}
      <Block min={[-96, m.h, -20]} max={[-91, m.h + 1.4, -16]} material={mats.equipment} />
      <Block min={[-96, m.h, 4]} max={[-92, m.h + 1.1, 7]} material={mats.equipment} />
      <Block min={[-97, m.h, -30]} max={[-91, m.h + 2.3, -26]} material={mats.wall} />
      <Block min={[-72, n.h, -43]} max={[-67, n.h + 1.3, -39]} material={mats.equipment} />
    </group>
  );
}
