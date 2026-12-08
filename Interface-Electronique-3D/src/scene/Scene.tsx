// Scène 3D principale.
import { Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Grid } from '@react-three/drei';
import { COMPONENTS } from '../data/components';
import { useVisibility } from '../lib/visibility';
import { useUI } from '../state/store';
import { ComponentNode } from './ComponentNode';
import { Cables } from './Cables';
import { CameraRig } from './CameraRig';
import { DragController } from './DragController';
import { LabelProjector, LabelLayer } from './Labels';
import { Animator, ScenarioPlayer, Pulses, Beams, WifiWaves, Badge } from './Dynamics';

function World() {
  const vis = useVisibility();
  return (
    <>
      <Animator />
      <ScenarioPlayer />
      {COMPONENTS.map((c) => {
        const v = vis.comp.get(c.id)!;
        return <ComponentNode key={c.id} id={c.id} visible={v.visible} opacity={v.opacity} />;
      })}
      <Cables vis={vis} />
      <Pulses />
      <Beams />
      <WifiWaves />
      <Badge />
      <LabelProjector vis={vis} />
    </>
  );
}

export function Scene({ onReady }: { onReady?: () => void }) {
  const select = useUI((s) => s.select);
  return (
    <>
    <Canvas
      className="scene-canvas"
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      camera={{ fov: 38, near: 2, far: 8000, position: [400, 400, 480] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        onReady?.();
      }}
      onPointerMissed={(e) => {
        if (e.type === 'click' && !useUI.getState().moveTool) select(null);
      }}
    >
      <color attach="background" args={['#0b0f17']} />
      <fog attach="fog" args={['#0b0f17', 1400, 3600]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[220, 420, 260]} intensity={1.6} />
      <directionalLight position={[-300, 200, -200]} intensity={0.45} color="#9ec5ff" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-8, 2, 4]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} color="#bcd7ff" />
        <Lightformer form="rect" intensity={1.2} position={[8, 2, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} color="#ffe1c2" />
        <Lightformer form="ring" intensity={0.8} position={[0, -4, 6]} scale={4} />
      </Environment>
      <Grid
        position={[0, -0.6, 0]}
        args={[4000, 4000]}
        cellSize={10}
        cellThickness={0.6}
        cellColor="#1a2332"
        sectionSize={100}
        sectionThickness={1}
        sectionColor="#24324a"
        fadeDistance={2200}
        fadeStrength={1.4}
        infiniteGrid
      />
      <Suspense fallback={null}>
        <World />
      </Suspense>
      <CameraRig />
      <DragController />
    </Canvas>
    <LabelLayer />
    </>
  );
}
