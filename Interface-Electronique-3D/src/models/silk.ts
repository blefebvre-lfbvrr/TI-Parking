// Textures de sérigraphie dessinées au canvas (aucune image externe à charger).
// Repère du dessin : x depuis le bord gauche (-X), y depuis le bord arrière (-Z), en mm.
import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

export type Draw = (ctx: CanvasRenderingContext2D, mm: (v: number) => number) => void;

export function silkTexture(key: string, w: number, d: number, draw: Draw, ppm = 14): THREE.CanvasTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  // Limite la taille pour les mobiles
  const scale = Math.min(ppm, 2048 / Math.max(w, d));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(d * scale);
  const ctx = canvas.getContext('2d')!;
  const mm = (v: number) => v * scale;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';
  draw(ctx, mm);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  cache.set(key, tex);
  return tex;
}

export const FONT = '"Inter","Segoe UI","Helvetica Neue",Arial,sans-serif';
export const MONO = '"JetBrains Mono","Consolas","Menlo",monospace';

/** Texte positionné en mm, éventuellement tourné (degrés). */
export function text(
  ctx: CanvasRenderingContext2D,
  mm: (v: number) => number,
  s: string,
  x: number,
  y: number,
  size: number,
  opts: { rot?: number; align?: CanvasTextAlign; color?: string; weight?: number; font?: string } = {},
) {
  ctx.save();
  ctx.translate(mm(x), mm(y));
  if (opts.rot) ctx.rotate((opts.rot * Math.PI) / 180);
  ctx.fillStyle = opts.color ?? 'rgba(255,255,255,0.92)';
  ctx.textAlign = opts.align ?? 'center';
  ctx.font = `${opts.weight ?? 600} ${mm(size)}px ${opts.font ?? FONT}`;
  ctx.fillText(s, 0, 0);
  ctx.restore();
}

export function rect(ctx: CanvasRenderingContext2D, mm: (v: number) => number, x: number, y: number, w: number, h: number, stroke = 'rgba(255,255,255,0.85)', lw = 0.18) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = mm(lw);
  ctx.strokeRect(mm(x), mm(y), mm(w), mm(h));
}

/** Pistes cuivre sous vernis, pour l'aspect du circuit imprimé. */
export function traces(ctx: CanvasRenderingContext2D, mm: (v: number) => number, w: number, d: number, seed: number, color: string, n = 40) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    ctx.lineWidth = mm(0.25 + rnd() * 0.35);
    let x = rnd() * w;
    let y = rnd() * d;
    ctx.beginPath();
    ctx.moveTo(mm(x), mm(y));
    for (let k = 0; k < 3; k++) {
      const len = 3 + rnd() * 14;
      const ang = Math.floor(rnd() * 8) * 45;
      x += Math.cos((ang * Math.PI) / 180) * len;
      y += Math.sin((ang * Math.PI) / 180) * len;
      ctx.lineTo(mm(Math.max(1, Math.min(w - 1, x))), mm(Math.max(1, Math.min(d - 1, y))));
    }
    ctx.stroke();
  }
  // vias
  ctx.fillStyle = color;
  for (let i = 0; i < n / 2; i++) {
    ctx.beginPath();
    ctx.arc(mm(rnd() * w), mm(rnd() * d), mm(0.35), 0, Math.PI * 2);
    ctx.fill();
  }
}
