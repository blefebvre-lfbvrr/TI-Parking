import { useMemo } from 'react';
import * as THREE from 'three';
import { COURT, COURT_LAWN, GYM, PARKING, PLAZA, SCHOOL, SITE, parkingLayout } from '../../config/site';
import { useUI } from '../../state/ui';
import { LABEL_PRIO, SceneLabel } from '../labels/SceneLabel';
import { tex } from '../materials';
import { Block, Flat } from './primitives';
import { Hedge, Tree } from './Vegetation';

// Terrain commun de l'établissement : parcelle, route principale, trottoirs,
// cour centrale, parvis du gymnase, cheminements, végétation et éclairage.

// Matériaux partagés (créés une seule fois pour toute la scène)
let shared: ReturnType<typeof createMaterials> | null = null;
function useMaterials() {
  if (!shared) shared = createMaterials();
  return shared;
}

function createMaterials() {
  const grass = new THREE.MeshStandardMaterial({ map: tex.grass(), color: '#e8ece0', roughness: 1 });
  const outer = new THREE.MeshStandardMaterial({ map: tex.grass(), color: '#d4d3c6', roughness: 1 });
  const asphalt = new THREE.MeshStandardMaterial({ map: tex.asphalt(), color: '#9da1a4', roughness: 0.95 });
  const concrete = new THREE.MeshStandardMaterial({ map: tex.concrete(), color: '#ffffff', roughness: 0.9 });
  const court = new THREE.MeshStandardMaterial({ map: tex.concrete(), color: '#e2ded5', roughness: 0.92 });
  const pavers = new THREE.MeshStandardMaterial({ map: tex.pavers(), color: '#ffffff', roughness: 0.85 });
  const curb = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: 0.85 });
  const paint = new THREE.MeshStandardMaterial({ color: '#efefe9', roughness: 0.7 });
  const pole = new THREE.MeshStandardMaterial({ color: '#4c5257', roughness: 0.5, metalness: 0.6 });
  const lampHead = new THREE.MeshStandardMaterial({ color: '#e9eef2', emissive: '#fff6df', emissiveIntensity: 0.25 });
  const building = new THREE.MeshStandardMaterial({ color: '#c8c4bb', roughness: 0.9 });
  const grate = new THREE.MeshStandardMaterial({ color: '#4a4f53', roughness: 0.7, metalness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: '#9b7652', roughness: 0.75 });
  concrete.userData.tile = 3;
  court.userData.tile = 4;
  pavers.userData.tile = 1.6;
  asphalt.userData.tile = 5;
  return { grass, outer, asphalt, concrete, court, pavers, curb, paint, pole, lampHead, building, grate, wood };
}

export function StreetLamp({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const m = useMaterials();
  return (
    <group position={position} rotation-y={rotation}>
      <mesh material={m.pole} position={[0, 3.5, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 7, 10]} />
      </mesh>
      <mesh material={m.pole} position={[0.55, 6.95, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
      </mesh>
      <mesh material={m.lampHead} position={[1.05, 6.88, 0]} castShadow>
        <boxGeometry args={[0.7, 0.12, 0.32]} />
      </mesh>
    </group>
  );
}

// Arbre de cour planté dans une grille, avec un banc
function CourtTree({ x, z, seed }: { x: number; z: number; seed: number }) {
  const m = useMaterials();
  return (
    <group>
      <Block min={[x - 0.8, 0.05, z - 0.8]} max={[x + 0.8, 0.07, z + 0.8]} material={m.grate} cast={false} />
      <Tree position={[x, 0.05, z]} seed={seed} scale={0.9} />
      <Block min={[x + 1.2, 0.05, z - 0.9]} max={[x + 1.6, 0.47, z + 0.9]} material={m.wood} />
    </group>
  );
}

// Annotations de lecture du plan, visibles depuis la vue d'ensemble
function SiteTags() {
  const zone = useUI((s) => s.zone);
  if (zone !== 'site') return null;
  const tag = (pos: [number, number, number], text: string, prio: number) => (
    <SceneLabel position={pos} priority={prio} className="site-tag">
      {text}
    </SceneLabel>
  );
  return (
    <group>
      {tag([-60, 0.5, -20], 'Cour centrale', LABEL_PRIO.cour)}
      {tag([-110, 0.5, 40.5], 'Route principale', LABEL_PRIO.route)}
      {tag([PARKING.accessX + PARKING.laneOffset + 1.6, 0.5, 31.5], 'Entrée ↑', LABEL_PRIO.acces)}
      {tag([PARKING.accessX - PARKING.laneOffset - 1.6, 0.5, 29], '↓ Sortie', LABEL_PRIO.acces)}
    </group>
  );
}

export function Terrain() {
  const m = useMaterials();
  const p = SITE.parcel;
  const lay = parkingLayout(PARKING.defaultPlaces, PARKING.defaultPmr);

  // Marquage axial discontinu de la rue
  const dashes = useMemo(() => {
    const out: number[] = [];
    for (let x = -196; x < 196; x += 9) out.push(x);
    return out;
  }, []);

  // Haie en limite sur rue, ouverte sur l'accès piéton de l'école, l'accès au parking
  // et l'allée du gymnase
  const hedgeGaps: [number, number][] = [
    [-76.5, -71.5],
    [lay.accessX0 - 1.2, lay.accessX1 + 1.2],
    [5, 11],
  ];
  const hedgeSegs: [number, number][] = [];
  let hx = p.x0 + 1;
  for (const [g0, g1] of hedgeGaps) {
    hedgeSegs.push([hx, g0]);
    hx = g1;
  }
  hedgeSegs.push([hx, p.x1 - 1]);

  const streetTrees = [-106, -92, -84, -64, -54, -16, -4, 16, 26, 36];
  const northTrees = [-50, -38, -26, -14, -4, 6, 16, 26, 34];
  const westTrees = [-50, -38, -24, -10, 4, 16, 26];
  const eastTrees = [-24, -14, -4, 18];
  const courtTrees: [number, number][] = [
    [-74, -24],
    [-62, -24],
    [-50, -24],
    [-36, -24],
    [-26, -12],
    [-26, 0],
    [-74, 26],
  ];

  return (
    <group>
      {/* Sol environnant (hors parcelle) */}
      <Flat x0={-400} x1={400} z0={-400} z1={400} y={-0.03} material={m.outer} repeat={6} />
      {/* Parcelle engazonnée */}
      <Flat x0={p.x0} x1={p.x1} z0={p.z0} z1={p.z1} y={0} material={m.grass} repeat={5} />

      {/* Route principale et trottoirs */}
      <Flat x0={-400} x1={400} z0={SITE.street.z0} z1={SITE.street.z1} y={0.01} material={m.asphalt} repeat={6} />
      {dashes.map((x) => (
        <Flat key={x} x0={x} x1={x + 4.5} z0={40.42} z1={40.58} y={0.02} material={m.paint} receiveShadow={false} />
      ))}
      {/* Trottoir et bordure interrompus au droit de l'accès au parking (bateau) */}
      <Block min={[-400, 0, SITE.sidewalkN.z0]} max={[lay.accessX0, 0.14, SITE.sidewalkN.z1]} material={m.concrete} cast={false} />
      <Block min={[lay.accessX1, 0, SITE.sidewalkN.z0]} max={[400, 0.14, SITE.sidewalkN.z1]} material={m.concrete} cast={false} />
      <Block min={[-400, 0, SITE.sidewalkS.z0]} max={[400, 0.14, SITE.sidewalkS.z1]} material={m.concrete} cast={false} />
      <Block min={[-400, 0, SITE.street.z0 - 0.15]} max={[lay.accessX0, 0.16, SITE.street.z0]} material={m.curb} cast={false} />
      <Block min={[lay.accessX1, 0, SITE.street.z0 - 0.15]} max={[400, 0.16, SITE.street.z0]} material={m.curb} cast={false} />
      <Block min={[-400, 0, SITE.street.z1]} max={[400, 0.16, SITE.street.z1 + 0.15]} material={m.curb} cast={false} />

      {/* Cour centrale (le parking s'y insère) */}
      <Flat x0={COURT.x0} x1={COURT.x1} z0={COURT.z0} z1={COURT.z1} y={0.012} material={m.court} repeat={4} />
      {/* Pelouse de la station météo */}
      <Block min={[COURT_LAWN.x0 - 0.15, 0, COURT_LAWN.z0 - 0.15]} max={[COURT_LAWN.x1 + 0.15, 0.12, COURT_LAWN.z1 + 0.15]} material={m.curb} cast={false} />
      <Flat x0={COURT_LAWN.x0} x1={COURT_LAWN.x1} z0={COURT_LAWN.z0} z1={COURT_LAWN.z1} y={0.125} material={m.grass} repeat={5} />
      {/* Accès piéton de l'école depuis la route */}
      <Block min={[-76, 0, COURT.z1]} max={[-72, 0.05, SITE.sidewalkN.z0]} material={m.pavers} cast={false} />
      {/* Parvis du gymnase relié à la cour, allée vers la rue */}
      <Block min={[COURT.x1, 0, PLAZA.z0]} max={[PLAZA.x1, 0.06, PLAZA.z1]} material={m.pavers} cast={false} />
      <Block min={[6, 0, PLAZA.z1]} max={[10, 0.06, SITE.sidewalkN.z0]} material={m.pavers} cast={false} />
      {/* Allée de service autour du gymnase */}
      <Block min={[GYM.annex.x0 - 1.5, 0, GYM.z0 - 1.5]} max={[GYM.x1 + 1.5, 0.04, GYM.z0]} material={m.concrete} cast={false} />
      <Block min={[GYM.x1, 0, GYM.z0 - 1.5]} max={[GYM.x1 + 1.5, 0.04, PLAZA.z1]} material={m.concrete} cast={false} />
      <Block min={[PLAZA.x1, 0, PLAZA.z0]} max={[GYM.x1 + 1.5, 0.04, PLAZA.z1]} material={m.concrete} cast={false} />
      {/* Trottoir périphérique de l'école */}
      <Block min={[SCHOOL.main.x0 - 1.5, 0, SCHOOL.north.z0 - 1.5]} max={[SCHOOL.north.x1 + 1.5, 0.04, SCHOOL.north.z0]} material={m.concrete} cast={false} />
      <Block min={[SCHOOL.main.x0 - 1.5, 0, SCHOOL.north.z0]} max={[SCHOOL.main.x0, 0.04, SCHOOL.main.z1 + 1.5]} material={m.concrete} cast={false} />

      {/* Haie en limite sur rue */}
      {hedgeSegs.map(([a, b], i) => (
        <Hedge key={i} x0={a} x1={b} z0={32.4} z1={33.4} h={1.2} />
      ))}

      {/* Végétation */}
      {streetTrees.map((x, i) => (
        <Tree key={'s' + i} position={[x, 0, 31.3]} seed={i + 1} scale={0.95} />
      ))}
      {northTrees.map((x, i) => (
        <Tree key={'n' + i} position={[x, 0, -27.5]} seed={i + 20} scale={1.05} />
      ))}
      {westTrees.map((z, i) => (
        <Tree key={'w' + i} position={[-108, 0, z]} seed={i + 40} />
      ))}
      {eastTrees.map((z, i) => (
        <Tree key={'e' + i} position={[35.5, 0, z]} seed={i + 60} />
      ))}
      {[-100, -70, -36, -12, 14, 40].map((x, i) => (
        <Tree key={'o' + i} position={[x, 0, 54]} seed={i + 80} scale={1.15} />
      ))}
      {courtTrees.map(([x, z], i) => (
        <CourtTree key={'c' + i} x={x} z={z} seed={100 + i} />
      ))}
      <Tree position={[-22, 0.12, 25]} seed={92} scale={0.9} />
      <Tree position={[24, 0, 22]} seed={93} />

      {/* Bâtiments voisins hors parcelle (volumes neutres, en retrait) */}
      <Block min={[-170, 0, -90]} max={[-146, 8, -68]} material={m.building} />
      <Block min={[64, 0, -60]} max={[86, 11, -40]} material={m.building} />
      <Block min={[70, 0, 4]} max={[88, 7, 22]} material={m.building} />

      {/* Éclairage public et de la cour */}
      {[-96, -64, -24, 0, 24].map((x) => (
        <StreetLamp key={x} position={[x, 0.14, 34.5]} rotation={-Math.PI / 2} />
      ))}
      <StreetLamp position={[-70, 0.05, -10]} rotation={0} />
      <StreetLamp position={[-30, 0.05, -18]} rotation={Math.PI} />

      <SiteTags />
    </group>
  );
}
