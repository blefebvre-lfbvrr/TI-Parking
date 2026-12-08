// Animations : lissage de l'éclatement, servos, impulsions lumineuses, faisceaux
// laser, ondes Wi-Fi, badge, lecture automatique des scénarios.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useUI, runtime } from '../state/store';
import { SCENARIOS } from '../data/scenarios';
import { CONNECTION_MAP } from '../data/connections';
import { curves, objects } from './registry';
import { componentMatrix } from '../lib/transforms';
import { useEffects } from './effects';
import { cableColor } from './Cables';

/** Fait tendre les valeurs animées vers leur consigne (doit être monté en premier). */
export function Animator() {
  const fx = useEffects();
  useFrame((_, dt) => {
    const st = useUI.getState();
    const k = 1 - Math.exp(-dt * 4.5);
    runtime.explode += (st.explode - runtime.explode) * k;
    if (Math.abs(st.explode - runtime.explode) < 0.0005) runtime.explode = st.explode;
    for (const id of ['servo_in', 'servo_out'] as const) {
      const target = (fx as Record<string, unknown>)[id] as number | undefined;
      const goal = st.mode === 'animation' ? (target ?? 0) : 0;
      // ≈ 1,1 s pour 90° (repère de l'an passé), limité par la vitesse
      const step = 90 * dt * st.speed;
      const cur = runtime.servo[id];
      runtime.servo[id] = cur + Math.max(-step, Math.min(step, goal - cur));
    }
  });
  return null;
}

/** Avance automatique des étapes de scénario. */
export function ScenarioPlayer() {
  const playing = useUI((s) => s.playing);
  const mode = useUI((s) => s.mode);
  const acc = useRef(0);
  useFrame((_, dt) => {
    const st = useUI.getState();
    if (!playing || mode !== 'animation') return;
    const sc = SCENARIOS.find((s) => s.id === st.scenarioId)!;
    const dur = sc.steps[st.scenarioStep]?.duration ?? 4;
    acc.current += dt * st.speed;
    if (acc.current >= dur) {
      acc.current = 0;
      if (st.scenarioStep < sc.steps.length - 1) st.set({ scenarioStep: st.scenarioStep + 1 });
      else st.set({ playing: false });
    }
  });
  useEffect(() => {
    acc.current = 0;
  }, [playing]);
  return null;
}

// ------------------------------------------------------------------ impulsions
const glowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

function PulseTrain({ id, reverse, color }: { id: string; reverse?: boolean; color: string }) {
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  const N = 3;
  useFrame(({ clock }) => {
    const curve = curves.get(id);
    const speed = useUI.getState().speed;
    refs.current.forEach((s, i) => {
      if (!s) return;
      if (!curve) {
        s.visible = false;
        return;
      }
      s.visible = true;
      let t = (clock.elapsedTime * 0.55 * speed + i / N) % 1;
      if (reverse) t = 1 - t;
      curve.getPointAt(t, s.position);
      const f = Math.sin(Math.PI * ((clock.elapsedTime * 0.55 * speed + i / N) % 1));
      s.scale.setScalar(4 + 3 * f);
    });
  });
  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <sprite key={i} ref={(el) => (refs.current[i] = el)}>
          <spriteMaterial map={glowTex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </>
  );
}

export function Pulses() {
  const mode = useUI((s) => s.mode);
  const id = useUI((s) => s.scenarioId);
  const step = useUI((s) => s.scenarioStep);
  const physical = useUI((s) => s.physicalColors);
  if (mode !== 'animation') return null;
  const sc = SCENARIOS.find((s) => s.id === id);
  const pulses = sc?.steps[step]?.pulses ?? [];
  return (
    <group>
      {pulses.map((p, i) => {
        const c = CONNECTION_MAP.get(p.id);
        if (!c || c.cable === 'insertion') return null;
        const col = c.signal === 'gnd' ? '#cbd5e1' : cableColor(c, physical);
        return <PulseTrain key={`${p.id}-${i}-${step}`} id={p.id} reverse={p.reverse} color={col} />;
      })}
    </group>
  );
}

// ------------------------------------------------------------------ faisceaux laser
function Beam({ laser, ldr, cutKey }: { laser: string; ldr: string; cutKey: 'beam_in' | 'beam_out' }) {
  const mesh = useRef<THREE.Mesh>(null);
  const fx = useEffects();
  const hidden = useUI((s) => s.hidden);
  const cut = fx[cutKey] === 'coupe';
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    const b = mesh.current;
    if (!b) return;
    const lm = componentMatrix(laser, undefined, m.clone());
    const start = new THREE.Vector3(8, 3, 0).applyMatrix4(lm);
    const end = new THREE.Vector3(-0.75, 8.6, 3).applyMatrix4(componentMatrix(ldr));
    if (cut) end.lerpVectors(start, end, 0.45);
    const len = start.distanceTo(end);
    b.position.copy(start).add(end).multiplyScalar(0.5);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    b.scale.set(0.35, len, 0.35);
    (b.material as THREE.MeshBasicMaterial).opacity = cut ? 0.35 + 0.3 * Math.sin(clock.elapsedTime * 12) : 0.75;
  });
  if (hidden.includes(laser) || hidden.includes(ldr)) return null;
  return (
    <mesh ref={mesh} userData={{ noFade: true }}>
      <cylinderGeometry args={[1, 1, 1, 10]} />
      <meshBasicMaterial color="#ff2a2a" transparent opacity={0.75} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

export function Beams() {
  const mode = useUI((s) => s.mode);
  if (!['architecture', 'eclatee', 'capteurs', 'animation'].includes(mode)) return null;
  return (
    <>
      <Beam laser="laser_in" ldr="ldr_in" cutKey="beam_in" />
      <Beam laser="laser_out" ldr="ldr_out" cutKey="beam_out" />
    </>
  );
}

// ------------------------------------------------------------------ Wi-Fi et badge
export function WifiWaves() {
  const fx = useEffects();
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const grp = g.current;
    const node = objects.get('nodemcu');
    if (!grp || !node) return;
    grp.visible = !!fx.wifi;
    const p = new THREE.Vector3(-14, 6, 0).applyMatrix4(node.matrixWorld);
    grp.position.copy(p);
    grp.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.6 + i / 4) % 1;
      c.scale.setScalar(4 + t * 40);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t);
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.92, 1, 48]} />
          <meshBasicMaterial color="#38bdf8" transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Badge() {
  const fx = useEffects();
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const grp = g.current;
    const rc = objects.get('rc522');
    if (!grp || !rc) return;
    grp.visible = !!fx.badge;
    grp.position.copy(new THREE.Vector3(8, 16 + Math.sin(clock.elapsedTime * 3) * 2, 0).applyMatrix4(rc.matrixWorld));
  });
  return (
    <group ref={g}>
      <mesh>
        <boxGeometry args={[30, 1.2, 20]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} emissive="#60a5fa" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4, 5, 32]} />
        <meshBasicMaterial color="#2563eb" />
      </mesh>
    </group>
  );
}
