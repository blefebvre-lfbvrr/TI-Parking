import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { people, type Agent, type Pose } from '../../data/people/sim';
import { useUI } from '../../state/ui';
import { clippedMaterial } from '../materials';

// Rendu des personnes : un modèle unique (tronc, tête, cheveux, bras, jambes)
// dessiné par instanciation : 7 appels GPU pour tout un groupe de personnes.
// Les personnes du gymnase utilisent un matériau découpé par le plan de coupe.

const MAX = 48;

function geometries() {
  const leg = new THREE.BoxGeometry(0.13, 0.86, 0.15);
  leg.translate(0, -0.43, 0);
  const arm = new THREE.BoxGeometry(0.085, 0.6, 0.09);
  arm.translate(0, -0.3, 0);
  return {
    torso: new THREE.CapsuleGeometry(0.17, 0.32, 4, 10),
    head: new THREE.SphereGeometry(0.112, 14, 10),
    hair: new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    leg,
    arm,
  };
}

// Angles des bras (rotation autour de l'axe des épaules) selon la posture
function armAngles(a: Agent, swing: number): [number, number] {
  const p: Pose = a.pose;
  switch (p) {
    case 'pret':
      return [-0.55, -0.55];
    case 'manchette':
      return [-1.25, -1.25];
    case 'passe':
      return [-2.85, -2.85];
    case 'attaque':
      return [-2.2, a.poseT < 0.3 ? -3.05 : -3.05 + (a.poseT - 0.3) * 4];
    case 'service':
      return [-0.8, -3.0 + Math.min(1, a.poseT / 0.4) * 2.2];
    case 'geste':
      return [swing * 0.4, -1.7 + Math.sin(a.poseT * 6) * 0.25];
    default:
      return [-swing * 0.75, swing * 0.75];
  }
}

const M = new THREE.Matrix4();
const L = new THREE.Matrix4();
const R = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const C = new THREE.Color();
const Y = new THREE.Vector3(0, 1, 0);

function CrowdLayer({ gym }: { gym: boolean }) {
  const geo = useMemo(geometries, []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    return gym ? clippedMaterial(m) : m;
  }, [gym]);
  const refs = {
    torso: useRef<THREE.InstancedMesh>(null),
    head: useRef<THREE.InstancedMesh>(null),
    hair: useRef<THREE.InstancedMesh>(null),
    legL: useRef<THREE.InstancedMesh>(null),
    legR: useRef<THREE.InstancedMesh>(null),
    armL: useRef<THREE.InstancedMesh>(null),
    armR: useRef<THREE.InstancedMesh>(null),
  };
  const mode = useUI((s) => s.people);

  useEffect(() => {
    // Couleurs initialisées pour éviter un premier affichage noir
    for (const r of Object.values(refs)) {
      const m = r.current;
      if (!m) continue;
      for (let i = 0; i < MAX; i++) m.setColorAt(i, C.set('#888888'));
    }
  }, []);

  useFrame(() => {
    const list = people.agents.filter((a) => (a.zone === 'gym') === gym);
    const n = mode === 'masque' ? 0 : Math.min(MAX, list.length);
    const parts = refs;
    for (let i = 0; i < n; i++) {
      const a = list[i];
      const s = a.s * (0.6 + 0.4 * a.fade) * (a.fade > 0.02 ? 1 : 0);
      const swing = Math.sin(a.phase) * 0.5 * a.walk;
      const bob = Math.abs(Math.cos(a.phase)) * 0.035 * a.walk;
      Q.setFromAxisAngle(Y, a.h);
      M.compose(V.set(a.x, a.y + a.jump + bob, a.z), Q, S.set(s, s, s));
      const put = (mesh: THREE.InstancedMesh | null, local: THREE.Matrix4, color: string) => {
        if (!mesh) return;
        mesh.setMatrixAt(i, R.multiplyMatrices(M, local));
        mesh.setColorAt(i, C.set(color));
      };
      put(parts.torso.current, L.makeTranslation(0, 1.2, 0).multiply(R.makeScale(1, 1, 0.68)), a.shirt);
      put(parts.head.current, L.makeTranslation(0, 1.63, 0.01), a.skin);
      put(parts.hair.current, L.makeTranslation(0, 1.648, -0.012), a.hair);
      const [aL, aR] = armAngles(a, swing);
      put(parts.armL.current, L.makeTranslation(-0.225, 1.46, 0).multiply(R.makeRotationX(aL)), a.shirt);
      put(parts.armR.current, L.makeTranslation(0.225, 1.46, 0).multiply(R.makeRotationX(aR)), a.shirt);
      const legL = a.pose === 'pret' || a.pose === 'manchette' ? 0.25 : swing;
      const legR = a.pose === 'pret' || a.pose === 'manchette' ? -0.1 : -swing;
      put(parts.legL.current, L.makeTranslation(-0.09, 0.88, 0).multiply(R.makeRotationX(legL)), a.pants);
      put(parts.legR.current, L.makeTranslation(0.09, 0.88, 0).multiply(R.makeRotationX(legR)), a.pants);
    }
    for (const r of Object.values(parts)) {
      const m = r.current;
      if (!m) continue;
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });

  const im = (ref: RefObject<THREE.InstancedMesh>, g: THREE.BufferGeometry) => (
    <instancedMesh ref={ref} args={[g, mat, MAX]} castShadow frustumCulled={false} />
  );
  return (
    <group>
      {im(refs.torso, geo.torso)}
      {im(refs.head, geo.head)}
      {im(refs.hair, geo.hair)}
      {im(refs.armL, geo.arm)}
      {im(refs.armR, geo.arm)}
      {im(refs.legL, geo.leg)}
      {im(refs.legR, geo.leg)}
    </group>
  );
}

// Ballon de volley (uniquement pendant les séances)
function Ball() {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => clippedMaterial(new THREE.MeshStandardMaterial({ color: '#f1d65a', roughness: 0.55 })), []);
  const mode = useUI((s) => s.people);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const b = people.ball;
    m.visible = mode !== 'masque' && b.y > -1;
    m.position.set(b.x, Math.max(0.11, b.y), b.z);
    if (b.active) m.rotation.x += dt * 9;
  });
  return (
    <mesh ref={ref} material={mat} castShadow>
      <sphereGeometry args={[0.105, 18, 12]} />
    </mesh>
  );
}

export function Crowd() {
  const mode = useUI((s) => s.people);
  const quality = useUI((s) => s.quality);
  useEffect(() => {
    people.eco = quality === 'eco';
  }, [quality]);
  // Les personnes sont une animation secondaire : elles s'arrêtent en pause ou si
  // elles sont masquées (la circulation des véhicules continue).
  useFrame((_, dt) => {
    if (mode === 'anime') people.step(dt);
  });
  return (
    <group>
      <CrowdLayer gym={false} />
      <CrowdLayer gym />
      <Ball />
    </group>
  );
}
