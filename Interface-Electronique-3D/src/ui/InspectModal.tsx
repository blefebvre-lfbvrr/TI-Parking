// Vue d'inspection dédiée : un composant seul, rotation libre, broches détaillées,
// export du modèle au format GLB (GLTFExporter, sans serveur).
import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, Bounds } from '@react-three/drei';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { X, Download } from 'lucide-react';
import { useUI } from '../state/store';
import { COMPONENT_MAP } from '../data/components';
import { ComponentModel } from '../models';
import { PinMarkers } from '../scene/PinMarkers';
import { USED_PINS, connectionsOfPin } from '../lib/graph';

export function InspectModal() {
  const id = useUI((s) => s.inspect);
  const set = useUI((s) => s.set);
  const select = useUI((s) => s.select);
  const group = useRef<THREE.Group>(null);
  if (!id) return null;
  const c = COMPONENT_MAP.get(id)!;
  const used = USED_PINS.get(id) ?? new Set();
  const pins = c.pins.filter((p) => !p.decorative);

  const exportGlb = () => {
    if (!group.current) return;
    new GLTFExporter().parse(
      group.current,
      (res) => {
        const blob = new Blob([res as ArrayBuffer], { type: 'model/gltf-binary' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${id}.glb`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      },
      (err) => console.warn('Export GLB impossible', err),
      { binary: true, onlyVisible: true },
    );
  };

  return (
    <div className="overlay" onClick={() => set({ inspect: null })}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="sheet-title">{c.name}</div>
            <div className="sheet-ref">{c.reference}</div>
          </div>
          <div className="btn-row">
            <button className="btn small" onClick={exportGlb} title="Télécharger le modèle 3D (GLB, unités mm)">
              <Download size={13} /> GLB
            </button>
            <button className="icon-btn" onClick={() => set({ inspect: null })} title="Fermer (Échap)">
              <X size={17} />
            </button>
          </div>
        </div>
        <div className="modal-body">
          <div className="inspect-canvas">
            <Canvas dpr={[1, 2]} camera={{ fov: 35, near: 1, far: 4000, position: [120, 110, 140] }} gl={{ antialias: true }} onCreated={({ gl }) => (gl.toneMapping = THREE.ACESFilmicToneMapping)}>
              <ambientLight intensity={0.4} />
              <directionalLight position={[120, 220, 160]} intensity={1.6} />
              <directionalLight position={[-160, 100, -120]} intensity={0.5} color="#9ec5ff" />
              <Environment resolution={128} frames={1}>
                <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
                <Lightformer form="rect" intensity={1.2} position={[6, 2, 4]} scale={[8, 4, 1]} />
              </Environment>
              <Suspense fallback={null}>
                <Bounds fit clip observe margin={1.25}>
                  <group ref={group}>
                    <ComponentModel id={id} />
                    <PinMarkers id={id} scale={1.15} />
                  </group>
                </Bounds>
              </Suspense>
              <OrbitControls makeDefault enableDamping />
            </Canvas>
            <div className="muted small" style={{ position: 'absolute', left: 12, bottom: 10 }}>
              Glisser : tourner · molette : zoom · clic droit : déplacer
            </div>
          </div>
          <div className="side">
            <div className="section-title" style={{ marginTop: 0 }}>
              Broches ({used.size} utilisée{used.size > 1 ? 's' : ''} / {pins.length})
            </div>
            {pins.length === 0 && <p className="muted small">Aucune broche (élément passif ou câble).</p>}
            <table className="spec-table">
              <tbody>
                {pins.map((p) => {
                  const conns = connectionsOfPin(id, p.id);
                  return (
                    <tr
                      key={p.id}
                      style={{ cursor: 'pointer', opacity: used.has(p.id) ? 1 : 0.55 }}
                      onClick={() => {
                        select({ type: 'pin', c: id, p: p.id });
                        set({ inspect: null });
                      }}
                    >
                      <td className="mono">{p.label}</td>
                      <td>{conns.length ? conns.map((k) => k.func).join(' ; ') : p.func ?? 'libre'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
