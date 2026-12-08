// Trajectoires des véhicules : suites de segments droits et d'arcs de cercle
// tangents, échantillonnées tous les 20 cm. Chaque point porte la vitesse
// maximale autorisée ; une passe arrière l'anticipe (freinage avant un virage).

export type P2 = [number, number];

export type Seg =
  | { t: 'line'; a: P2; b: P2; v: number }
  // Arc de centre c et de rayon r, parcouru de l'angle a0 à l'angle a1
  // (point = c + r·(cos a, sin a), dans le plan x-z)
  | { t: 'arc'; c: P2; r: number; a0: number; a1: number; v: number };

export const line = (a: P2, b: P2, v: number): Seg => ({ t: 'line', a, b, v });
export const arc = (c: P2, r: number, a0: number, a1: number, v: number): Seg => ({ t: 'arc', c, r, a0, a1, v });

export interface PathSample {
  x: number;
  z: number;
  dx: number; // direction de parcours (unitaire)
  dz: number;
  v: number; // vitesse autorisée en ce point (anticipée)
}

const STEP = 0.2;

export class Path {
  readonly s: number[] = [];
  readonly x: number[] = [];
  readonly z: number[] = [];
  readonly dx: number[] = [];
  readonly dz: number[] = [];
  readonly v: number[] = [];
  readonly length: number;

  constructor(segs: Seg[], decel = 1.7) {
    let s0 = 0;
    segs.forEach((g, gi) => {
      const len = g.t === 'line' ? Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) : Math.abs(g.a1 - g.a0) * g.r;
      const k = Math.max(1, Math.ceil(len / STEP));
      for (let i = gi === 0 ? 0 : 1; i <= k; i++) {
        const u = i / k;
        let x: number, z: number, dx: number, dz: number;
        if (g.t === 'line') {
          x = g.a[0] + (g.b[0] - g.a[0]) * u;
          z = g.a[1] + (g.b[1] - g.a[1]) * u;
          dx = (g.b[0] - g.a[0]) / (len || 1);
          dz = (g.b[1] - g.a[1]) / (len || 1);
        } else {
          const a = g.a0 + (g.a1 - g.a0) * u;
          const sg = Math.sign(g.a1 - g.a0) || 1;
          x = g.c[0] + g.r * Math.cos(a);
          z = g.c[1] + g.r * Math.sin(a);
          dx = -Math.sin(a) * sg;
          dz = Math.cos(a) * sg;
        }
        this.s.push(s0 + len * u);
        this.x.push(x);
        this.z.push(z);
        this.dx.push(dx);
        this.dz.push(dz);
        this.v.push(g.v);
      }
      s0 += len;
    });
    this.length = s0;
    // Anticipation : on ne peut pas arriver plus vite que ce qu'un freinage doux permet
    for (let i = this.v.length - 2; i >= 0; i--) {
      const ds = this.s[i + 1] - this.s[i];
      this.v[i] = Math.min(this.v[i], Math.sqrt(this.v[i + 1] * this.v[i + 1] + 2 * decel * ds));
    }
  }

  private index(s: number) {
    let lo = 0, hi = this.s.length - 1;
    if (s <= 0) return 0;
    if (s >= this.length) return hi - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.s[mid] <= s) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  at(s: number, out: PathSample): PathSample {
    const i = this.index(s);
    const j = Math.min(i + 1, this.s.length - 1);
    const span = this.s[j] - this.s[i] || 1;
    const u = Math.min(1, Math.max(0, (s - this.s[i]) / span));
    out.x = this.x[i] + (this.x[j] - this.x[i]) * u;
    out.z = this.z[i] + (this.z[j] - this.z[i]) * u;
    const dx = this.dx[i] + (this.dx[j] - this.dx[i]) * u;
    const dz = this.dz[i] + (this.dz[j] - this.dz[i]) * u;
    const n = Math.hypot(dx, dz) || 1;
    out.dx = dx / n;
    out.dz = dz / n;
    out.v = this.v[i] + (this.v[j] - this.v[i]) * u;
    return out;
  }

  // Abscisse du premier point vérifiant une condition (pour placer un point d'arrêt)
  find(pred: (x: number, z: number) => boolean): number {
    for (let i = 0; i < this.s.length; i++) if (pred(this.x[i], this.z[i])) return this.s[i];
    return this.length;
  }
}
