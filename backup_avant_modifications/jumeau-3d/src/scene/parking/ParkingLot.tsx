import { useMemo } from 'react';
import * as THREE from 'three';
import { IR_ENTREE_Z } from '../../config/sensors';
import { PARKING, SITE, parkingLayout, type SpaceDef } from '../../config/site';
import { useParking } from '../../data/parking/store';
import { arrowTexture, groundLabelTexture, paintedTexture, tex, wheelchairTexture } from '../materials';
import { Block, Flat, InstancedBoxes, type BoxSpec } from '../site/primitives';
import { StreetLamp } from '../site/Terrain';
import { Hedge } from '../site/Vegetation';
import { AccessTerminal, Barrier, IrBeamSensor } from './AccessControl';
import { CAR_COLORS, Car } from './Car';

// Parking du personnel, au centre de la cour : aire de stationnement, accès à deux
// voies (entrée / sortie) avec une barrière par voie, signalisation.
// Capteurs : uniquement le capteur IR d'entrée et le capteur IR de la place PMR.

export type SpaceState = 'libre' | 'occupee' | 'inconnu' | 'nonsurv';

export const SPACE_COLORS: Record<SpaceState | 'pmr', string> = {
  libre: '#3f9b63',
  occupee: '#c4463e',
  pmr: '#3a73b8',
  inconnu: '#8a9096',
  nonsurv: '#9a9488',
};

const mats0 = {
  asphalt: new THREE.MeshStandardMaterial({ map: tex.asphalt(), color: '#8f9396', roughness: 0.95 }),
  concrete: new THREE.MeshStandardMaterial({ map: tex.concrete(), roughness: 0.9 }),
  curb: new THREE.MeshStandardMaterial({ color: '#bdbab2', roughness: 0.85 }),
  paint: new THREE.MeshStandardMaterial({ color: '#efefe9', roughness: 0.7 }),
  yellow: new THREE.MeshStandardMaterial({ color: '#e0b93e', roughness: 0.7 }),
  pmrPaint: new THREE.MeshStandardMaterial({ color: '#3d679a', roughness: 0.75 }),
  wheelStop: new THREE.MeshStandardMaterial({ color: '#d6d3cb', roughness: 0.8 }),
  irBody: new THREE.MeshStandardMaterial({ color: '#2c3136', roughness: 0.5 }),
  signPost: new THREE.MeshStandardMaterial({ color: '#6b7177', metalness: 0.6, roughness: 0.4 }),
  fence: new THREE.MeshStandardMaterial({ color: '#46524c', metalness: 0.5, roughness: 0.5 }),
};
mats0.asphalt.userData.tile = 5;
mats0.concrete.userData.tile = 3;
const mats = mats0;

// État affiché d'une place.
// - Démonstration : état simulé.
// - Mode réel : seule la place PMR est mesurée (capteur IR). Les places ordinaires
//   ne sont pas surveillées individuellement.
export function spaceState(s: SpaceDef, occupied: number, source: 'demo' | 'reel', linkOk: boolean): SpaceState {
  if (source === 'reel' && s.kind === 'normal') return 'nonsurv';
  if (!linkOk) return 'inconnu';
  return occupied ? 'occupee' : 'libre';
}

function SpaceSurface({ s, state }: { s: SpaceDef; state: SpaceState }) {
  const z0 = PARKING.rowBackZ;
  const z1 = PARKING.rowFrontZ;
  const color = state === 'libre' && s.kind === 'pmr' ? SPACE_COLORS.pmr : SPACE_COLORS[state];
  const overlay = useMemo(
    () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: state === 'nonsurv' ? 0.12 : 0.3, depthWrite: false }),
    [color, state],
  );
  const led = useMemo(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9 }), [color]);
  const label = useMemo(
    () => new THREE.MeshBasicMaterial({ map: groundLabelTexture(s.label), transparent: true, depthWrite: false }),
    [s.label],
  );
  const pmrPicto = useMemo(() => new THREE.MeshBasicMaterial({ map: wheelchairTexture(), transparent: true, depthWrite: false }), []);
  return (
    <group>
      {s.kind === 'pmr' && <Flat x0={s.x0} x1={s.x1} z0={z0} z1={z1} y={0.028} material={mats.pmrPaint} />}
      {/* Voile d'état (couleur du code d'état) */}
      <Flat x0={s.x0 + 0.08} x1={s.x1 - 0.08} z0={z0 + 0.05} z1={z1 - 0.05} y={0.034} material={overlay} receiveShadow={false} />
      {/* Numéro peint au sol */}
      <mesh position={[s.cx, 0.04, z1 - 0.75]} rotation-x={-Math.PI / 2} material={label}>
        <planeGeometry args={[1.6, 0.6]} />
      </mesh>
      {s.kind === 'pmr' && (
        <mesh position={[s.cx - 0.3, 0.04, (z0 + z1) / 2 - 0.3]} rotation-x={-Math.PI / 2} material={pmrPicto}>
          <planeGeometry args={[1.7, 1.7]} />
        </mesh>
      )}
      {/* Butée de roue */}
      <mesh material={mats.wheelStop} position={[s.cx, 0.07, z0 + 0.45]} castShadow receiveShadow>
        <boxGeometry args={[Math.min(1.7, s.width - 0.6), 0.14, 0.22]} />
      </mesh>
      {/* Place PMR uniquement : capteur infrarouge de présence, sur potelet */}
      {s.kind === 'pmr' && (
        <>
          <mesh material={mats.irBody} position={[s.cx, 0.42, z0 - 0.75]} castShadow>
            <boxGeometry args={[0.12, 0.84, 0.12]} />
          </mesh>
          <mesh material={mats.irBody} position={[s.cx, 0.8, z0 - 0.66]}>
            <boxGeometry args={[0.16, 0.12, 0.08]} />
          </mesh>
          <mesh material={led} position={[s.cx, 0.8, z0 - 0.615]}>
            <boxGeometry args={[0.06, 0.04, 0.01]} />
          </mesh>
        </>
      )}
    </group>
  );
}

// Clôture basse (séparation entre la cour piétonne et la circulation)
function fenceRun(a: [number, number], b: [number, number], posts: BoxSpec[], rails: BoxSpec[]) {
  const [x0, z0] = a;
  const [x1, z1] = b;
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const z = z0 + ((z1 - z0) * i) / n;
    posts.push([[x - 0.04, 0, z - 0.04], [x + 0.04, 1.05, z + 0.04]]);
  }
  const horiz = Math.abs(z1 - z0) < 1e-6;
  for (const y of [0.5, 1.0]) {
    rails.push(
      horiz
        ? [[Math.min(x0, x1), y - 0.025, z0 - 0.02], [Math.max(x0, x1), y + 0.025, z0 + 0.02]]
        : [[x0 - 0.02, y - 0.025, Math.min(z0, z1)], [x0 + 0.02, y + 0.025, Math.max(z0, z1)]],
    );
  }
}

function Arrow({ x, z, dir, mat }: { x: number; z: number; dir: 'N' | 'S' | 'E' | 'O'; mat: THREE.Material }) {
  const rot = { N: 0, S: Math.PI, O: Math.PI / 2, E: -Math.PI / 2 }[dir];
  return (
    <mesh position={[x, 0.037, z]} rotation={[-Math.PI / 2, 0, rot]} material={mat}>
      <planeGeometry args={[1.1, 2.4]} />
    </mesh>
  );
}

function GroundWord({ text, x, z, flip = false }: { text: string; x: number; z: number; flip?: boolean }) {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: groundLabelTexture(text), transparent: true, depthWrite: false }), [text]);
  return (
    <mesh position={[x, 0.038, z]} rotation={[-Math.PI / 2, 0, flip ? Math.PI : 0]} material={m}>
      <planeGeometry args={[2.6, 0.95]} />
    </mesh>
  );
}

export function ParkingLot() {
  const frame = useParking((s) => s.frame);
  const status = useParking((s) => s.status);
  const source = useParking((s) => s.source);
  const nP = frame ? frame.places.length : PARKING.defaultPlaces;
  const nM = frame ? frame.pmr.length : PARKING.defaultPmr;
  const lay = useMemo(() => parkingLayout(nP, nM), [nP, nM]);
  const linkOk = status === 'connected' || status === 'demo';
  const { lotX0, lotX1, accessX0, accessX1, entryX, exitX } = lay;
  const cx = PARKING.accessX;
  const iH = PARKING.islandHalf;
  const bz = PARKING.barrierZ;
  const zN = PARKING.rowBackZ - 0.6;
  const zA = PARKING.aisleZ1;
  const zS = SITE.sidewalkN.z0;
  const arrowMat = useMemo(() => new THREE.MeshBasicMaterial({ map: arrowTexture(), transparent: true, depthWrite: false }), []);
  const signMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.6,
        map: paintedTexture('panneau-parking-2', (ctx, w, h) => {
          ctx.fillStyle = '#20476f';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#f2f2ee';
          ctx.lineWidth = 8;
          ctx.strokeRect(10, 10, w - 20, h - 20);
          ctx.fillStyle = '#f2f2ee';
          ctx.font = 'bold 150px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('P', 110, 180);
          ctx.textAlign = 'left';
          ctx.font = 'bold 44px Arial';
          ctx.fillText('PARKING DU PERSONNEL', 190, 100);
          ctx.font = '34px Arial';
          ctx.fillText('Accès par badge ou code', 190, 150);
          ctx.fillText('Entrée à droite · sortie à gauche', 190, 198);
        }, 720, 270),
      }),
    [],
  );
  const noEntryMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.5,
        transparent: true,
        map: paintedTexture('sens-interdit', (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = '#c9302a';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f4f4f0';
          ctx.fillRect(w * 0.18, h * 0.42, w * 0.64, h * 0.16);
        }, 128, 128),
      }),
    [],
  );

  const occ = (s: SpaceDef) => (frame ? (s.kind === 'pmr' ? frame.pmr[s.index] : frame.places[s.index]) ?? 0 : 0);

  // Ligne centrale pointillée de l'accès (interrompue au droit de l'îlot)
  const centerDashes = useMemo(() => {
    const d: [number, number][] = [];
    for (let z = zA + 0.6; z < zS - 0.4; z += 2.6) {
      const z1 = Math.min(z + 1.4, zS - 0.4);
      if (z1 > PARKING.islandZ0 - 0.3 && z < PARKING.islandZ1 + 0.3) continue;
      d.push([z, z1]);
    }
    return d;
  }, [zA, zS]);
  const aisleDashes = useMemo(() => {
    const d: number[] = [];
    for (let x = lotX0 + 1; x < accessX0 - 1.5; x += 2.6) d.push(x);
    return d;
  }, [lotX0, accessX0]);

  // Zones d'attente (contours jaunes) devant chaque barrière
  const waitZones: BoxSpec[] = useMemo(() => {
    const out: BoxSpec[] = [];
    const rect = (x0: number, x1: number, z0: number, z1: number) => {
      const w = 0.1, y = 0.036;
      out.push([[x0, y - 0.004, z0], [x1, y, z0 + w]], [[x0, y - 0.004, z1 - w], [x1, y, z1]], [[x0, y - 0.004, z0], [x0 + w, y, z1]], [[x1 - w, y - 0.004, z0], [x1, y, z1]]);
    };
    rect(cx + iH + 0.25, accessX1 - 0.25, bz + 1.6, bz + 8.4);
    rect(accessX0 + 0.25, cx - iH - 0.25, bz - 8.4, bz - 1.6);
    return out;
  }, [cx, iH, bz, accessX0, accessX1]);

  // Clôtures : autour de l'aire et le long de l'accès, avec un passage piéton
  const fences = useMemo(() => {
    const posts: BoxSpec[] = [];
    const rails: BoxSpec[] = [];
    const zf = zA + 0.35;
    fenceRun([lotX0 - 0.35, zN - 1.4], [lotX0 - 0.35, zf], posts, rails);
    fenceRun([lotX0 - 0.35, zf], [-52.6, zf], posts, rails);
    fenceRun([-49.4, zf], [accessX0 - 0.35, zf], posts, rails);
    fenceRun([accessX0 - 0.35, zf], [accessX0 - 0.35, PARKING.islandZ0 - 1], posts, rails);
    fenceRun([accessX0 - 0.35, bz + 1.4], [accessX0 - 0.35, 32.6], posts, rails);
    fenceRun([accessX1 + 0.35, zN - 1.4], [accessX1 + 0.35, PARKING.islandZ0 - 1], posts, rails);
    fenceRun([accessX1 + 0.35, bz + 1.4], [accessX1 + 0.35, 32.6], posts, rails);
    return { posts, rails };
  }, [lotX0, zN, zA, accessX0, accessX1, bz]);

  return (
    <group>
      {/* Aire de stationnement et allée */}
      <Flat x0={lotX0} x1={lotX1} z0={zN} z1={zA} y={0.02} material={mats.asphalt} repeat={5} />
      {/* Chaussée d'accès à deux voies, jusqu'à la route (traversée du trottoir abaissée) */}
      <Flat x0={accessX0} x1={accessX1} z0={zA} z1={zS} y={0.02} material={mats.asphalt} repeat={5} />
      <Block min={[accessX0, 0, zS]} max={[accessX1, 0.03, SITE.street.z0]} material={mats.asphalt} cast={false} />

      {/* Bordures */}
      <Block min={[lotX0 - 0.15, 0, zN - 0.15]} max={[lotX1 + 0.15, 0.16, zN]} material={mats.curb} cast={false} />
      <Block min={[lotX0 - 0.15, 0, zN]} max={[lotX0, 0.16, zA + 0.15]} material={mats.curb} cast={false} />
      <Block min={[lotX0, 0, zA]} max={[accessX0, 0.16, zA + 0.15]} material={mats.curb} cast={false} />
      <Block min={[accessX0 - 0.15, 0, zA]} max={[accessX0, 0.16, zS]} material={mats.curb} cast={false} />
      <Block min={[accessX1, 0, zN]} max={[accessX1 + 0.15, 0.16, zS]} material={mats.curb} cast={false} />
      {/* Bande technique en fond de places et haie */}
      <Block min={[lotX0, 0, zN - 1.4]} max={[lotX1 + 0.15, 0.13, zN - 0.15]} material={mats.concrete} cast={false} />
      <Hedge x0={lotX0} x1={lotX1 + 0.15} z0={zN - 2.6} z1={zN - 1.5} h={1.4} />

      {/* Îlot central (bornes, appuis de lisses) et socles des coffrets de barrière */}
      <Block min={[cx - iH, 0, PARKING.islandZ0]} max={[cx + iH, 0.16, PARKING.islandZ1]} material={mats.concrete} />
      <Block min={[accessX1 + 0.15, 0, bz - 1.0]} max={[accessX1 + 0.95, 0.15, bz + 1.0]} material={mats.concrete} cast={false} />
      <Block min={[accessX0 - 0.95, 0, bz - 1.0]} max={[accessX0 - 0.15, 0.15, bz + 1.0]} material={mats.concrete} cast={false} />

      {/* Marquages : séparations de places */}
      {lay.spaces.map((s) => (
        <Flat key={'l' + s.key} x0={s.x0 - 0.06} x1={s.x0 + 0.06} z0={PARKING.rowBackZ} z1={PARKING.rowFrontZ} y={0.07} material={mats.paint} />
      ))}
      {lay.spaces.length > 0 && (
        <Flat x0={lay.spaces[lay.spaces.length - 1].x1 - 0.06} x1={lay.spaces[lay.spaces.length - 1].x1 + 0.06} z0={PARKING.rowBackZ} z1={PARKING.rowFrontZ} y={0.07} material={mats.paint} />
      )}
      {/* Ligne centrale pointillée de l'accès, et séparation des files de l'allée */}
      {centerDashes.map(([a, b]) => (
        <Flat key={'c' + a} x0={cx - 0.07} x1={cx + 0.07} z0={a} z1={b} y={0.07} material={mats.paint} receiveShadow={false} />
      ))}
      {aisleDashes.map((x) => (
        <Flat key={'a' + x} x0={x} x1={x + 1.4} z0={8.33} z1={8.47} y={0.07} material={mats.paint} receiveShadow={false} />
      ))}
      {/* Lignes d'arrêt devant chaque barrière */}
      <Flat x0={cx + iH} x1={accessX1 - 0.1} z0={bz + 1.05} z1={bz + 1.35} y={0.07} material={mats.paint} />
      <Flat x0={accessX0 + 0.1} x1={cx - iH} z0={bz - 1.35} z1={bz - 1.05} y={0.07} material={mats.paint} />
      {/* Cédez-le-passage en sortie, avant la route */}
      {[0, 1, 2].map((i) => (
        <Flat key={'cp' + i} x0={accessX0 + 0.2 + i * 1.25} x1={accessX0 + 0.85 + i * 1.25} z0={zS - 0.7} z1={zS - 0.45} y={0.07} material={mats.paint} />
      ))}
      <InstancedBoxes boxes={waitZones} material={mats.yellow} cast={false} />
      {/* Flèches et inscriptions au sol */}
      <Arrow x={entryX} z={30.6} dir="N" mat={arrowMat} />
      <Arrow x={entryX} z={16.2} dir="N" mat={arrowMat} />
      <Arrow x={exitX} z={16.2} dir="S" mat={arrowMat} />
      <Arrow x={exitX} z={30.6} dir="S" mat={arrowMat} />
      <Arrow x={-50} z={PARKING.aisleNorthZ + 0.2} dir="O" mat={arrowMat} />
      <Arrow x={-56} z={PARKING.aisleSouthZ} dir="E" mat={arrowMat} />
      <GroundWord text="ENTRÉE" x={entryX} z={33.1} />
      <GroundWord text="SORTIE" x={exitX} z={13.6} flip />

      {/* Places, avec leur état */}
      {lay.spaces.map((s) => (
        <SpaceSurface key={s.key} s={s} state={spaceState(s, occ(s), source, linkOk)} />
      ))}
      {/* Mode réel : seule la présence sur la place PMR est mesurée (véhicule représenté
          à son emplacement, sans position réelle). En démonstration, les véhicules sont
          animés par la simulation de circulation. */}
      {source === 'reel' &&
        lay.spaces.map((s, i) =>
          s.kind === 'pmr' && occ(s) ? (
            <Car key={'car' + s.key} color={CAR_COLORS[(i * 3 + 1) % CAR_COLORS.length]} position={[s.cx - 0.4, 0.06, 2.75]} rotationY={Math.PI} />
          ) : null,
        )}

      {/* Contrôle d'accès : une barrière par voie, orientée selon le sens de circulation */}
      <Barrier kind="entree" pivot={[accessX1 + 0.45, bz]} length={accessX1 + 0.27 - (cx + iH) + 0.05} toward={-1} />
      <Barrier kind="sortie" pivot={[accessX0 - 0.45, bz]} length={cx - iH - (accessX0 - 0.27) + 0.05} toward={1} />
      <IrBeamSensor x0={cx + iH - 0.1} x1={accessX1 + 0.3} z={IR_ENTREE_Z} />
      <AccessTerminal kind="entree" position={[cx + 0.25, 0.16, bz + 3.4]} rotation={0} />
      <AccessTerminal kind="sortie" position={[cx - 0.25, 0.16, bz - 3.4]} rotation={Math.PI} />

      {/* Clôtures */}
      <InstancedBoxes boxes={fences.posts} material={mats.fence} />
      <InstancedBoxes boxes={fences.rails} material={mats.fence} cast={false} />

      {/* Signalisation verticale : panneau d'entrée et sens interdit sur la voie de sortie */}
      <group position={[accessX1 + 2.6, 0, 31.6]}>
        {[-0.95, 0.95].map((x) => (
          <mesh key={x} material={mats.signPost} position={[x, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 2.2, 8]} />
          </mesh>
        ))}
        <mesh material={signMat} position={[0, 1.75, 0.05]} castShadow>
          <boxGeometry args={[2.4, 0.9, 0.04]} />
        </mesh>
      </group>
      <group position={[accessX0 - 0.7, 0, 33.4]}>
        <mesh material={mats.signPost} position={[0, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 2.1, 8]} />
        </mesh>
        <mesh material={noEntryMat} position={[0, 2.0, 0.04]}>
          <circleGeometry args={[0.32, 32]} />
        </mesh>
      </group>

      {/* Éclairage du parking */}
      <StreetLamp position={[lotX0 - 1.2, 0.05, 6]} rotation={0} />
      <StreetLamp position={[accessX1 + 1.4, 0.05, 18]} rotation={Math.PI} />
    </group>
  );
}
