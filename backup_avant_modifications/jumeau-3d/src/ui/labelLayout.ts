import { useEffect } from 'react';

// Gestionnaire de disposition des étiquettes flottantes.
// Toutes les 120 ms :
//  1. les étiquettes sont triées par priorité décroissante ;
//  2. chacune est placée à sa position normale si elle ne touche ni une fenêtre de
//     l'interface (prioritaire) ni une étiquette déjà placée ;
//  3. sinon on essaie de la décaler au-dessus puis au-dessous ;
//  4. si aucune position ne convient, elle est masquée temporairement.

const BLOCKERS = '.topbar, .panel, .sensor-card, .home-intro, .back, .zone-card, .people-ctl';
const MARGIN = 4;

interface R {
  l: number;
  t: number;
  r: number;
  b: number;
}

const hit = (a: R, b: R) => a.l < b.r + MARGIN && a.r > b.l - MARGIN && a.t < b.b + MARGIN && a.b > b.t - MARGIN;

export function useLabelLayout() {
  useEffect(() => {
    const tick = () => {
      const blockers: R[] = [...document.querySelectorAll<HTMLElement>(BLOCKERS)].map((e) => {
        const r = e.getBoundingClientRect();
        return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      });
      const labels = [...document.querySelectorAll<HTMLElement>('.scene-label')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          const dy = parseFloat(el.dataset.dy || '0');
          // rectangle sans le décalage actuel
          return { el, prio: Number(el.dataset.prio || 0), base: { l: r.left, t: r.top - dy, r: r.right, b: r.bottom - dy } };
        })
        .filter((x) => x.base.r - x.base.l > 0);
      labels.sort((a, b) => b.prio - a.prio);
      const placed: R[] = [];
      for (const { el, base } of labels) {
        const h = base.b - base.t;
        let chosen: number | null = null;
        for (const dy of [0, -(h + 8), h + 8]) {
          const c = { l: base.l, t: base.t + dy, r: base.r, b: base.b + dy };
          if (!blockers.some((b) => hit(c, b)) && !placed.some((p) => hit(c, p))) {
            chosen = dy;
            placed.push(c);
            break;
          }
        }
        el.classList.toggle('label-hidden', chosen === null);
        const dy = chosen ?? 0;
        if (el.dataset.dy !== String(dy)) {
          el.dataset.dy = String(dy);
          el.style.setProperty('--dy', dy + 'px');
        }
      }
    };
    const h = window.setInterval(tick, 120);
    return () => window.clearInterval(h);
  }, []);
}
