import { useMemo } from 'react';
import * as THREE from 'three';
import { FRAME_XS, GYM } from '../../config/site';
import { clippedMaterial, paintedTexture, shellMaterial, sportsFloorTexture } from '../materials';
import { Block } from '../site/primitives';

// Aménagement intérieur du gymnase.

const { x0, x1, z0, z1, wall: t, court } = GYM;
const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;

const m = {
  slab: shellMaterial({ color: '#9c9890', roughness: 0.9 }),
  tier: shellMaterial({ color: '#b9b5ad', roughness: 0.85 }),
  seat: shellMaterial({ color: '#4d6a86', roughness: 0.6 }),
  pad: shellMaterial({ color: '#3f5869', roughness: 0.8 }),
  steel: shellMaterial({ color: '#c5cace', roughness: 0.4, metalness: 0.6 }),
  dark: shellMaterial({ color: '#30363b', roughness: 0.5 }),
  bench: shellMaterial({ color: '#a77d55', roughness: 0.7 }),
  cabinet: shellMaterial({ color: '#d5d8da', roughness: 0.5, metalness: 0.3 }),
  net: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#f2f2f2', transparent: true, opacity: 0.6, wireframe: true })),
  antenna: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#c9473b', roughness: 0.5 })),
  light: clippedMaterial(new THREE.MeshStandardMaterial({ color: '#f4f6f8', emissive: '#ffffff', emissiveIntensity: 0.7 })),
};

function SportsFloor() {
  const mat = useMemo(() => clippedMaterial(new THREE.MeshStandardMaterial({ map: sportsFloorTexture(), roughness: 0.55 })), []);
  return (
    <group>
      <Block min={[ix0, 0, iz0]} max={[ix1, 0.06, iz1]} material={m.slab} cast={false} />
      <mesh material={mat} position={[(ix0 + ix1) / 2, 0.062, (iz0 + iz1) / 2]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ix1 - ix0, iz1 - iz0]} />
      </mesh>
    </group>
  );
}

function Bleachers() {
  const xa = -1, xb = 17;
  const front = court.cz - court.wid / 2 - 1.6;
  const depth = 0.75;
  const tiers = [0, 1, 2, 3];
  return (
    <group>
      {tiers.map((k) => {
        const za = front - depth * (k + 1);
        const zb = front - depth * k;
        const h = 0.42 * (k + 1);
        return (
          <group key={k}>
            <Block min={[xa, 0.06, Math.max(iz0, za)]} max={[xb, h, zb]} material={m.tier} />
            <Block min={[xa + 0.2, h, zb - 0.45]} max={[xb - 0.2, h + 0.06, zb - 0.08]} material={m.seat} />
          </group>
        );
      })}
      {/* Main courante en haut de gradins, sur potelets */}
      <Block min={[xa, 2.62, iz0 + 0.12]} max={[xb, 2.68, iz0 + 0.18]} material={m.steel} />
      {[xa, xa + 4.5, xa + 9, xa + 13.5, xb].map((x) => (
        <Block key={x} min={[x - 0.03, 1.68, iz0 + 0.12]} max={[x + 0.03, 2.62, iz0 + 0.18]} material={m.steel} />
      ))}
    </group>
  );
}

// Équipement de volley-ball : poteaux, filet (hauteur 2,43 m), bande blanche,
// antennes au droit des lignes de côté, chaise d'arbitre.
function netTexture() {
  return paintedTexture('filet-volley', (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(28,30,32,0.85)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }, 1024, 108);
}

function VolleyNet() {
  const { cx, cz } = court;
  const top = 2.43;
  const postZ = 4.5 + 1.0; // poteaux à 1 m des lignes de côté
  const netMat = useMemo(
    () =>
      clippedMaterial(
        new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, roughness: 0.8 }),
      ),
    [],
  );
  return (
    <group>
      {[-1, 1].map((k) => (
        <group key={k} position={[cx, 0, cz + k * postZ]}>
          <mesh material={m.dark} position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.02, 20]} />
          </mesh>
          <mesh material={m.steel} position={[0, 1.33, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 2.55, 14]} />
          </mesh>
          {/* Protection de poteau */}
          <mesh material={m.pad} position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 1.8, 14]} />
          </mesh>
        </group>
      ))}
      {/* Nappe du filet (1 m de haut, 9,5 m de large) */}
      <mesh material={netMat} position={[cx, top - 0.5, cz]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[9.5, 1.0]} />
      </mesh>
      <mesh material={m.net} position={[cx, top - 0.035, cz]}>
        <boxGeometry args={[0.02, 0.07, 9.5]} />
      </mesh>
      <mesh material={m.dark} position={[cx, top - 1.0, cz]}>
        <boxGeometry args={[0.015, 0.02, 9.5]} />
      </mesh>
      {/* Câble de tension jusqu'aux poteaux */}
      <mesh material={m.dark} position={[cx, top, cz]}>
        <boxGeometry args={[0.01, 0.01, 2 * postZ]} />
      </mesh>
      {/* Antennes (1,8 m, rayées rouge et blanc), au droit des lignes de côté */}
      {[-1, 1].map((k) => (
        <mesh key={'a' + k} material={m.antenna} position={[cx, top - 1.0 + 0.9 + 0.4, cz + k * 4.5]}>
          <cylinderGeometry args={[0.005, 0.005, 1.8, 6]} />
        </mesh>
      ))}
      {/* Chaise d'arbitre */}
      <group position={[cx, 0.06, cz + postZ + 0.7]}>
        {[-0.3, 0.3].map((dx) =>
          [-0.25, 0.25].map((dz) => (
            <mesh key={`${dx}${dz}`} material={m.steel} position={[dx, 0.75, dz]}>
              <boxGeometry args={[0.04, 1.5, 0.04]} />
            </mesh>
          )),
        )}
        <mesh material={m.bench} position={[0, 1.5, 0]}>
          <boxGeometry args={[0.7, 0.05, 0.6]} />
        </mesh>
        <mesh material={m.steel} position={[0, 1.9, -0.28]}>
          <boxGeometry args={[0.7, 0.8, 0.04]} />
        </mesh>
      </group>
    </group>
  );
}

function Scoreboard() {
  const mat = useMemo(
    () =>
      clippedMaterial(
        new THREE.MeshStandardMaterial({
          emissive: '#ffffff',
          emissiveIntensity: 0.35,
          map: paintedTexture('score', (ctx, w, h) => {
            ctx.fillStyle = '#16191c';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#e8b33a';
            ctx.font = 'bold 64px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('00 : 00', w / 2, 112);
            ctx.fillStyle = '#d6dadd';
            ctx.font = '28px Arial';
            ctx.fillText('LOCAUX          VISITEURS', w / 2, 40);
          }, 512, 160),
        }),
      ),
    [],
  );
  return (
    <group position={[ix1 - 0.06, 3.5, 3]}>
      <mesh material={m.dark}>
        <boxGeometry args={[0.12, 1.1, 3.2]} />
      </mesh>
      <mesh material={mat} position={[-0.065, 0, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[3.0, 0.94]} />
      </mesh>
    </group>
  );
}

function WallPadding() {
  return (
    <group>
      <Block min={[ix0, 0.06, -16]} max={[ix0 + 0.08, 2.0, 6]} material={m.pad} />
      <Block min={[ix1 - 0.08, 0.06, -16]} max={[ix1, 2.0, -1.3]} material={m.pad} />
      <Block min={[ix1 - 0.08, 0.06, 1.3]} max={[ix1, 2.0, 1.6]} material={m.pad} />
      <Block min={[-8, 0.06, iz1 - 0.08]} max={[GYM.entrance.x0 - 0.3, 2.0, iz1]} material={m.pad} />
      <Block min={[GYM.entrance.x1 + 0.3, 0.06, iz1 - 0.08]} max={[24, 2.0, iz1]} material={m.pad} />
    </group>
  );
}

function Lights() {
  const rows = [-12.5, -5, 2.5];
  const bays = FRAME_XS.slice(0, -1).map((x) => x + GYM.bay / 2);
  return (
    <group>
      {rows.map((z) =>
        bays.map((x) => (
          <mesh key={`${x}${z}`} material={m.light} position={[x, 7.05 - Math.abs(z - GYM.zMid) * 0.12, z]}>
            <boxGeometry args={[1.4, 0.07, 0.36]} />
          </mesh>
        )),
      )}
    </group>
  );
}

function AnnexInterior() {
  const a = GYM.annex;
  return (
    <group>
      <Block min={[a.x0 + 0.25, 0, a.z0 + 0.25]} max={[a.x1, 0.05, a.z1 - 0.25]} material={m.slab} cast={false} />
      {/* Vestiaires : bancs */}
      <Block min={[a.x0 + 0.5, 0.05, -10.3]} max={[a.x0 + 0.9, 0.48, -5]} material={m.bench} />
      <Block min={[a.x0 + 3.2, 0.05, -10.3]} max={[a.x0 + 3.6, 0.48, -5]} material={m.bench} />
      {/* Local technique : armoire électrique (Mega + NodeMCU du projet 3) */}
      <Block min={[a.x0 + 0.3, 0.05, -17.6]} max={[a.x0 + 0.9, 2.0, -16.2]} material={m.cabinet} />
      <Block min={[a.x0 + 0.3, 0.05, -15.8]} max={[a.x0 + 0.9, 1.6, -14.8]} material={m.cabinet} />
    </group>
  );
}

export function GymInterior() {
  return (
    <group>
      <SportsFloor />
      <Bleachers />
      <VolleyNet />
      <Scoreboard />
      <WallPadding />
      <Lights />
      <AnnexInterior />
    </group>
  );
}
