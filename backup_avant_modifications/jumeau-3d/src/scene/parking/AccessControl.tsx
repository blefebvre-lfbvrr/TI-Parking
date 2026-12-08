import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useParking } from '../../data/parking/store';
import { useBarrierOpen, useTraffic, type TerminalState } from '../../data/traffic/store';
import { tex } from '../materials';

// Équipements de contrôle d'accès : barrières motorisées (servomoteur), capteur
// infrarouge d'entrée (cellule à faisceau), bornes RFID + clavier avec écran LCD.

const housingMat = new THREE.MeshStandardMaterial({ color: '#d9dcdd', roughness: 0.45, metalness: 0.3 });
const darkMat = new THREE.MeshStandardMaterial({ color: '#2f3438', roughness: 0.6, metalness: 0.4 });
const postMat = new THREE.MeshStandardMaterial({ color: '#5a6066', roughness: 0.5, metalness: 0.6 });
const irBodyMat = new THREE.MeshStandardMaterial({ color: '#2b3034', roughness: 0.5 });
const reflectorMat = new THREE.MeshStandardMaterial({ color: '#c23a2e', roughness: 0.3, metalness: 0.2 });

interface BarrierProps {
  kind: 'entree' | 'sortie';
  pivot: [number, number]; // position (x, z) du coffret
  length: number; // longueur de la lisse
  toward: 1 | -1; // la lisse s'étend vers +x (1) ou vers -x (-1)
}

// Barrière levante. Chaque barrière possède sa propre animation (≈ 1,1 s).
export function Barrier({ kind, pivot, length, toward }: BarrierProps) {
  const open = useBarrierOpen(kind);
  const arm = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.MeshStandardMaterial>(null);
  const armMat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex.stripes(), roughness: 0.5 }), []);
  const [hx, z] = pivot;
  useFrame((st, dt) => {
    if (!arm.current) return;
    const target = open ? -Math.PI * 0.47 : 0;
    arm.current.rotation.z = THREE.MathUtils.damp(arm.current.rotation.z, target, 4.2, dt);
    if (beacon.current) beacon.current.emissiveIntensity = open ? 0.6 + 0.6 * Math.sin(st.clock.elapsedTime * 10) : 0.08;
  });
  return (
    <group position={[hx, 0.15, z]} rotation-y={toward > 0 ? Math.PI : 0}>
      {/* Coffret du servomoteur */}
      <mesh material={housingMat} position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.36, 1.1, 0.32]} />
      </mesh>
      <mesh material={darkMat} position={[0, 0.04, 0]}>
        <boxGeometry args={[0.5, 0.08, 0.46]} />
      </mesh>
      {/* Feu de signalisation de mouvement (LED) */}
      <mesh position={[0, 1.16, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.1, 14]} />
        <meshStandardMaterial ref={beacon} color="#d48a1e" emissive="#ffae2b" emissiveIntensity={0.08} />
      </mesh>
      {/* Lisse pivotante */}
      <group ref={arm} position={[-0.18, 0.95, 0]}>
        <mesh material={armMat} position={[-length / 2, 0, 0]} castShadow>
          <boxGeometry args={[length, 0.09, 0.06]} />
        </mesh>
      </group>
      {/* Support de lisse en position fermée */}
      <mesh material={postMat} position={[-length + 0.05, 0.45, 0]} castShadow>
        <boxGeometry args={[0.08, 0.9, 0.08]} />
      </mesh>
      <mesh material={postMat} position={[-length + 0.05, 0.9, 0]}>
        <boxGeometry args={[0.18, 0.04, 0.12]} />
      </mesh>
    </group>
  );
}

// Capteur infrarouge d'entrée : cellule émettrice-réceptrice et réflecteur placés de
// part et d'autre de la voie d'entrée. Le faisceau rougit quand il est interrompu.
export function IrBeamSensor({ x0, x1, z, height = 0.6 }: { x0: number; x1: number; z: number; height?: number }) {
  const cut = useTraffic((s) => s.irEntreeCoupe);
  const source = useParking((s) => s.source);
  const beamMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ff3b2b', transparent: true, opacity: 0.25, depthWrite: false }),
    [],
  );
  useEffect(() => {
    beamMat.opacity = source === 'demo' && cut ? 0.85 : 0.22;
  }, [cut, source, beamMat]);
  const len = x1 - x0;
  return (
    <group>
      {/* Cellule IR (émetteur + récepteur) côté îlot */}
      <mesh material={postMat} position={[x0, 0.15 + height / 2 + 0.1, z]} castShadow>
        <boxGeometry args={[0.08, height + 0.2, 0.08]} />
      </mesh>
      <mesh material={irBodyMat} position={[x0 + 0.06, 0.15 + height, z]} castShadow>
        <boxGeometry args={[0.1, 0.16, 0.12]} />
      </mesh>
      {/* Réflecteur côté accotement */}
      <mesh material={postMat} position={[x1, 0.15 + height / 2 + 0.1, z]} castShadow>
        <boxGeometry args={[0.08, height + 0.2, 0.08]} />
      </mesh>
      <mesh material={reflectorMat} position={[x1 - 0.05, 0.15 + height, z]}>
        <boxGeometry args={[0.03, 0.12, 0.12]} />
      </mesh>
      {/* Faisceau */}
      <mesh material={beamMat} position={[(x0 + x1) / 2, 0.15 + height, z]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.012, 0.012, len - 0.1, 6]} />
      </mesh>
    </group>
  );
}

// Borne d'accès : écran LCD (places libres), lecteur RFID, clavier à code.
// rotation : 0 = face tournée vers +x.
export function AccessTerminal({ position, rotation = 0, kind }: { position: [number, number, number]; rotation?: number; kind: 'entree' | 'sortie' }) {
  const frame = useParking((s) => s.frame);
  const status = useParking((s) => s.status);
  const source = useParking((s) => s.source);
  const borne = useTraffic((s) => (kind === 'entree' ? s.borneEntree : s.borneSortie));
  const libres = frame ? frame.places.filter((v) => !v).length : null;
  const libresPmr = frame ? frame.pmr.filter((v) => !v).length : null;
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);
  useEffect(() => {
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#3a4046';
    ctx.fillRect(0, 0, 256, 384);
    // Écran LCD 16×2
    ctx.fillStyle = '#9fc23a';
    ctx.fillRect(20, 20, 216, 74);
    ctx.fillStyle = '#1d2a0c';
    ctx.font = 'bold 26px monospace';
    const ok = libres !== null && (status === 'connected' || status === 'demo');
    const msg: Record<TerminalState, [string, string]> = {
      veille: kind === 'entree' ? [ok && source === 'demo' ? `LIBRES : ${libres}` : 'BADGE / CODE', ok ? `PMR    : ${libresPmr}` : 'PMR    : --'] : ['SORTIE', 'BONNE ROUTE'],
      lecture: ['LECTURE...', 'PATIENTEZ'],
      accepte: kind === 'entree' ? ['ACCES', 'AUTORISE'] : ['SORTIE', 'OUVERTURE'],
      refuse: ['ACCES', 'REFUSE'],
    };
    const [l1, l2] = msg[source === 'demo' ? borne : 'veille'];
    ctx.fillText(l1, 30, 50);
    ctx.fillText(l2, 30, 82);
    // Lecteur RFID
    ctx.fillStyle = '#596169';
    ctx.fillRect(48, 112, 160, 92);
    ctx.strokeStyle = '#c9d0d6';
    ctx.lineWidth = 4;
    for (const r of [14, 26, 38]) {
      ctx.beginPath();
      ctx.arc(128, 158, r, -0.8, 0.8);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9d0d6';
    ctx.font = '16px Arial';
    ctx.fillText('BADGE', 104, 196);
    // Clavier matriciel 4×4
    const keys = '123A456B789C*0#D';
    ctx.font = 'bold 22px Arial';
    for (let i = 0; i < 16; i++) {
      const x = 40 + (i % 4) * 46;
      const y = 222 + Math.floor(i / 4) * 38;
      ctx.fillStyle = '#d9dde0';
      ctx.fillRect(x, y, 38, 30);
      ctx.fillStyle = '#2a2f33';
      ctx.fillText(keys[i], x + 12, y + 23);
    }
    texture.needsUpdate = true;
  }, [canvas, texture, libres, libresPmr, status, borne, source, kind]);

  const led = source === 'demo' ? (borne === 'accepte' ? '#3fd07a' : borne === 'refuse' ? '#ff4b3b' : '#e0a43a') : '#e0a43a';

  return (
    <group position={position} rotation-y={rotation}>
      <mesh material={postMat} position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.12, 1.0, 0.12]} />
      </mesh>
      <mesh material={darkMat} position={[0, 1.18, 0]} castShadow>
        <boxGeometry args={[0.16, 0.62, 0.42]} />
      </mesh>
      {/* Face avant */}
      <mesh position={[0.081, 1.18, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[0.38, 0.57]} />
        <meshStandardMaterial map={texture} roughness={0.5} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.18} />
      </mesh>
      {/* Voyant (LED) */}
      <mesh position={[0.085, 1.54, 0.15]}>
        <sphereGeometry args={[0.025, 10, 8]} />
        <meshStandardMaterial color={led} emissive={led} emissiveIntensity={0.9} />
      </mesh>
      {/* Visière */}
      <mesh material={darkMat} position={[0.05, 1.52, 0]}>
        <boxGeometry args={[0.26, 0.03, 0.46]} />
      </mesh>
    </group>
  );
}
