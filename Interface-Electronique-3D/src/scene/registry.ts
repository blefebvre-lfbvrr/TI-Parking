// Registres partagés entre éléments de la scène (objets 3D et courbes des câbles).
import type * as THREE from 'three';

export const objects = new Map<string, THREE.Object3D>();
export const curves = new Map<string, THREE.Curve<THREE.Vector3>>();
export const controlsRef: { current: import('camera-controls').default | null } = { current: null };
