// Caméra : vues prédéfinies, recentrage sur un composant, rotation automatique.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import { useUI, runtime, type ViewName } from '../state/store';
import { objects, controlsRef } from './registry';

const TARGET: [number, number, number] = [10, 20, -10];

export function viewPosition(name: ViewName, explode: number, aspect = 1.6): [number, number, number] {
  // écran étroit (portrait) : on recule pour tout voir
  const fit = aspect < 1.4 ? Math.pow(1.4 / aspect, 0.9) : 1;
  const k = (1 + explode * 0.75) * fit;
  switch (name) {
    case 'dessus':
      return [TARGET[0], 440 * k, TARGET[2] + 0.1];
    case 'dessous':
      return [TARGET[0], -480 * k, TARGET[2] + 0.1];
    case 'face':
      return [TARGET[0], 80 * k, 400 * k];
    case 'cote':
      return [430 * k, 80 * k, TARGET[2]];
    case 'iso':
    case 'reset':
    default:
      return [TARGET[0] + 215 * k, 235 * k, TARGET[2] + 275 * k];
  }
}

export function CameraRig() {
  const ref = useRef<CameraControls>(null);
  const viewRequest = useUI((s) => s.viewRequest);
  const focusRequest = useUI((s) => s.focusRequest);
  const interacting = useRef(false);
  const size = useThree((s) => s.size);
  const aspect = () => size.width / Math.max(1, size.height);

  useEffect(() => {
    controlsRef.current = ref.current;
    const c = ref.current!;
    c.minDistance = 25;
    c.maxDistance = 2200;
    c.dollyToCursor = true;
    c.smoothTime = 0.35;
    const p = viewPosition('iso', useUI.getState().explode, aspect());
    c.setLookAt(...p, ...TARGET, false);
    const start = () => (interacting.current = true);
    const end = () => (interacting.current = false);
    c.addEventListener('controlstart', start);
    c.addEventListener('controlend', end);
    return () => {
      c.removeEventListener('controlstart', start);
      c.removeEventListener('controlend', end);
    };
  }, []);

  useEffect(() => {
    if (!viewRequest || !ref.current) return;
    const p = viewPosition(viewRequest.name, useUI.getState().explode, aspect());
    ref.current.setLookAt(...p, ...TARGET, true);
  }, [viewRequest]);

  useEffect(() => {
    if (!focusRequest || !ref.current) return;
    const objs = focusRequest.ids.map((i) => objects.get(i)).filter((o): o is THREE.Object3D => !!o && o.visible);
    if (!objs.length) return;
    // attend que l'éclatement soit stabilisé pour viser la bonne position
    const t = setTimeout(() => {
      const box = new THREE.Box3();
      for (const o of objs) box.expandByObject(o, false);
      if (box.isEmpty()) return;
      const c = ref.current!;
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      const r = Math.max(18, sphere.radius);
      const cam = c.camera as THREE.PerspectiveCamera;
      const fov = THREE.MathUtils.degToRad(cam.fov ?? 38);
      const dist = (r / Math.sin(fov / 2)) * (objs.length > 1 ? 1.0 : 1.15);
      // garde l'orientation actuelle, mais toujours en vue plongeante (45 à 65°)
      const az = c.azimuthAngle;
      const polar = THREE.MathUtils.clamp(c.polarAngle, THREE.MathUtils.degToRad(28), THREE.MathUtils.degToRad(58));
      const dir = new THREE.Vector3().setFromSphericalCoords(1, polar, az);
      const pos = sphere.center.clone().addScaledVector(dir, dist);
      c.setLookAt(pos.x, pos.y, pos.z, sphere.center.x, sphere.center.y, sphere.center.z, true);
    }, 60);
    return () => clearTimeout(t);
  }, [focusRequest]);

  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    const st = useUI.getState();
    c.enabled = !runtime.dragging;
    if (st.autoRotate && !interacting.current) c.azimuthAngle += dt * 0.18;
  });

  return <CameraControls ref={ref} makeDefault />;
}
