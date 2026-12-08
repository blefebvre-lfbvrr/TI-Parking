// Repères de broches sélectionnables (une instance par broche).
// Broche utilisée : couleur du signal ; broche libre : gris discret.
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { COMPONENT_MAP } from '../data/components';
import { SIGNAL_COLORS } from '../data/connections';
import { USED_PINS, connectionsOfPin } from '../lib/graph';
import { useUI } from '../state/store';

const geo = new THREE.BoxGeometry(1, 1, 1);
const UNUSED = new THREE.Color('#5b6474');

export function PinMarkers({ id, opacity = 1, scale = 1 }: { id: string; opacity?: number; scale?: number }) {
  const def = COMPONENT_MAP.get(id)!;
  const pins = useMemo(() => def.pins.filter((p) => !p.decorative), [def]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const showPins = useUI((s) => s.showPins);
  const sel = useUI((s) => s.selection);
  const hover = useUI((s) => s.hover);
  const used = USED_PINS.get(id)!;
  const highlighted = useMemo(() => {
    const set = new Set<string>();
    if (sel?.type === 'pin') {
      if (sel.c === id) set.add(sel.p);
      for (const c of connectionsOfPin(sel.c, sel.p)) {
        if (c.from.c === id) set.add(c.from.p);
        if (c.to.c === id) set.add(c.to.p);
        // broche traversante du shield
        if (id === 'shield' && c.to.c === 'mega') set.add(`T_${c.to.p}`);
        if (id === 'shield' && c.from.c === 'mega') set.add(`T_${c.from.p}`);
      }
    }
    return set;
  }, [sel, id]);
  const selConn = sel?.type === 'connection' ? sel.id : null;

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    const col = new THREE.Color();
    pins.forEach((p, i) => {
      const isUsed = used.has(p.id);
      const conns = isUsed ? connectionsOfPin(id, p.id) : [];
      const hl = highlighted.has(p.id) || (selConn && conns.some((c) => c.id === selConn));
      const hov = hover?.type === 'pin' && hover.c === id && hover.p === p.id;
      const s = (hl || hov ? 2.1 : isUsed ? 1.25 : 0.9) * scale;
      const big = p.kind === 'usb' ? 3 : p.kind === 'grove' ? 1.3 : 1;
      mat.compose(new THREE.Vector3(p.pos[0], p.pos[1] + 0.35 * s, p.pos[2]), new THREE.Quaternion(), new THREE.Vector3(1.1 * s * big, 0.55 * s, 1.1 * s * big));
      m.setMatrixAt(i, mat);
      if (hl || hov) col.set('#ffffff');
      else if (isUsed) col.set(SIGNAL_COLORS[conns[0]?.signal ?? 'autre']);
      else col.copy(UNUSED);
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [pins, used, highlighted, hover, id, scale, selConn]);

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.instanceId === undefined) return;
    e.stopPropagation();
    const p = pins[e.instanceId];
    const h = useUI.getState().hover;
    if (h?.type === 'pin' && h.c === id && h.p === p.id && Math.abs(h.x - e.nativeEvent.clientX) < 12) return;
    document.body.style.cursor = 'crosshair';
    useUI.getState().set({ hover: { type: 'pin', c: id, p: p.id, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } });
  };
  const onOut = () => {
    document.body.style.cursor = '';
    const h = useUI.getState().hover;
    if (h?.type === 'pin' && h.c === id) useUI.getState().set({ hover: null });
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.instanceId === undefined || e.delta > 4) return;
    e.stopPropagation();
    useUI.getState().select({ type: 'pin', c: id, p: pins[e.instanceId].id });
  };

  if (!pins.length) return null;
  return (
    <instancedMesh
      ref={mesh}
      args={[geo, undefined, pins.length]}
      visible={showPins}
      onPointerMove={onMove}
      onPointerOut={onOut}
      onClick={onClick}
      userData={{ noFade: true }}
    >
      <meshStandardMaterial emissiveIntensity={0.6} roughness={0.4} transparent opacity={Math.max(0.15, opacity)} toneMapped={false} />
    </instancedMesh>
  );
}
