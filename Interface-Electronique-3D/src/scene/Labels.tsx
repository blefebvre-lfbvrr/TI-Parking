// Étiquettes des composants : couche HTML unique, positions projetées à chaque image.
// Les étiquettes restent sous les panneaux (z-index) et s'effacent avec leur composant.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { COMPONENTS } from '../data/components';
import { useUI } from '../state/store';
import { objects } from './registry';
import type { Vis } from '../lib/visibility';

const LABEL_Y: Record<string, number> = { shield: 24, mega: 16, keypad: 10, charger: 52, servo_in: 36, servo_out: 36, lcd: 18, nodemcu: 10, breadboard: 14 };
export const labelEls = new Map<string, HTMLDivElement>();

/** Dans le Canvas : calcule la position écran de chaque étiquette. */
export function LabelProjector({ vis }: { vis: Vis }) {
  const { camera, size } = useThree();
  const v = useRef(new THREE.Vector3());
  useFrame(() => {
    const st = useUI.getState();
    for (const c of COMPONENTS) {
      const el = labelEls.get(c.id);
      if (!el) continue;
      const o = objects.get(c.id);
      const cv = vis.comp.get(c.id);
      const show = st.labels && !st.presentation && o && cv?.visible && (cv.opacity ?? 1) > 0.3;
      if (!show) {
        el.style.display = 'none';
        continue;
      }
      v.current.set(0, (LABEL_Y[c.id] ?? c.size[1]) + 6, 0).applyMatrix4(o!.matrixWorld).project(camera);
      if (v.current.z > 1) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'block';
      const x = (v.current.x * 0.5 + 0.5) * size.width;
      const y = (-v.current.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      el.classList.toggle('is-selected', st.selection?.type === 'component' && st.selection.id === c.id);
    }
  });
  return null;
}

/** Hors du Canvas : les éléments HTML. */
export function LabelLayer() {
  useEffect(() => () => labelEls.clear(), []);
  return (
    <div className="label-layer" aria-hidden>
      {COMPONENTS.map((c) => (
        <div
          key={c.id}
          className="scene-label"
          style={{ display: 'none' }}
          ref={(el) => {
            if (el) labelEls.set(c.id, el);
          }}
        >
          {c.short}
        </div>
      ))}
    </div>
  );
}
