// NodeMCU, breadboard, résistances, lecteur RC522.
import { useMemo } from 'react';
import * as THREE from 'three';
import { nodePins, NODE, BB, PITCH, RC522, rc522Pins } from '../data/pins';
import { Pcb, MalePins, Chip, Smd, SmdLed, Button, MicroUsb, Crystal, SoftShadow, MAT, GEO } from './parts';
import { silkTexture, text, rect, traces, MONO } from './silk';

// ------------------------------------------------------------------ NodeMCU
export function NodeMcuModel() {
  const tex = useMemo(
    () =>
      silkTexture('nodemcu', NODE.w, NODE.d, (ctx, mm) => {
        traces(ctx, mm, NODE.w, NODE.d, 11, 'rgba(255,255,255,0.08)', 30);
        const W = 'rgba(255,255,255,0.92)';
        for (const p of nodePins) {
          if (p.kind !== 'male') continue;
          const xc = p.pos[0] + NODE.w / 2;
          const yc = p.pos[2] + NODE.d / 2;
          const top = yc < NODE.d / 2;
          text(ctx, mm, p.label, xc, top ? yc + 2.4 + p.label.length * 0.28 : yc - 2.4 - p.label.length * 0.28, 0.9, { rot: 90, color: W });
          ctx.beginPath();
          ctx.arc(mm(xc), mm(yc), mm(0.95), 0, Math.PI * 2);
          ctx.fillStyle = '#c9ccd1';
          ctx.fill();
        }
        text(ctx, mm, 'NodeMCU V1.0', 33, 10.5, 2, { color: W, weight: 800 });
        text(ctx, mm, 'ESP8266 · ESP-12E', 33, 13.4, 1.15, { color: W });
        text(ctx, mm, 'FLASH', 43, 6.1, 0.9, { color: W });
        text(ctx, mm, 'RST', 43, 20, 0.9, { color: W });
        text(ctx, mm, 'CP2102', 36.5, 17.6, 0.8, { color: 'rgba(255,255,255,0.6)' });
      }),
    [],
  );
  const pinPos = useMemo(() => nodePins.filter((p) => p.kind === 'male').map((p) => [p.pos[0], 0, p.pos[2]] as [number, number, number]), []);
  const esp = useMemo(
    () =>
      silkTexture('esp12', 15, 24, (ctx, mm) => {
        ctx.fillStyle = 'rgba(0,0,0,0)';
        text(ctx, mm, 'ESP8266MOD', 7.5, 6, 1.5, { color: '#2a2d33', weight: 800, font: MONO });
        text(ctx, mm, 'AI-THINKER', 7.5, 9, 1.1, { color: '#2a2d33', weight: 700 });
        text(ctx, mm, 'ISM 2.4GHz', 7.5, 12, 1, { color: '#2a2d33' });
        text(ctx, mm, 'PA +25dBm', 7.5, 14, 1, { color: '#2a2d33' });
        text(ctx, mm, '802.11b/g/n', 7.5, 16, 1, { color: '#2a2d33' });
        ctx.strokeStyle = '#2a2d33';
        ctx.lineWidth = mm(0.15);
        ctx.strokeRect(mm(1), mm(3.5), mm(13), mm(15));
      }, 24),
    [],
  );
  return (
    <group>
      <SoftShadow w={NODE.w} d={NODE.d} y={-NODE.pinLen - 0.1} />
      <Pcb w={NODE.w} d={NODE.d} color="#1c1d21" texture={tex} holes={[[-NODE.w / 2 + 2.2, -NODE.d / 2 + 2.2, 1.5], [-NODE.w / 2 + 2.2, NODE.d / 2 - 2.2, 1.5], [NODE.w / 2 - 2.2, -NODE.d / 2 + 2.2, 1.5], [NODE.w / 2 - 2.2, NODE.d / 2 - 2.2, 1.5]]} />
      <MalePins positions={pinPos} length={NODE.pinLen} base={0} down />
      {/* Module ESP-12E : PCB bleu-noir, antenne imprimée, capot métallique */}
      <group position={[-NODE.w / 2 + 12, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.5, 0]} scale={[16, 1, 24]} geometry={GEO.box}>
          <meshStandardMaterial color="#13161c" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.95, 2.8]} scale={[12.2, 1.9, 15]} geometry={GEO.box} material={MAT.steel} castShadow />
        <mesh position={[0, 2.92, 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12, 15]} />
          <meshStandardMaterial map={esp} transparent roughness={0.3} metalness={0.6} depthWrite={false} />
        </mesh>
        <Antenna />
        <SmdLed position={[-5.2, 1.3, -4.5]} color="#3b82f6" />
      </group>
      <group position={[0, 1.6, 0]}>
        <Chip w={5} d={5} t={0.9} position={[10.5, 0, 1]} label="CP2102" />
        <Chip w={6.5} d={3.5} t={1.6} position={[2, 0, -6]} label="1117" sub="3.3" legs={3} />
        <MicroUsb position={[NODE.w / 2 - 2.6, 0, 0]} rot={0} />
        <Button position={[NODE.w / 2 - 6, 0, -9]} w={3.5} d={3} color="#222" />
        <Button position={[NODE.w / 2 - 6, 0, 9]} w={3.5} d={3} color="#222" />
        <Smd
          items={[
            [5, 4, 90, 'r'],
            [5, 7, 90, 'c'],
            [-1, 6, 0, 'c'],
            [15, -4, 0, 'r'],
            [15, 5, 0, 'c'],
            [7, -2, 0, 'r'],
            [-3, -2, 90, 'c'],
          ]}
          y={0}
        />
      </group>
    </group>
  );
}

function Antenna() {
  // Méandre de l'antenne imprimée, côté extérieur du module
  const pts = useMemo(() => {
    const p: [number, number][] = [];
    let x = -6;
    for (let i = 0; i < 6; i++) {
      p.push([x, -11], [x, -7.5], [x + 1, -7.5], [x + 1, -11]);
      x += 2;
    }
    return p;
  }, []);
  return (
    <group position={[0, 1.02, 0]}>
      {pts.slice(0, -1).map((a, i) => {
        const b = pts[i + 1];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return (
          <mesh key={i} position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]} scale={[len + 0.3, 0.05, 0.3]} geometry={GEO.box} material={MAT.gold} />
        );
      })}
    </group>
  );
}

// ------------------------------------------------------------------ Breadboard
export function BreadboardModel() {
  const tex = useMemo(
    () =>
      silkTexture('bb', BB.w, BB.d, (ctx, mm) => {
        ctx.fillStyle = '#f4f3ee';
        ctx.fillRect(0, 0, mm(BB.w), mm(BB.d));
        // rainure centrale
        ctx.fillStyle = '#d9d7cf';
        ctx.fillRect(0, mm(BB.d / 2 - 1.3), mm(BB.w), mm(2.6));
        const hole = (x: number, y: number) => {
          ctx.fillStyle = '#2a2a2a';
          ctx.fillRect(mm(x - 0.55), mm(y - 0.55), mm(1.1), mm(1.1));
        };
        const x0 = BB.w / 2 - ((BB.cols - 1) * PITCH) / 2;
        for (let c = 0; c < BB.cols; c++) {
          const x = x0 + c * PITCH;
          for (let r = 0; r < 5; r++) {
            hole(x, BB.d / 2 + 3.81 + r * PITCH);
            hole(x, BB.d / 2 - 3.81 - r * PITCH);
          }
          if (c % 6 !== 5) {
            for (const z of [-22.3, -19.76, 19.76, 22.3]) hole(x, BB.d / 2 + z);
          }
          if (c % 5 === 0 || c === 9 || c === 14) text(ctx, mm, String(c + 1), x, BB.d / 2 + 17.2, 1.2, { color: '#666' });
        }
        'abcde'.split('').forEach((l, i) => text(ctx, mm, l, 2.2, BB.d / 2 + 3.81 + (4 - i) * PITCH, 1.2, { color: '#666' }));
        'fghij'.split('').forEach((l, i) => text(ctx, mm, l, 2.2, BB.d / 2 - 3.81 - i * PITCH, 1.2, { color: '#666' }));
        // rails
        for (const [z, c] of [
          [-24, '#d33'],
          [-18.1, '#36c'],
          [18.1, '#d33'],
          [24, '#36c'],
        ] as const) {
          ctx.fillStyle = c;
          ctx.fillRect(mm(4), mm(BB.d / 2 + z - 0.2), mm(BB.w - 8), mm(0.4));
        }
        text(ctx, mm, '+', 2.4, BB.d / 2 + 19.76, 1.8, { color: '#d33' });
        text(ctx, mm, '−', 2.4, BB.d / 2 + 22.3, 1.8, { color: '#36c' });
        text(ctx, mm, '−', 2.4, BB.d / 2 - 22.3, 1.8, { color: '#36c' });
        text(ctx, mm, '+', 2.4, BB.d / 2 - 19.76, 1.8, { color: '#d33' });
      }, 16),
    [],
  );
  return (
    <group>
      <SoftShadow w={BB.w} d={BB.d} />
      <mesh position={[0, BB.h / 2, 0]} scale={[BB.w, BB.h, BB.d]} geometry={GEO.box} castShadow>
        <meshStandardMaterial color="#efeee8" roughness={0.75} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, BB.h + 0.01, 0]}>
        <planeGeometry args={[BB.w, BB.d]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ Résistance traversante
const BANDS: Record<string, string> = {
  noir: '#111',
  marron: '#6b3a1e',
  rouge: '#c81e1e',
  or: '#c9a23a',
};
export function ResistorModel({ span, bands }: { span: number; bands: string[] }) {
  const body = 6.3;
  const r = 1.2;
  const lift = 3.2;
  return (
    <group>
      {/* pattes coudées qui plongent dans les trous */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (span / 2), lift / 2 - 1.5, 0]} scale={[0.25, lift + 3, 0.25]} geometry={GEO.cyl} material={MAT.tin} />
          <mesh position={[s * (span / 2 + body / 2) / 2, lift, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.25, span / 2 - body / 2 + 0.3, 0.25]} geometry={GEO.cyl} material={MAT.tin} />
        </group>
      ))}
      <mesh position={[0, lift, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[r, body - 2 * r, 6, 16]} />
        <meshStandardMaterial color="#d8c49a" roughness={0.6} />
      </mesh>
      {bands.map((b, i) => (
        <mesh key={i} position={[-body / 2 + 1.25 + i * (i === 3 ? 1.35 : 1.05), lift, 0]} rotation={[0, 0, Math.PI / 2]} scale={[r + 0.04, 0.55, r + 0.04]} geometry={GEO.cyl}>
          <meshStandardMaterial color={BANDS[b] ?? b} roughness={0.5} metalness={b === 'or' ? 0.8 : 0} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ RC522
export function Rc522Model() {
  const tex = useMemo(
    () =>
      silkTexture('rc522', RC522.w, RC522.d, (ctx, mm) => {
        // antenne : spires de cuivre
        ctx.strokeStyle = 'rgba(205,160,95,0.95)';
        for (let i = 0; i < 4; i++) {
          ctx.lineWidth = mm(0.6);
          const m = 3 + i * 1.6;
          ctx.beginPath();
          ctx.roundRect(mm(18 + m), mm(m), mm(RC522.w - 18 - 2 * m - 1), mm(RC522.d - 2 * m), mm(3));
          ctx.stroke();
        }
        const W = 'rgba(255,255,255,0.93)';
        for (const p of rc522Pins) {
          const xc = p.pos[0] + RC522.w / 2;
          const yc = p.pos[2] + RC522.d / 2;
          text(ctx, mm, p.label, xc + 2.6, yc, 1.2, { color: W, align: 'left' });
        }
        text(ctx, mm, 'RFID-RC522', 37, RC522.d / 2, 2.4, { color: W, weight: 800 });
        rect(ctx, mm, 1, 8, 3.2, RC522.d - 16);
      }),
    [],
  );
  const pinPos = useMemo(() => rc522Pins.map((p) => [p.pos[0], 0, p.pos[2]] as [number, number, number]), []);
  return (
    <group>
      <SoftShadow w={RC522.w} d={RC522.d} />
      <Pcb
        w={RC522.w}
        d={RC522.d}
        color="#1f4fb8"
        texture={tex}
        holes={[
          [-RC522.w / 2 + 7.2, -RC522.d / 2 + 3.6, 1.6],
          [-RC522.w / 2 + 7.2, RC522.d / 2 - 3.6, 1.6],
          [RC522.w / 2 - 3.6, -RC522.d / 2 + 3.6, 1.6],
          [RC522.w / 2 - 3.6, RC522.d / 2 - 3.6, 1.6],
        ]}
      />
      <MalePins positions={pinPos} />
      <group position={[0, 1.6, 0]}>
        <Chip w={5} d={5} t={0.9} position={[-RC522.w / 2 + 13, 0, 3]} rot={45} label="MFRC522" sub="NXP" />
        <Crystal position={[-RC522.w / 2 + 12, 0, -9]} len={8} />
        <Smd
          items={[
            [-RC522.w / 2 + 8, 9, 90, 'c'],
            [-RC522.w / 2 + 10, 12, 0, 'r'],
            [-RC522.w / 2 + 16, 12, 0, 'l'],
            [-RC522.w / 2 + 16, -3, 90, 'c'],
            [-RC522.w / 2 + 18, 8, 90, 'c'],
            [-RC522.w / 2 + 8, -13, 0, 'r'],
          ]}
          y={0}
        />
      </group>
    </group>
  );
}

export const SharedGeo = { box: GEO.box, v: new THREE.Vector3() };
