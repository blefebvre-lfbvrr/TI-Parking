import { Environment, Lightformer } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CAM_INTRO } from '../config/cameras';
import { useUI } from '../state/ui';
import { CameraRig } from './CameraRig';
import { Gymnasium } from './gym/Gymnasium';
import { ParkingLot } from './parking/ParkingLot';
import { ParkingSensorMarkers } from './parking/ParkingSensors';
import { Crowd } from './people/Crowd';
import { Traffic } from './parking/Traffic';
import { SensorMarkers, WeatherStation } from './sensors/Sensors';
import { SchoolBuilding } from './school/SchoolBuilding';
import { Terrain } from './site/Terrain';
import { ZoneGroup } from './Zones';

// Scène 3D unique : un seul terrain portant le parking et le gymnase.

// Le soleil vise le centre de l'établissement (cour), pour que les ombres couvrent tout le site
const SUN_TARGET: [number, number, number] = [-36, 0, -6];

function Lighting() {
  const quality = useUI((s) => s.quality);
  const sun = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.target.position.set(...SUN_TARGET);
    scene.add(l.target);
    return () => {
      scene.remove(l.target);
    };
  }, [scene]);
  const hi = quality === 'haute';
  return (
    <>
      <hemisphereLight args={['#e6edf3', '#8e8f8a', 0.8]} />
      <directionalLight
        ref={sun}
        position={[-62 + SUN_TARGET[0], 78, 38 + SUN_TARGET[2]]}
        intensity={2.3}
        color="#fff6ea"
        castShadow={hi}
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-105}
        shadow-camera-right={105}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-camera-near={20}
        shadow-camera-far={260}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
      />
      {/* Reflets pour les métaux et les vitrages (généré localement, sans fichier HDR) */}
      <Environment resolution={128} frames={1} environmentIntensity={0.45}>
        <Lightformer intensity={1.6} position={[0, 30, 0]} rotation-x={Math.PI / 2} scale={[80, 80, 1]} color="#eef3f7" />
        <Lightformer intensity={0.8} position={[0, 6, -60]} scale={[120, 12, 1]} color="#dfe6ec" />
        <Lightformer intensity={0.5} position={[60, 6, 0]} rotation-y={-Math.PI / 2} scale={[120, 12, 1]} color="#f4ead9" />
      </Environment>
    </>
  );
}

export function SiteScene() {
  const quality = useUI((s) => s.quality);
  const zone = useUI((s) => s.zone);
  return (
    <Canvas
      shadows
      dpr={quality === 'haute' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.3, far: 1400, position: [CAM_INTRO[0], CAM_INTRO[1], CAM_INTRO[2]] }}
      onCreated={(state) => {
        state.gl.localClippingEnabled = true;
        // Accès de diagnostic en développement uniquement
        if (import.meta.env.DEV) (window as unknown as { __three: unknown }).__three = state;
      }}
      onPointerMissed={() => {
        if (zone !== 'site') useUI.getState().selectSensor(null);
      }}
    >
      <fog attach="fog" args={['#dfe4e8', 240, 620]} />
      <Lighting />
      <Terrain />
      <ZoneGroup zone="parking">
        <ParkingLot />
      </ZoneGroup>
      <ZoneGroup zone="gym">
        <Gymnasium />
      </ZoneGroup>
      <Traffic />
      <Crowd />
      <ZoneGroup zone="school">
        <SchoolBuilding />
      </ZoneGroup>
      <WeatherStation />
      <SensorMarkers />
      <ParkingSensorMarkers />
      <CameraRig />
    </Canvas>
  );
}
