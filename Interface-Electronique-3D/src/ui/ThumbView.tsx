// Page technique « ?vignette=<id> » : un composant seul, fond transparent.
// Sert à produire les vignettes de l'inventaire et les fichiers GLB (dossier models/).
import { useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Bounds } from '@react-three/drei';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { ComponentModel } from '../models';

declare global {
  interface Window {
    __glb?: () => Promise<string>;
  }
}

export function ThumbView({ id }: { id: string }) {
  const group = useRef<THREE.Group>(null);
  window.__glb = () =>
    new Promise((resolve, reject) => {
      new GLTFExporter().parse(
        group.current!,
        (res) => {
          const bytes = new Uint8Array(res as ArrayBuffer);
          let bin = '';
          for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          resolve(btoa(bin));
        },
        reject,
        { binary: true },
      );
    });
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'transparent' }}>
      <Canvas
        dpr={2}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: 30, near: 1, far: 4000, position: [110, 95, 130] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[120, 220, 160]} intensity={1.7} />
        <directionalLight position={[-160, 100, -120]} intensity={0.5} color="#9ec5ff" />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[6, 2, 4]} scale={[8, 4, 1]} />
        </Environment>
        <Bounds fit clip margin={1.1}>
          <group ref={group}>
            <ComponentModel id={id} />
          </group>
        </Bounds>
      </Canvas>
    </div>
  );
}
