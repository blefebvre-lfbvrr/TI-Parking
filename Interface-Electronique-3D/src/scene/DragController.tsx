// Outil « Déplacer » : glisser un composant dans le plan horizontal pour mieux
// voir ses branchements. Le déplacement est temporaire (bouton Réinitialiser).
import { useEffect } from 'react';
import * as THREE from 'three';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { runtime, useUI } from '../state/store';
import { objects, controlsRef } from './registry';

let drag: { id: string; plane: THREE.Plane; start: THREE.Vector3; base: [number, number, number] } | null = null;

export function startDrag(id: string, e: ThreeEvent<PointerEvent>) {
  const obj = objects.get(id);
  if (!obj) return;
  const y = new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld).y;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y);
  const start = new THREE.Vector3();
  e.ray.intersectPlane(plane, start);
  drag = { id, plane, start, base: runtime.offsets.get(id) ?? [0, 0, 0] };
  runtime.dragging = true;
  if (controlsRef.current) controlsRef.current.enabled = false;
  document.body.style.cursor = 'grabbing';
}

export function DragController() {
  const { camera, gl } = useThree();
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const move = (ev: PointerEvent) => {
      if (!drag) return;
      const r = gl.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const p = new THREE.Vector3();
      if (!ray.ray.intersectPlane(drag.plane, p)) return;
      const d = p.sub(drag.start);
      runtime.offsets.set(drag.id, [drag.base[0] + d.x, drag.base[1], drag.base[2] + d.z]);
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      runtime.dragging = false;
      document.body.style.cursor = '';
      useUI.getState().set({ offsetsVersion: useUI.getState().offsetsVersion + 1 });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [camera, gl]);
  return null;
}
