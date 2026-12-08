import { Billboard } from '@react-three/drei';
import { LABEL_PRIO, SceneLabel } from '../labels/SceneLabel';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SENSORS, type SensorDef } from '../../config/sensors';
import { GYM, WEATHER_STATION } from '../../config/site';
import { sensorState, useEnv, type SensorState } from '../../data/env/store';
import { useUI } from '../../state/ui';
import { clippedMaterial } from '../materials';

// Représentation 3D des capteurs du gymnase et repères interactifs associés.

export const STATE_COLORS: Record<SensorState, string> = {
  normal: '#3aa7b8',
  alerte: '#e0503f',
  indisponible: '#8a9096',
};

// Orientation du boîtier : direction vers laquelle il « regarde » (normale du mur)
function facing(def: SensorDef): THREE.Vector3 {
  const [x, , z] = def.position;
  if (def.zone === 'exterieur') return new THREE.Vector3(0, 0, 1);
  if (Math.abs(z - (GYM.z0 + GYM.wall)) < 0.3) return new THREE.Vector3(0, 0, 1);
  if (Math.abs(z - (GYM.z1 - GYM.wall)) < 0.3) return new THREE.Vector3(0, 0, -1);
  if (Math.abs(x - (GYM.x0 + GYM.wall)) < 0.3) return new THREE.Vector3(1, 0, 0);
  return new THREE.Vector3(-1, 0, 0);
}

const mats = {
  white: new THREE.MeshStandardMaterial({ color: '#eceeee', roughness: 0.5 }),
  grey: new THREE.MeshStandardMaterial({ color: '#7d858b', roughness: 0.5, metalness: 0.3 }),
  galva: new THREE.MeshStandardMaterial({ color: '#a8aeb2', roughness: 0.35, metalness: 0.8 }),
  concrete: new THREE.MeshStandardMaterial({ color: '#bdb9b0', roughness: 0.9 }),
  dome: new THREE.MeshStandardMaterial({ color: '#f6f1d0', transparent: true, opacity: 0.75, roughness: 0.1 }),
  // Boîtiers intérieurs : découpés avec le bâtiment (pas d'objet flottant)
  inBox: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#e4e6e7', roughness: 0.5 })),
  inMesh: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#9aa1a6', metalness: 0.8, roughness: 0.35 })),
  inDark: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#2b3034', roughness: 0.5 })),
  led: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#c0392b', emissive: '#ff3b2b', emissiveIntensity: 0.2 })),
};

// Station météo extérieure : mât, abri ventilé (DHT11), BMP180, photorésistance
export function WeatherStation() {
  const [x, , z] = WEATHER_STATION;
  return (
    <group position={[x, 0, z]}>
      <mesh material={mats.concrete} position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.16, 0.7]} />
      </mesh>
      <mesh material={mats.galva} position={[0, 1.7, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.045, 3.2, 12]} />
      </mesh>
      {/* Abri à coupelles (DHT11) */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} material={mats.white} position={[0, 1.65 + i * 0.065, 0.2]} castShadow>
          <cylinderGeometry args={[0.15, 0.17, 0.028, 20]} />
        </mesh>
      ))}
      <mesh material={mats.galva} position={[0, 1.85, 0.1]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
      </mesh>
      {/* Boîtier BMP180 */}
      <mesh material={mats.grey} position={[0.16, 1.3, 0.03]} castShadow>
        <boxGeometry args={[0.14, 0.18, 0.08]} />
      </mesh>
      {/* Coffret électronique (Mega) */}
      <mesh material={mats.white} position={[0, 0.95, -0.12]} castShadow>
        <boxGeometry args={[0.38, 0.46, 0.16]} />
      </mesh>
      {/* Photorésistance sous dôme, au sommet */}
      <mesh material={mats.galva} position={[0, 3.3, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.05, 12]} />
      </mesh>
      <mesh material={mats.dome} position={[0, 3.33, 0]}>
        <sphereGeometry args={[0.055, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

// Boîtier intérieur fixé au mur
function IndoorDevice({ def }: { def: SensorDef }) {
  const n = facing(def);
  const rotY = Math.atan2(n.x, n.z);
  return (
    <group position={def.position} rotation-y={rotY}>
      <mesh material={mats.inBox} position={[0, 0, -0.03]} castShadow>
        <boxGeometry args={[0.18, 0.18, 0.06]} />
      </mesh>
      {def.id === 'micro' && (
        <mesh material={mats.inDark} position={[0, 0, 0.03]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.03, 0.03, 0.07, 14]} />
        </mesh>
      )}
      {def.id === 'mq135' && (
        <mesh material={mats.inMesh} position={[0, 0, 0.025]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
        </mesh>
      )}
      {def.id === 'alerte' && (
        <>
          <mesh material={mats.led} position={[-0.04, 0.03, 0.01]}>
            <sphereGeometry args={[0.03, 12, 8]} />
          </mesh>
          <mesh material={mats.inDark} position={[0.04, -0.02, 0.01]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />
          </mesh>
        </>
      )}
    </group>
  );
}

const ringGeo = new THREE.RingGeometry(0.34, 0.42, 40);
const dotGeo = new THREE.CircleGeometry(0.13, 24);

// Repère cliquable (toujours visible, y compris à travers les murs)
function SensorMarker({ def }: { def: SensorDef }) {
  const values = useEnv((s) => s.values);
  const selected = useUI((s) => s.selectedSensor === def.id);
  const selectSensor = useUI((s) => s.selectSensor);
  const [hover, setHover] = useState(false);
  const st = sensorState(def.id, values);
  const color = STATE_COLORS[st];
  const ring = useRef<THREE.Mesh>(null);
  const holder = useRef<THREE.Group>(null);
  const matRing = useMemo(() => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }), [color]);
  const matDot = useMemo(() => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 }), [color]);
  const n = facing(def);
  const pos: [number, number, number] =
    def.zone === 'exterieur'
      ? [def.position[0] + (def.id === 'bmp180' ? 0.45 : def.id === 'ldr' ? 0 : -0.45), def.position[1] + (def.id === 'ldr' ? 0.45 : 0), def.position[2] + 0.3]
      : [def.position[0] + n.x * 0.45, def.position[1] + 0.35, def.position[2] + n.z * 0.45];
  const wp = useMemo(() => new THREE.Vector3(...pos), [pos[0], pos[1], pos[2]]);
  useFrame((s) => {
    if (!ring.current || !holder.current) return;
    const k = st === 'alerte' ? 1 + 0.25 * Math.sin(s.clock.elapsedTime * 8) : selected || hover ? 1.2 : 1;
    ring.current.scale.setScalar(k);
    // Taille apparente constante, quelle que soit la distance de la caméra
    const dist = s.camera.position.distanceTo(wp);
    holder.current.scale.setScalar(THREE.MathUtils.clamp(dist / 30, 0.12, 2.2));
  });
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectSensor(def.id);
  };
  return (
    <group>
    <Billboard position={pos}>
      <group
        ref={holder}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = '';
        }}
      >
        <mesh ref={ring} geometry={ringGeo} material={matRing} renderOrder={20} />
        <mesh geometry={dotGeo} material={matDot} renderOrder={21} />
      </group>
    </Billboard>
      {(hover || selected) && (
        <SceneLabel position={[pos[0], pos[1] + 0.9, pos[2]]} priority={LABEL_PRIO.marqueur} scaleRef={25}>
          <div className="marker-tag">
            <strong>{def.name}</strong>
            <span>{def.zone === 'interieur' ? 'Intérieur' : 'Extérieur'}</span>
          </div>
        </SceneLabel>
      )}
    </group>
  );
}

export function IndoorSensors() {
  return (
    <group>
      {SENSORS.filter((s) => s.zone === 'interieur').map((s) => (
        <IndoorDevice key={s.id} def={s} />
      ))}
    </group>
  );
}

export function SensorMarkers() {
  const zone = useUI((s) => s.zone);
  if (zone !== 'gym') return null;
  return (
    <group>
      {SENSORS.map((s) => (
        <SensorMarker key={s.id} def={s} />
      ))}
    </group>
  );
}
