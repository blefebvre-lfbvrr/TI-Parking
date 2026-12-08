// Un composant dans la scène : modèle 3D, position animée, transparence,
// sélection, déplacement temporaire et repères de broches.
import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { ComponentModel } from '../models';
import { componentMatrix } from '../lib/transforms';
import { useUI } from '../state/store';
import { objects } from './registry';
import { applyOpacity } from './fade';
import { PinMarkers } from './PinMarkers';
import { startDrag } from './DragController';


function ComponentNodeImpl({ id, visible, opacity }: { id: string; visible: boolean; opacity: number }) {
  const group = useRef<THREE.Group>(null);
  const model = useRef<THREE.Group>(null);
  const select = useUI((s) => s.select);
  const setUI = useUI((s) => s.set);

  useLayoutEffect(() => {
    const g = group.current!;
    g.matrixAutoUpdate = false;
    objects.set(id, g);
    return () => {
      objects.delete(id);
    };
  }, [id]);

  useEffect(() => {
    if (model.current) applyOpacity(model.current, opacity);
  }, [opacity]);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    componentMatrix(id, undefined, g.matrix);
    g.matrixWorldNeedsUpdate = true;
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!useUI.getState().moveTool) return;
    e.stopPropagation();
    startDrag(id, e);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (useUI.getState().moveTool || e.delta > 4) return;
    select({ type: 'component', id });
    useUI.getState().focus(id);
  };
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = useUI.getState().moveTool ? 'grab' : 'pointer';
    setUI({ hover: { type: 'component', id, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } });
  };
  const onOut = () => {
    document.body.style.cursor = '';
    const h = useUI.getState().hover;
    if (h?.type === 'component' && h.id === id) setUI({ hover: null });
  };

  return (
    <group ref={group} visible={visible}>
      <group ref={model} onClick={onClick} onPointerDown={onDown} onPointerOver={onOver} onPointerOut={onOut}>
        <ComponentModel id={id} />
      </group>
      {visible && <PinMarkers id={id} opacity={opacity} />}
    </group>
  );
}

export const ComponentNode = memo(ComponentNodeImpl);
