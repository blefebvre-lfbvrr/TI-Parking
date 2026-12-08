import { useMemo } from 'react';
import * as THREE from 'three';
import { FRAME_XS, GYM } from '../../config/site';
import { clippedMaterial, paintedTexture, shellMaterial, tex } from '../materials';
import { Block, worldBox } from '../site/primitives';

// Enveloppe et structure du gymnase. Tous les matériaux sont découpés par le plan
// de coupe ; les parties pleines tranchées apparaissent en poché gris foncé.


export const gymMats = {
  concrete: shellMaterial({ map: tex.concrete(), color: '#e6e3dc', roughness: 0.88 }),
  cladding: shellMaterial({ map: tex.ribbed(), color: '#a8b0b5', roughness: 0.55, metalness: 0.35 }),
  roof: shellMaterial({ map: tex.ribbed(), color: '#7f878c', roughness: 0.5, metalness: 0.4 }),
  steel: shellMaterial({ color: '#b9c0c5', roughness: 0.45, metalness: 0.55 }),
  frame: shellMaterial({ color: '#3a4146', roughness: 0.5, metalness: 0.5 }),
  annex: shellMaterial({ map: tex.concrete(), color: '#cfc9bf', roughness: 0.9 }),
  door: shellMaterial({ color: '#4a535a', roughness: 0.6, metalness: 0.3 }),
  glass: clippedMaterial(
    new THREE.MeshStandardMaterial({
      color: '#a7bfcc',
      transparent: true,
      opacity: 0.3,
      metalness: 0.3,
      roughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  ),
};

// Taille réelle d'un motif de texture (m) : béton en panneaux de 3 m, bardage nervuré au mètre
gymMats.concrete.userData.tile = 3;
gymMats.annex.userData.tile = 3;
gymMats.cladding.userData.tile = 1;
gymMats.roof.userData.tile = 1;

const { x0, x1, z0, z1, zMid, eave, ridge, wall: t, plinth, glassTop } = GYM;
const slope = Math.atan2(ridge - eave, z1 - zMid);
const roofY = (z: number) => ridge - Math.abs(z - zMid) * Math.tan(slope); // sous-face de toiture

// Bandeau vitré haut : trumeaux au droit des portiques, vitrages entre eux
function Clerestory({ zFace }: { zFace: number }) {
  const piers: [number, number][] = [[x0, x0 + 0.5], ...FRAME_XS.slice(1, -1).map((fx) => [fx - 0.25, fx + 0.25] as [number, number]), [x1 - 0.5, x1]];
  const zA = zFace < zMid ? z0 : z1 - t;
  const zB = zA + t;
  const zc = (zA + zB) / 2;
  return (
    <group>
      {piers.map(([a, b], i) => (
        <Block key={'p' + i} min={[a, plinth, zA]} max={[b, glassTop, zB]} material={gymMats.cladding} />
      ))}
      {piers.slice(0, -1).map(([, a], i) => {
        const b = piers[i + 1][0];
        const mid = (a + b) / 2;
        return (
          <group key={'g' + i}>
            <Block min={[a, plinth, zc - 0.02]} max={[b, glassTop, zc + 0.02]} material={gymMats.glass} cast={false} />
            <Block min={[mid - 0.04, plinth, zc - 0.06]} max={[mid + 0.04, glassTop, zc + 0.06]} material={gymMats.frame} />
            <Block min={[a, plinth, zc - 0.07]} max={[b, plinth + 0.08, zc + 0.07]} material={gymMats.frame} />
          </group>
        );
      })}
      <Block min={[x0, glassTop, zA]} max={[x1, eave, zB]} material={gymMats.cladding} />
    </group>
  );
}

function GableWall({ side }: { side: 'ouest' | 'est' }) {
  const xa = side === 'ouest' ? x0 : x1 - t;
  const xb = xa + t;
  const tri = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-z0, eave);
    s.lineTo(-z1, eave);
    s.lineTo(-zMid, ridge);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  }, []);
  return (
    <group>
      <Block min={[xa, 0, z0 + t]} max={[xb, plinth, z1 - t]} material={gymMats.concrete} />
      <Block min={[xa, plinth, z0 + t]} max={[xb, eave, z1 - t]} material={gymMats.cladding} />
      <mesh geometry={tri} material={gymMats.cladding} position={[xa, 0, 0]} rotation-y={Math.PI / 2} castShadow receiveShadow />
    </group>
  );
}

function Roof() {
  const L = Math.hypot(z1 - zMid, ridge - eave) + 0.5;
  const th = 0.22;
  const ox = 0.5; // débord en pignon
  const center = (dir: 1 | -1) => {
    const run = (z1 - zMid) / 2 + 0.25 * Math.cos(slope);
    const z = zMid + dir * run;
    const y = (ridge + eave) / 2 - 0.25 * Math.sin(slope) + (th / 2) / Math.cos(slope);
    return [(x0 + x1) / 2, y, z] as [number, number, number];
  };
  const geo = useMemo(() => worldBox(x1 - x0 + 2 * ox, th, L, 1), [L]);
  return (
    <group>
      {([1, -1] as const).map((dir) => (
        <mesh key={dir} geometry={geo} material={gymMats.roof} position={center(dir)} rotation-x={dir * slope} castShadow receiveShadow />
      ))}
      {/* Faîtière */}
      <mesh material={gymMats.steel} position={[(x0 + x1) / 2, ridge + 0.24, zMid]} castShadow>
        <boxGeometry args={[x1 - x0 + 2 * ox, 0.1, 0.6]} />
      </mesh>
      {/* Chéneaux */}
      {[z1 + 0.42, z0 - 0.42].map((z) => (
        <mesh key={z} material={gymMats.steel} position={[(x0 + x1) / 2, eave - 0.02, z]} castShadow>
          <boxGeometry args={[x1 - x0 + 2 * ox, 0.2, 0.22]} />
        </mesh>
      ))}
    </group>
  );
}

// Charpente : portiques (poteaux + arbalétriers) et pannes
function Structure() {
  const xs = [x0 + t + 0.2, ...FRAME_XS.slice(1, -1), x1 - t - 0.2];
  const zc = [z0 + t + 0.18, z1 - t - 0.18];
  const purlinZ: number[] = [];
  for (const d of [0.4, 2.5, 4.6, 6.7, 8.8, 10.9, 12.4]) purlinZ.push(zMid - d, zMid + d);
  const rafter = (dir: 1 | -1) => {
    const zEnd = dir > 0 ? zc[1] : zc[0];
    const zmid = (zMid + zEnd) / 2;
    const len = Math.abs(zEnd - zMid) / Math.cos(slope);
    return { z: zmid, y: roofY(zmid) - 0.26, len };
  };
  return (
    <group>
      {xs.map((x) => (
        <group key={x}>
          {zc.map((z) => (
            <Block key={z} min={[x - 0.15, 0.06, z - 0.15]} max={[x + 0.15, eave - 0.1, z + 0.15]} material={gymMats.steel} />
          ))}
          {([1, -1] as const).map((dir) => {
            const r = rafter(dir);
            return (
              <mesh key={dir} material={gymMats.steel} position={[x, r.y, r.z]} rotation-x={dir * slope} castShadow>
                <boxGeometry args={[0.22, 0.48, r.len]} />
              </mesh>
            );
          })}
        </group>
      ))}
      {purlinZ.map((z) => (
        <mesh key={z} material={gymMats.steel} position={[(x0 + x1) / 2, roofY(z) - 0.1, z]} rotation-x={(z > zMid ? 1 : -1) * slope}>
          <boxGeometry args={[x1 - x0 - 2 * t, 0.2, 0.12]} />
        </mesh>
      ))}
    </group>
  );
}

function Entrance() {
  const e = GYM.entrance;
  const zc = z1 - t / 2;
  const mullions = [e.x0, e.x0 + 1, (e.x0 + e.x1) / 2, e.x1 - 1, e.x1];
  return (
    <group>
      <Block min={[e.x0, e.h, z1 - t]} max={[e.x1, plinth, z1]} material={gymMats.concrete} />
      <Block min={[e.x0, 0, zc - 0.02]} max={[e.x1, e.h, zc + 0.02]} material={gymMats.glass} cast={false} />
      {mullions.map((x) => (
        <Block key={x} min={[x - 0.05, 0, zc - 0.07]} max={[x + 0.05, e.h, zc + 0.07]} material={gymMats.frame} />
      ))}
      <Block min={[e.x0, 2.45, zc - 0.07]} max={[e.x1, 2.55, zc + 0.07]} material={gymMats.frame} />
      {/* Auvent */}
      <Block min={[e.x0 - 0.8, 3.75, z1]} max={[e.x1 + 0.8, 3.95, z1 + 2.8]} material={gymMats.steel} />
      {[e.x0 - 0.6, e.x1 + 0.6].map((x) => (
        <Block key={x} min={[x - 0.07, 0.06, z1 + 2.5]} max={[x + 0.07, 3.75, z1 + 2.64]} material={gymMats.steel} />
      ))}
    </group>
  );
}

function Annex() {
  const a = GYM.annex;
  const w = 0.25;
  const glassMat = gymMats.glass;
  return (
    <group>
      <Block min={[a.x0, 0, a.z0]} max={[a.x1, a.h, a.z0 + w]} material={gymMats.annex} />
      <Block min={[a.x0, 0, a.z0]} max={[a.x0 + w, a.h, a.z1]} material={gymMats.annex} />
      {/* Façade sud : allège, bandeau vitré, porte */}
      <Block min={[a.x0, 0, a.z1 - w]} max={[a.x0 + 2.4, a.h, a.z1]} material={gymMats.annex} />
      <Block min={[a.x0 + 2.4, 2.3, a.z1 - w]} max={[a.x1, a.h, a.z1]} material={gymMats.annex} />
      <Block min={[a.x0 + 3.6, 0, a.z1 - w]} max={[a.x1, 0.9, a.z1]} material={gymMats.annex} />
      <Block min={[a.x0 + 3.6, 0.9, a.z1 - 0.14]} max={[a.x1, 2.3, a.z1 - 0.1]} material={glassMat} cast={false} />
      <Block min={[a.x0 + 2.45, 0, a.z1 - 0.16]} max={[a.x0 + 3.55, 2.25, a.z1 - 0.08]} material={gymMats.door} />
      {/* Cloison vestiaires / local technique */}
      <Block min={[a.x0 + w, 0, -11.1]} max={[a.x1, 3.0, -10.95]} material={gymMats.annex} />
      {/* Toiture-terrasse avec acrotère */}
      <Block min={[a.x0 - 0.1, a.h, a.z0 - 0.1]} max={[a.x1, a.h + 0.22, a.z1 + 0.1]} material={gymMats.roof} />
      <Block min={[a.x0 - 0.1, a.h + 0.22, a.z1 - 0.05]} max={[a.x1, a.h + 0.55, a.z1 + 0.1]} material={gymMats.annex} />
      <Block min={[a.x0 - 0.1, a.h + 0.22, a.z0 - 0.1]} max={[a.x1, a.h + 0.55, a.z0 + 0.05]} material={gymMats.annex} />
      <Block min={[a.x0 - 0.1, a.h + 0.22, a.z0 - 0.1]} max={[a.x0 + 0.05, a.h + 0.55, a.z1 + 0.1]} material={gymMats.annex} />
    </group>
  );
}

function Doors() {
  return (
    <group>
      {/* Issue de secours, pignon est */}
      <Block min={[x1 - 0.02, 0, -1]} max={[x1 + 0.05, 2.25, 1]} material={gymMats.door} />
      <Block min={[x1 - t - 0.05, 0, -1]} max={[x1 - t + 0.02, 2.25, 1]} material={gymMats.door} />
      {/* Passage vers vestiaires, pignon ouest */}
      <Block min={[x0 + t - 0.02, 0, -12.2]} max={[x0 + t + 0.05, 2.25, -10.6]} material={gymMats.door} />
      {/* Portail de livraison, façade nord */}
      <Block min={[20.4, 0, z0 - 0.05]} max={[23.6, 3.4, z0 + 0.02]} material={gymMats.door} />
    </group>
  );
}

function FacadeSign() {
  const m = useMemo(
    () =>
      clippedMaterial(
        new THREE.MeshStandardMaterial({
          transparent: true,
          map: paintedTexture('enseigne', (ctx, w, h) => {
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#2c3338';
            ctx.font = 'bold 120px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('G Y M N A S E', w / 2, h / 2);
          }, 1024, 160),
        }),
      ),
    [],
  );
  return (
    <mesh material={m} position={[11, 7.05, z1 + 0.012]}>
      <planeGeometry args={[7.2, 1.1]} />
    </mesh>
  );
}

export function GymShell() {
  const e = GYM.entrance;
  return (
    <group>
      {/* Soubassement béton, façade sud (avec entrée) et nord */}
      <Block min={[x0, 0, z1 - t]} max={[e.x0, plinth, z1]} material={gymMats.concrete} />
      <Block min={[e.x1, 0, z1 - t]} max={[x1, plinth, z1]} material={gymMats.concrete} />
      <Block min={[x0, 0, z0]} max={[x1, plinth, z0 + t]} material={gymMats.concrete} />
      <Clerestory zFace={z1} />
      <Clerestory zFace={z0} />
      <GableWall side="ouest" />
      <GableWall side="est" />
      <Entrance />
      <Doors />
      <Structure />
      <Roof />
      <Annex />
      <FacadeSign />
    </group>
  );
}
