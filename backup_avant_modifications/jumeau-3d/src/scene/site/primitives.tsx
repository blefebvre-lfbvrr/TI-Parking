import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// Briques de base réutilisées par toute la scène.

interface FlatProps {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y?: number;
  material: THREE.Material;
  repeat?: number; // mètres par répétition de texture
  receiveShadow?: boolean;
}

// Surface horizontale rectangulaire (sol, marquage, enrobé…)
export function Flat({ x0, x1, z0, z1, y = 0, material, repeat, receiveShadow = true }: FlatProps) {
  const w = x1 - x0;
  const d = z1 - z0;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d);
    if (repeat) {
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / repeat), uv.getY(i) * (d / repeat));
    }
    return g;
  }, [w, d, repeat]);
  return (
    <mesh
      geometry={geo}
      material={material}
      position={[(x0 + x1) / 2, y, (z0 + z1) / 2]}
      rotation-x={-Math.PI / 2}
      receiveShadow={receiveShadow}
    />
  );
}

interface BoxProps {
  min: [number, number, number];
  max: [number, number, number];
  material: THREE.Material;
  cast?: boolean;
  receive?: boolean;
}

// Boîte dont les coordonnées de texture sont exprimées en mètres réels, divisées par
// la taille de motif du matériau (material.userData.tile) : pas d'étirement sur les grands murs.
export function worldBox(w: number, h: number, d: number, tile = 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Ordre des faces : +x, -x, +y, -y, +z, -z (4 sommets chacune)
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * dims[f][0]) / tile, (uv.getY(k) * dims[f][1]) / tile);
    }
  return g;
}

// Pavé défini par ses deux coins (plus lisible que centre + dimensions)
export function Block({ min, max, material, cast = true, receive = true }: BoxProps) {
  const w = max[0] - min[0], h = max[1] - min[1], d = max[2] - min[2];
  const tile = (material.userData.tile as number | undefined) ?? 4;
  const geo = useMemo(() => worldBox(w, h, d, tile), [w, h, d, tile]);
  const pos: [number, number, number] = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  return <mesh geometry={geo} position={pos} material={material} castShadow={cast} receiveShadow={receive} />;
}

// Nombreux pavés identiques (fenêtres, poteaux…) dessinés en un seul appel GPU
export type BoxSpec = [[number, number, number], [number, number, number]];
export function InstancedBoxes({ boxes, material, cast = true, receive = true }: { boxes: BoxSpec[]; material: THREE.Material; cast?: boolean; receive?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    boxes.forEach(([a, b], i) => {
      p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      s.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      mesh.setMatrixAt(i, m.compose(p, q, s));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [boxes]);
  if (boxes.length === 0) return null;
  return <instancedMesh key={boxes.length} ref={ref} args={[geo, material, boxes.length]} castShadow={cast} receiveShadow={receive} />;
}

// Générateur pseudo-aléatoire déterministe (la scène est identique à chaque chargement)
export function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
