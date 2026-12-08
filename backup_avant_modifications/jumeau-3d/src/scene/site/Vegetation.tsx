import { useMemo } from 'react';
import * as THREE from 'three';
import { rng } from './primitives';

// Arbres et haies. Volumes sobres, teintes désaturées (rendu maquette d'architecte).

const trunkMat = new THREE.MeshStandardMaterial({ color: '#5b4e42', roughness: 0.95 });
const crownMats = ['#6f8660', '#62794f', '#7a8c63', '#5d7352'].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }),
);
const hedgeMat = new THREE.MeshStandardMaterial({ color: '#5f7550', roughness: 0.95 });
const crownGeo = new THREE.IcosahedronGeometry(1, 2);
const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1, 8);

export function Tree({ position, seed = 1, scale = 1 }: { position: [number, number, number]; seed?: number; scale?: number }) {
  const parts = useMemo(() => {
    const r = rng(seed * 97 + 13);
    const h = (3.2 + r() * 1.6) * scale;
    const blobs = Array.from({ length: 4 }, (_, i) => ({
      p: [(r() - 0.5) * 1.6 * scale, h + 0.6 + r() * 1.4 * scale + (i === 0 ? 0.8 : 0), (r() - 0.5) * 1.6 * scale] as [number, number, number],
      s: (1.5 + r() * 0.9) * scale,
      m: crownMats[Math.floor(r() * crownMats.length)],
    }));
    return { h, blobs };
  }, [seed, scale]);
  return (
    <group position={position}>
      <mesh geometry={trunkGeo} material={trunkMat} position={[0, parts.h / 2, 0]} scale={[scale, parts.h, scale]} castShadow />
      {parts.blobs.map((b, i) => (
        <mesh key={i} geometry={crownGeo} material={b.m} position={b.p} scale={[b.s, b.s * 0.85, b.s]} castShadow receiveShadow />
      ))}
    </group>
  );
}

export function Hedge({ x0, x1, z0, z1, h = 1.3 }: { x0: number; x1: number; z0: number; z1: number; h?: number }) {
  return (
    <mesh position={[(x0 + x1) / 2, h / 2, (z0 + z1) / 2]} material={hedgeMat} castShadow receiveShadow>
      <boxGeometry args={[x1 - x0, h, z1 - z0]} />
    </mesh>
  );
}
