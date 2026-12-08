import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';

// Étiquette flottante de la scène.
// - Toujours affichée SOUS les panneaux et fenêtres de l'interface (zIndexRange bas).
// - Taille adaptée à la distance de la caméra.
// - Priorité (data-prio) utilisée par le gestionnaire de disposition (ui/labelLayout)
//   pour décaler ou masquer temporairement les étiquettes qui se gênent.
export const LABEL_PRIO = {
  marqueur: 100, // étiquette d'un capteur survolé ou sélectionné
  parking: 90,
  acces: 60,
  gymnase: 55,
  ecole: 50,
  cour: 30,
  route: 20,
};

interface Props {
  position: [number, number, number];
  priority: number;
  children: ReactNode;
  interactive?: boolean;
  className?: string;
  scaleRef?: number; // distance à laquelle l'échelle vaut 1
}

export function SceneLabel({ position, priority, children, interactive = false, className = '', scaleRef = 80 }: Props) {
  const inner = useRef<HTMLDivElement>(null);
  const wp = useMemo(() => new THREE.Vector3(...position), [position[0], position[1], position[2]]);
  useFrame(({ camera }) => {
    const el = inner.current;
    if (!el) return;
    const s = THREE.MathUtils.clamp(scaleRef / camera.position.distanceTo(wp), 0.72, 1.08);
    el.style.setProperty('--ls', s.toFixed(3));
  });
  return (
    <Html position={position} center zIndexRange={[8, 0]} style={{ pointerEvents: interactive ? 'auto' : 'none' }}>
      <div ref={inner} className={'scene-label ' + className} data-prio={priority}>
        {children}
      </div>
    </Html>
  );
}
