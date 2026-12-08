import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { CAR_DIMS } from '../../config/vehicles';
import { useParking } from '../../data/parking/store';
import { traffic } from '../../data/traffic/sim';
import { useTraffic } from '../../data/traffic/store';
import { Car, brakeLightMat, reverseLightMat } from './Car';

// Véhicules animés par la simulation de circulation (mode démonstration).
// Les positions sont lues à chaque image directement dans le simulateur, sans
// re-rendu React ; seule l'arrivée ou le départ d'un véhicule modifie la liste.

function SimCarView({ id }: { id: number }) {
  const ref = useRef<THREE.Group>(null);
  const brake = useRef<THREE.Group>(null);
  const rev = useRef<THREE.Group>(null);
  useFrame(() => {
    const c = traffic.cars.get(id);
    if (!c || !ref.current) return;
    ref.current.position.set(c.x, 0.02, c.z);
    ref.current.rotation.y = Math.atan2(c.hx, c.hz);
    if (brake.current) brake.current.visible = c.braking && c.state !== 'stationne';
    if (rev.current) rev.current.visible = c.reversing;
  });
  const c = traffic.cars.get(id);
  if (!c) return null;
  const d = CAR_DIMS[c.kind];
  const zr = -d.len / 2 + 0.13;
  return (
    <group ref={ref} position={[c.x, 0.02, c.z]} rotation-y={Math.atan2(c.hx, c.hz)}>
      <Car color={c.color} kind={c.kind} />
      <group ref={brake} visible={false}>
        {[-1, 1].map((k) => (
          <mesh key={k} material={brakeLightMat} position={[k * (d.wid / 2 - 0.28), d.bodyY + 0.16, zr]}>
            <boxGeometry args={[0.3, 0.1, 0.03]} />
          </mesh>
        ))}
      </group>
      <group ref={rev} visible={false}>
        {[-1, 1].map((k) => (
          <mesh key={k} material={reverseLightMat} position={[k * (d.wid / 2 - 0.55), d.bodyY + 0.16, zr]}>
            <boxGeometry args={[0.12, 0.08, 0.03]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Traffic() {
  const ids = useTraffic((s) => s.carIds);
  const source = useParking((s) => s.source);
  // La simulation avance avec l'affichage, quelle que soit la vue sélectionnée.
  // Découpage en pas de 50 ms : elle reste en temps réel même si l'affichage ralentit.
  useFrame((_, dt) => {
    let rest = Math.min(dt, 0.25);
    while (rest > 1e-4) {
      const h = Math.min(rest, 0.05);
      traffic.step(h);
      rest -= h;
    }
  });
  if (source !== 'demo') return null;
  return (
    <group>
      {ids.map((id) => (
        <SimCarView key={id} id={id} />
      ))}
    </group>
  );
}
