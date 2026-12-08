import { Billboard } from '@react-three/drei';
import { LABEL_PRIO, SceneLabel } from '../labels/SceneLabel';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { PARKING_SENSORS, type ParkingSensorDef } from '../../config/sensors';
import { useParking } from '../../data/parking/store';
import { useTraffic } from '../../data/traffic/store';
import { useUI } from '../../state/ui';

// Repères cliquables des deux capteurs infrarouges du parking.

const ringGeo = new THREE.RingGeometry(0.34, 0.42, 40);
const dotGeo = new THREE.CircleGeometry(0.13, 24);

function Marker({ def }: { def: ParkingSensorDef }) {
  const selected = useUI((s) => s.selectedSensor === def.id);
  const selectSensor = useUI((s) => s.selectSensor);
  const status = useParking((s) => s.status);
  const cut = useTraffic((s) => s.irEntreeCoupe);
  const [hover, setHover] = useState(false);
  const ok = status === 'connected' || status === 'demo';
  const color = !ok ? '#8a9096' : def.id === 'ir_entree' && cut && status === 'demo' ? '#e0503f' : '#3aa7b8';
  const matRing = useMemo(() => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }), [color]);
  const matDot = useMemo(() => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 }), [color]);
  const holder = useRef<THREE.Group>(null);
  const pos: [number, number, number] = [def.position[0], def.position[1] + 0.9, def.position[2]];
  const wp = useMemo(() => new THREE.Vector3(...pos), [pos[0], pos[1], pos[2]]);
  useFrame((s) => {
    if (!holder.current) return;
    const dist = s.camera.position.distanceTo(wp);
    holder.current.scale.setScalar(THREE.MathUtils.clamp(dist / 30, 0.12, 2.2) * (selected || hover ? 1.2 : 1));
  });
  return (
    <group>
    <Billboard position={pos}>
      <group
        ref={holder}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          selectSensor(def.id);
        }}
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
        <mesh geometry={ringGeo} material={matRing} renderOrder={20} />
        <mesh geometry={dotGeo} material={matDot} renderOrder={21} />
      </group>
    </Billboard>
      {(hover || selected) && (
        <SceneLabel position={[pos[0], pos[1] + 0.9, pos[2]]} priority={LABEL_PRIO.marqueur} scaleRef={25}>
          <div className="marker-tag">
            <strong>{def.name}</strong>
            <span>Infrarouge</span>
          </div>
        </SceneLabel>
      )}
    </group>
  );
}

export function ParkingSensorMarkers() {
  const zone = useUI((s) => s.zone);
  if (zone !== 'parking') return null;
  return (
    <group>
      {PARKING_SENSORS.map((d) => (
        <Marker key={d.id} def={d} />
      ))}
    </group>
  );
}
