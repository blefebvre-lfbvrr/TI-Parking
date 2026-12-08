import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { CAR_DIMS, type CarKind } from '../../config/vehicles';

export { CAR_COLORS } from '../../config/vehicles';

// Véhicule léger procédural. L'avant est orienté vers +z.

const bodyMats = new Map<string, THREE.MeshStandardMaterial>();
function bodyMat(color: string) {
  if (!bodyMats.has(color))
    bodyMats.set(color, new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.32, envMapIntensity: 1.1 }));
  return bodyMats.get(color)!;
}
const glass = new THREE.MeshStandardMaterial({ color: '#1b232b', metalness: 0.4, roughness: 0.08 });
const tyre = new THREE.MeshStandardMaterial({ color: '#1d1f21', roughness: 0.9 });
const rim = new THREE.MeshStandardMaterial({ color: '#a9afb3', metalness: 0.8, roughness: 0.3 });
const trim = new THREE.MeshStandardMaterial({ color: '#222528', roughness: 0.6 });
const headLight = new THREE.MeshStandardMaterial({ color: '#f3f1e8', emissive: '#fff8e0', emissiveIntensity: 0.25 });
const tailLight = new THREE.MeshStandardMaterial({ color: '#7d1d1a', emissive: '#a3201b', emissiveIntensity: 0.35 });
export const brakeLightMat = new THREE.MeshStandardMaterial({ color: '#ff3b2e', emissive: '#ff2a1a', emissiveIntensity: 2.2 });
export const reverseLightMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.6 });
const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 20);
const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.235, 14);

export function Car({ color, kind = 'berline', position, rotationY = 0 }: { color: string; kind?: CarKind; position?: [number, number, number]; rotationY?: number }) {
  const d = CAR_DIMS[kind];
  const body = bodyMat(color);
  const half = d.len / 2;
  const wz = half - 0.85;
  const wx = d.wid / 2 - 0.1;
  const roofY = d.bodyY + d.bodyH / 2 + d.cabH;
  return (
    <group position={position} rotation-y={rotationY}>
      {/* Caisse */}
      <RoundedBox args={[d.wid, d.bodyH, d.len]} radius={0.16} smoothness={3} position={[0, d.bodyY, 0]} material={body} castShadow receiveShadow />
      {/* Habitacle vitré */}
      <RoundedBox args={[d.cabW, d.cabH, d.cabL]} radius={0.17} smoothness={3} position={[0, d.bodyY + d.bodyH / 2 + d.cabH / 2 - 0.03, d.cabZ]} material={glass} castShadow />
      {/* Pavillon */}
      <RoundedBox args={[d.cabW - 0.08, 0.07, d.cabL - 0.5]} radius={0.03} smoothness={2} position={[0, roofY - 0.02, d.cabZ - 0.1]} material={body} />
      {/* Boucliers */}
      <mesh material={trim} position={[0, 0.33, half - 0.18]}>
        <boxGeometry args={[d.wid - 0.1, 0.18, 0.1]} />
      </mesh>
      <mesh material={trim} position={[0, 0.33, -half + 0.18]}>
        <boxGeometry args={[d.wid - 0.1, 0.18, 0.1]} />
      </mesh>
      {/* Optiques */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <mesh material={headLight} position={[k * (d.wid / 2 - 0.28), d.bodyY + 0.12, half - 0.16]}>
            <boxGeometry args={[0.38, 0.12, 0.04]} />
          </mesh>
          <mesh material={tailLight} position={[k * (d.wid / 2 - 0.28), d.bodyY + 0.16, -half + 0.16]}>
            <boxGeometry args={[0.34, 0.12, 0.04]} />
          </mesh>
        </group>
      ))}
      {/* Roues */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * wx, 0.33, sz * wz]} rotation-z={Math.PI / 2}>
            <mesh geometry={wheelGeo} material={tyre} castShadow />
            <mesh geometry={rimGeo} material={rim} />
          </group>
        )),
      )}
    </group>
  );
}
