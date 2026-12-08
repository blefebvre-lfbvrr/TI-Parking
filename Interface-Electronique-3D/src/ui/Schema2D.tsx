// Schéma électrique 2D, généré à partir de la même source de données que la 3D.
// La Mega et son shield forment un seul bloc ; chaque broche du shield indique
// la broche de la Mega qu'elle rejoint. Les sélections sont partagées avec la 3D.
import { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Download } from 'lucide-react';
import { useUI } from '../state/store';
import { COMPONENT_MAP } from '../data/components';
import { CONNECTIONS } from '../data/connections';
import { pinDef } from '../lib/graph';
import { useVisibility } from '../lib/visibility';
import { cableColor } from '../scene/Cables';
import type { Endpoint } from '../data/types';

type Side = 'left' | 'right' | 'top' | 'bottom';
const W = 1700;
const H = 1000;

/** Centre de chaque bloc dans le schéma (unités SVG). La Mega est au centre. */
const CENTER: Record<string, [number, number]> = {
  mega: [800, 500],
  servo_in: [200, 250],
  servo_out: [200, 420],
  buzzer: [200, 580],
  ultrason: [200, 740],
  charger: [520, 905],
  led_v: [340, 905],
  led_r: [700, 905],
  laser_in: [880, 905],
  ldr_in: [1060, 905],
  laser_out: [1240, 905],
  ldr_out: [1420, 905],
  rc522: [1420, 420],
  keypad: [1420, 660],
  lcd: [430, 110],
  breadboard: [900, 140],
  r1: [790, 40],
  r2: [1010, 40],
  nodemcu: [1290, 140],
  usb_node: [1570, 140],
};
const blockOf = (c: string) => (c === 'shield' ? 'mega' : c);

interface PinSlot {
  key: string;
  e: Endpoint;
  block: string;
  side: Side;
  label: string;
  other: [number, number];
  x: number;
  y: number;
  /** extrémité du trait de broche, où se raccorde le fil */
  ex: number;
  ey: number;
}
interface Block {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pins: PinSlot[];
}

function pinLabel(e: Endpoint) {
  const p = pinDef(e.c, e.p);
  if (e.c === 'shield') {
    if (p?.routesTo && !['5V', 'GND1'].includes(p.routesTo)) return `${p.label} → ${p.routesTo}`;
    return p?.label ?? e.p;
  }
  if (e.c === 'mega') return p?.label && /^\d+$/.test(p.label) ? `D${p.label}` : (p?.label ?? e.p);
  return p?.label ?? e.p;
}

function buildLayout() {
  const slots = new Map<string, PinSlot>();
  for (const c of CONNECTIONS) {
    const ends: [Endpoint, Endpoint][] = [
      [c.from, c.to],
      [c.to, c.from],
    ];
    for (const [e, o] of ends) {
      const key = `${e.c}:${e.p}`;
      if (slots.has(key)) continue;
      const block = blockOf(e.c);
      const [cx, cy] = CENTER[block];
      const other = CENTER[blockOf(o.c)];
      const dx = other[0] - cx;
      const dy = other[1] - cy;
      let side: Side = Math.abs(dx) * (block === 'mega' ? 0.6 : 1) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'bottom' : 'top';
      if (block === 'breadboard' && e.p.startsWith('gnd')) side = 'bottom';
      if (block !== 'mega' && cy > 800) side = 'top';
      if (block === 'r1' || block === 'r2') side = 'bottom';
      if (block !== 'mega' && cx < 300) side = 'right';
      if (block !== 'mega' && cx > 1350 && cy > 300 && cy < 800) side = 'left';
      slots.set(key, { key, e, block, side, label: pinLabel(e), other, x: 0, y: 0, ex: 0, ey: 0 });
    }
  }
  const blocks = new Map<string, Block>();
  for (const id of Object.keys(CENTER)) {
    const pins = [...slots.values()].filter((s) => s.block === id);
    const bySide = (sd: Side) => pins.filter((p) => p.side === sd);
    const vertical = Math.max(bySide('left').length, bySide('right').length);
    const horizontal = Math.max(bySide('top').length, bySide('bottom').length);
    const isMega = id === 'mega';
    const step = isMega ? 19 : 22;
    const hstep = isMega ? 38 : 60;
    const w = Math.max(isMega ? 560 : horizontal ? 150 : 230, horizontal * hstep + 30);
    const h = Math.max(isMega ? 460 : 60, vertical * step + 34);
    const [cx, cy] = CENTER[id];
    const b: Block = { id, x: cx - w / 2, y: cy - h / 2, w, h, pins };
    // Ordonne les broches de chaque côté selon la position de l'autre extrémité
    (['left', 'right'] as Side[]).forEach((sd) => {
      const list = bySide(sd).sort((a, b2) => a.other[1] - b2.other[1] || a.label.localeCompare(b2.label));
      const y0 = cy - ((list.length - 1) * step) / 2;
      list.forEach((p, i) => {
        p.x = sd === 'left' ? b.x : b.x + w;
        p.y = y0 + i * step;
        p.ex = p.x + (sd === 'left' ? -16 : 16);
        p.ey = p.y;
      });
    });
    (['top', 'bottom'] as Side[]).forEach((sd) => {
      const list = bySide(sd).sort((a, b2) => a.other[0] - b2.other[0] || a.label.localeCompare(b2.label));
      const x0 = cx - ((list.length - 1) * hstep) / 2;
      list.forEach((p, i) => {
        p.x = x0 + i * hstep;
        p.y = sd === 'top' ? b.y : b.y + h;
        p.ex = p.x;
        p.ey = p.y + (sd === 'top' ? -16 : 16);
      });
    });
    blocks.set(id, b);
  }
  return { slots, blocks };
}

/** Place le nom du bloc à l'opposé de ses broches pour éviter les chevauchements. */
function titlePos(b: Block): { x: number; y: number; textAnchor: 'start' | 'middle' | 'end' } {
  if (b.id === 'mega') return { x: b.x + b.w / 2, y: b.y + b.h / 2, textAnchor: 'middle' };
  const sides = new Set(b.pins.map((p) => p.side));
  if (sides.size === 1 && sides.has('right')) return { x: b.x + 10, y: b.y + b.h / 2 + 5, textAnchor: 'start' };
  if (sides.size === 1 && sides.has('left')) return { x: b.x + b.w - 10, y: b.y + b.h / 2 + 5, textAnchor: 'end' };
  if (sides.size === 1 && sides.has('top')) return { x: b.x + b.w / 2, y: b.y + b.h - 12, textAnchor: 'middle' };
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 + 5, textAnchor: 'middle' };
}

const NORMAL: Record<Side, [number, number]> = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

export function Schema2D() {
  const { slots, blocks } = useMemo(buildLayout, []);
  const vis = useVisibility();
  const selection = useUI((s) => s.selection);
  const hover = useUI((s) => s.hover);
  const physical = useUI((s) => s.physicalColors);
  const select = useUI((s) => s.select);
  const set = useUI((s) => s.set);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const toSvg = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const s = Math.min(r.width / W, r.height / H);
    const ox = (r.width - W * s) / 2;
    const oy = (r.height - H * s) / 2;
    return { x: (clientX - r.left - ox) / s, y: (clientY - r.top - oy) / s, s };
  };
  const zoom = (f: number, cx = W / 2, cy = H / 2) =>
    setView((v) => {
      const k = Math.min(6, Math.max(0.5, v.k * f));
      const r = k / v.k;
      return { k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r };
    });

  const exportSvg = () => {
    const src = svgRef.current!.outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const blob = new Blob([src], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'schema_cablage_parking_G1.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const selPin = selection?.type === 'pin' ? `${selection.c}:${selection.p}` : null;
  const selConn = selection?.type === 'connection' ? selection.id : null;
  const hovConn = hover?.type === 'connection' ? hover.id : null;

  return (
    <div className="schema">
      <div className="zoom">
        <button className="icon-btn" title="Zoom avant" onClick={() => zoom(1.25)}>
          <ZoomIn size={16} />
        </button>
        <button className="icon-btn" title="Zoom arrière" onClick={() => zoom(0.8)}>
          <ZoomOut size={16} />
        </button>
        <button className="icon-btn" title="Ajuster" onClick={() => setView({ x: 0, y: 0, k: 1 })}>
          <Maximize2 size={16} />
        </button>
        <button className="icon-btn" title="Télécharger le schéma (SVG)" onClick={exportSvg}>
          <Download size={16} />
        </button>
      </div>
      <div className="hint">Molette : zoom · glisser : déplacer · clic : sélectionner (synchronisé avec la 3D)</div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        onWheel={(e) => {
          const p = toSvg(e.clientX, e.clientY);
          zoom(e.deltaY < 0 ? 1.15 : 0.87, p.x, p.y);
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const s = toSvg(0, 0).s;
          const dx = (e.clientX - d.x) / s;
          const dy = (e.clientY - d.y) / s;
          if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
          if (d.moved) setView((v) => ({ ...v, x: d.vx + dx, y: d.vy + dy }));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (d && !d.moved && e.target === svgRef.current) select(null);
        }}
        onPointerLeave={() => (drag.current = null)}
      >
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#16202f" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x={-2000} y={-2000} width={6000} height={6000} fill="url(#grid)" pointerEvents="none" />
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {/* fils */}
          {CONNECTIONS.map((c) => {
            const a = slots.get(`${c.from.c}:${c.from.p}`)!;
            const b = slots.get(`${c.to.c}:${c.to.p}`)!;
            const v = vis.conn.get(c.id)!;
            const ca = vis.comp.get(c.from.c)!;
            const cb = vis.comp.get(c.to.c)!;
            const shown = ca.visible && cb.visible && (v.visible || c.cable === 'insertion');
            if (!shown) return null;
            const na = NORMAL[a.side];
            const nb = NORMAL[b.side];
            const dist = Math.hypot(a.ex - b.ex, a.ey - b.ey);
            const k = Math.min(160, 30 + dist * 0.35);
            const d = `M${a.x},${a.y} L${a.ex},${a.ey} C${a.ex + na[0] * k},${a.ey + na[1] * k} ${b.ex + nb[0] * k},${b.ey + nb[1] * k} ${b.ex},${b.ey} L${b.x},${b.y}`;
            const hl = selConn === c.id || hovConn === c.id || v.active;
            const op = c.cable === 'insertion' ? 0.5 : v.opacity;
            const col = cableColor(c, physical);
            return (
              <g key={c.id} opacity={op} style={{ cursor: 'pointer' }}>
                <path d={d} fill="none" stroke="transparent" strokeWidth={10} onClick={() => select({ type: 'connection', id: c.id })}
                  onPointerEnter={(e) => set({ hover: { type: 'connection', id: c.id, x: e.clientX, y: e.clientY } })}
                  onPointerLeave={() => set({ hover: null })} />
                <path
                  d={d}
                  fill="none"
                  stroke={c.signal === 'gnd' ? '#6b7280' : col}
                  strokeWidth={hl ? 3.4 : 1.8}
                  strokeDasharray={c.status === 'a_verifier' ? '6 4' : c.cable === 'insertion' ? '2 3' : undefined}
                  pointerEvents="none"
                />
              </g>
            );
          })}
          {/* blocs */}
          {[...blocks.values()].map((b) => {
            const comp = COMPONENT_MAP.get(b.id)!;
            const cv = vis.comp.get(b.id)!;
            if (!cv.visible) return null;
            const isSel = selection?.type === 'component' && (selection.id === b.id || (b.id === 'mega' && selection.id === 'shield'));
            const title = b.id === 'mega' ? 'Arduino Mega 2560 + shield Grove' : comp.short;
            return (
              <g key={b.id} opacity={Math.max(cv.opacity, 0.25)}>
                <rect
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx={8}
                  fill={b.id === 'mega' ? '#0f2a33' : '#141c2b'}
                  stroke={isSel ? '#38bdf8' : '#2e3d5a'}
                  strokeWidth={isSel ? 2.5 : 1.2}
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    select({ type: 'component', id: b.id });
                    useUI.getState().focus(b.id);
                  }}
                />
                <text {...titlePos(b)} fill="#e2e8f0" fontSize={b.id === 'mega' ? 24 : 15} fontWeight={600} pointerEvents="none">
                  {title}
                </text>
                {b.id === 'mega' && (
                  <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 22} textAnchor="middle" fill="#8b9ab3" fontSize={15} pointerEvents="none">
                    broches du shield → broche de la Mega
                  </text>
                )}
                {b.pins.map((p) => {
                  const sel = selPin === p.key || (selection?.type === 'pin' && selection.c === 'mega' && p.e.c === 'shield' && pinDef('shield', p.e.p)?.routesTo === selection.p);
                  const anchor = p.side === 'left' ? 'start' : p.side === 'right' ? 'end' : 'middle';
                  const tx = p.side === 'left' ? p.x + 5 : p.side === 'right' ? p.x - 5 : p.x;
                  const megaV = b.id === 'mega' && (p.side === 'top' || p.side === 'bottom');
                  const ty = megaV ? (p.side === 'top' ? p.y + 5 : p.y - 5) : p.side === 'top' ? p.y + 13 : p.side === 'bottom' ? p.y - 6 : p.y + 4;
                  const tx2 = megaV ? p.x + 4 : tx;
                  const vertical = p.side === 'top' || p.side === 'bottom';
                  return (
                    <g
                      key={p.key}
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        select({ type: 'pin', c: p.e.c, p: p.e.p });
                      }}
                      onPointerEnter={(e) => set({ hover: { type: 'pin', c: p.e.c, p: p.e.p, x: e.clientX, y: e.clientY } })}
                      onPointerLeave={() => set({ hover: null })}
                    >
                      <line x1={p.x} y1={p.y} x2={p.ex} y2={p.ey} stroke={sel ? '#fff' : '#94a3b8'} strokeWidth={sel ? 2.5 : 1.4} />
                      <circle cx={p.ex} cy={p.ey} r={sel ? 4 : 2.6} fill={sel ? '#fff' : '#cbd5e1'} />
                      <text
                        x={tx2}
                        y={ty}
                        textAnchor={vertical && b.id === 'mega' ? (p.side === 'top' ? 'end' : 'start') : anchor}
                        fill={sel ? '#fff' : '#a9b6cb'}
                        fontSize={b.id === 'mega' ? 12.5 : 12.5}
                        fontFamily="ui-monospace, Consolas, monospace"
                        transform={megaV ? `rotate(-90 ${tx2} ${ty})` : undefined}
                      >
                        {vertical && b.id !== 'mega' ? p.label.replace(/\s*\(.*\)$/, '') : p.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
          <text x={20} y={H - 12} fill="#5f6f8a" fontSize={15}>
            Trait plein : branchement confirmé ou déduit · tirets : à vérifier · pointillés : insertion dans la breadboard · couleurs conventionnelles
          </text>
        </g>
      </svg>
    </div>
  );
}
