import * as THREE from 'three';
import { GYM } from '../config/site';

// ---------------------------------------------------------------------------
// Textures générées dans le navigateur (aucun fichier image à charger) :
// la scène reste légère et fonctionne sans Internet.
// ---------------------------------------------------------------------------
const texCache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function finish(c: HTMLCanvasElement, repeat: [number, number] = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function noise(key: string, base: [number, number, number], amp: number, size = 256, speckle = 0) {
  if (texCache.has(key)) return texCache.get(key)!;
  const [c, ctx] = canvas(size, size);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    let n = (Math.random() - 0.5) * amp;
    if (speckle && Math.random() < speckle) n += (Math.random() - 0.3) * amp * 3;
    img.data[i * 4] = base[0] + n;
    img.data[i * 4 + 1] = base[1] + n;
    img.data[i * 4 + 2] = base[2] + n;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = finish(c);
  texCache.set(key, t);
  return t;
}

export const tex = {
  asphalt: () => noise('asphalt', [92, 95, 98], 22, 256, 0.04),
  concrete: () => noise('concrete', [204, 202, 197], 7, 128, 0.01),
  grass: () => {
    if (texCache.has('grass')) return texCache.get('grass')!;
    const [c, ctx] = canvas(256, 256);
    const img = ctx.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const n = (Math.random() - 0.5) * 34;
      img.data[i * 4] = 126 + n * 0.7;
      img.data[i * 4 + 1] = 136 + n;
      img.data[i * 4 + 2] = 108 + n * 0.6;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = finish(c);
    texCache.set('grass', t);
    return t;
  },
  pavers: () => {
    if (texCache.has('pavers')) return texCache.get('pavers')!;
    const [c, ctx] = canvas(256, 256);
    ctx.fillStyle = '#c9c4b8';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 4; x++) {
        const v = 190 + Math.random() * 22;
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        const off = y % 2 ? 32 : 0;
        ctx.fillRect(x * 64 + off + 1, y * 32 + 1, 62, 30);
        ctx.fillRect(x * 64 + off - 255, y * 32 + 1, 62, 30);
      }
    const t = finish(c);
    texCache.set('pavers', t);
    return t;
  },
  // Bardage métallique nervuré (nervures verticales)
  ribbed: () => {
    if (texCache.has('ribbed')) return texCache.get('ribbed')!;
    const [c, ctx] = canvas(64, 64);
    for (let x = 0; x < 64; x++) {
      const k = x % 16;
      const v = k < 2 ? 150 : k < 4 ? 205 : 182;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, 64);
    }
    const t = finish(c);
    texCache.set('ribbed', t);
    return t;
  },
  // Lisse de barrière : bandes rouges et blanches
  stripes: () => {
    if (texCache.has('stripes')) return texCache.get('stripes')!;
    const [c, ctx] = canvas(256, 16);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#f2f2ee' : '#b83a33';
      ctx.fillRect(i * 32, 0, 32, 16);
    }
    const t = finish(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    texCache.set('stripes', t);
    return t;
  },
};

// Texte ou pictogramme peint au sol
export function paintedTexture(key: string, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 256) {
  if (texCache.has(key)) return texCache.get(key)!;
  const [c, ctx] = canvas(w, h);
  draw(ctx, w, h);
  const t = finish(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  texCache.set(key, t);
  return t;
}

export function wheelchairTexture() {
  return paintedTexture('pmr', (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#f4f4f0';
    ctx.fillStyle = '#f4f4f0';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 52, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(120, 84);
    ctx.lineTo(112, 150);
    ctx.lineTo(170, 150);
    ctx.lineTo(192, 204);
    ctx.moveTo(116, 116);
    ctx.lineTo(160, 116);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(116, 168, 46, Math.PI * 0.62, Math.PI * 1.85);
    ctx.stroke();
  });
}

export function groundLabelTexture(text: string) {
  return paintedTexture('label-' + text, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(244,244,240,0.92)';
    ctx.font = 'bold 120px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  }, 512, 192);
}

export function arrowTexture() {
  return paintedTexture('arrow', (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(244,244,240,0.9)';
    ctx.beginPath();
    ctx.moveTo(w / 2, 10);
    ctx.lineTo(w - 40, 110);
    ctx.lineTo(w / 2 + 28, 110);
    ctx.lineTo(w / 2 + 28, h - 10);
    ctx.lineTo(w / 2 - 28, h - 10);
    ctx.lineTo(w / 2 - 28, 110);
    ctx.lineTo(40, 110);
    ctx.closePath();
    ctx.fill();
  }, 256, 512);
}

// Sol sportif : terrain de volley-ball réglementaire (18 × 9 m) et sa zone libre,
// sur un sol polyuréthane. Aucun autre marquage.
export function sportsFloorTexture() {
  const inner = { x0: GYM.x0 + GYM.wall, x1: GYM.x1 - GYM.wall, z0: GYM.z0 + GYM.wall, z1: GYM.z1 - GYM.wall };
  const W = inner.x1 - inner.x0;
  const H = inner.z1 - inner.z0;
  const pw = 2048;
  const ph = Math.round((pw * H) / W);
  const s = pw / W;
  return paintedTexture('sportsfloor-volley', (ctx) => {
    const X = (x: number) => (x - inner.x0) * s;
    const Z = (z: number) => (z - inner.z0) * s;
    const { cx, cz } = GYM.court;
    const L = 18, w = 9, free = 3;
    const x0 = cx - L / 2, x1 = cx + L / 2, z0 = cz - w / 2, z1 = cz + w / 2;
    // Fond de salle
    ctx.fillStyle = '#5c7482';
    ctx.fillRect(0, 0, pw, ph);
    // Zone libre (3 m autour du terrain)
    ctx.fillStyle = '#3f6a7e';
    ctx.fillRect(X(x0 - free), Z(z0 - free), (L + 2 * free) * s, (w + 2 * free) * s);
    // Aire de jeu
    ctx.fillStyle = '#bd7d4f';
    ctx.fillRect(X(x0), Z(z0), L * s, w * s);
    // Légère texture du revêtement coulé
    for (let i = 0; i < 9000; i++) {
      const v = Math.random() * 20 - 10;
      ctx.fillStyle = `rgba(${128 + v},${128 + v},${128 + v},0.05)`;
      ctx.fillRect(Math.random() * pw, Math.random() * ph, 3, 3);
    }
    // Lignes (5 cm, blanches, comprises dans l'aire de jeu)
    const lw = 0.05 * s;
    ctx.fillStyle = '#f3f1ea';
    const hline = (xa: number, xb: number, z: number) => ctx.fillRect(X(xa), Z(z) - lw / 2, (xb - xa) * s, lw);
    const vline = (x: number, za: number, zb: number) => ctx.fillRect(X(x) - lw / 2, Z(za), lw, (zb - za) * s);
    hline(x0, x1, z0 + 0.025);
    hline(x0, x1, z1 - 0.025);
    vline(x0 + 0.025, z0, z1);
    vline(x1 - 0.025, z0, z1);
    vline(cx, z0, z1); // ligne centrale (sous le filet)
    for (const d of [-3, 3]) {
      vline(cx + d, z0, z1); // lignes d'attaque à 3 m
      // prolongements pointillés des lignes d'attaque (5 tirets de 15 cm)
      for (let k = 0; k < 5; k++) {
        const o = 0.2 + k * 0.35;
        vline(cx + d, z0 - o - 0.15, z0 - o);
        vline(cx + d, z1 + o, z1 + o + 0.15);
      }
    }
    // Repères de zone de service (15 cm, 20 cm derrière les lignes de fond)
    for (const xe of [x0 - 0.2 - 0.15, x1 + 0.2]) {
      ctx.fillRect(X(xe), Z(z0 + 0.025) - lw / 2, 0.15 * s, lw);
      ctx.fillRect(X(xe), Z(z1 - 0.025) - lw / 2, 0.15 * s, lw);
    }
  }, pw, ph);
}

// ---------------------------------------------------------------------------
// Plan de coupe architectural partagé par tous les éléments du gymnase.
// Tout ce qui est au-dessus de cutPlane.constant (en m) est retiré.
// ---------------------------------------------------------------------------
export const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);

// Matériau d'enveloppe « coupable » : les faces arrière, visibles uniquement là où
// le plan tranche un volume plein, sont peintes en gris foncé (poché de coupe).
export function shellMaterial(params: THREE.MeshStandardMaterialParameters) {
  const m = new THREE.MeshStandardMaterial({
    ...params,
    side: THREE.DoubleSide,
    clippingPlanes: [cutPlane],
    clipShadows: true,
  });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n if (!gl_FrontFacing) gl_FragColor = vec4(0.20, 0.22, 0.24, 1.0);',
    );
  };
  m.customProgramCacheKey = () => 'shell-poche';
  return m;
}

// Matériau découpé sans poché (vitrages, éléments fins)
export function clippedMaterial<T extends THREE.Material>(m: T): T {
  m.clippingPlanes = [cutPlane];
  m.clipShadows = true;
  return m;
}
