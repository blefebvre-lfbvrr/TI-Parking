// Requêtes sur la source de données : connexions d'un composant, d'une broche…
import { CONNECTIONS, familyOf } from '../data/connections';
import { COMPONENT_MAP } from '../data/components';
import type { ConnectionDef, PinDef, Endpoint } from '../data/types';

export function pinDef(c: string, p: string): PinDef | undefined {
  return COMPONENT_MAP.get(c)?.pins.find((x) => x.id === p);
}

export function connectionsOfComponent(id: string): ConnectionDef[] {
  return CONNECTIONS.filter((c) => c.from.c === id || c.to.c === id);
}

/** Composants directement reliés (le shield et la breadboard sont traversés). */
export function neighbours(id: string): string[] {
  const out = new Set<string>();
  for (const c of connectionsOfComponent(id)) {
    out.add(c.from.c === id ? c.to.c : c.from.c);
  }
  out.delete(id);
  return [...out];
}

const same = (e: Endpoint, c: string, p: string) => e.c === c && e.p === p;

/** Toutes les connexions qui aboutissent électriquement à une broche. */
export function connectionsOfPin(c: string, p: string): ConnectionDef[] {
  const res = new Set<ConnectionDef>();
  for (const k of CONNECTIONS) if (same(k.from, c, p) || same(k.to, c, p)) res.add(k);
  if (c === 'mega') {
    // Ports Grove et broches traversantes du shield reliés à cette broche
    const shield = COMPONENT_MAP.get('shield')!;
    for (const sp of shield.pins) {
      if (sp.routesTo !== p) continue;
      for (const k of CONNECTIONS) if (same(k.from, 'shield', sp.id) || same(k.to, 'shield', sp.id)) res.add(k);
    }
  }
  if (c === 'shield') {
    const sp = pinDef('shield', p);
    if (sp?.id.startsWith('T_') && sp.routesTo) {
      for (const k of CONNECTIONS) if (same(k.from, 'mega', sp.routesTo) || same(k.to, 'mega', sp.routesTo)) res.add(k);
    }
  }
  if (c === 'breadboard') {
    const net = pinDef('breadboard', p)?.net;
    const bb = COMPONENT_MAP.get('breadboard')!;
    for (const bp of bb.pins) {
      if (bp.net !== net) continue;
      for (const k of CONNECTIONS) if (same(k.from, 'breadboard', bp.id) || same(k.to, 'breadboard', bp.id)) res.add(k);
    }
  }
  return [...res];
}

export function isPinUsed(c: string, p: string): boolean {
  return connectionsOfPin(c, p).length > 0;
}

/** Ensemble des broches utilisées, par composant (pré-calculé). */
export const USED_PINS: Map<string, Set<string>> = (() => {
  const m = new Map<string, Set<string>>();
  for (const comp of COMPONENT_MAP.values()) {
    const s = new Set<string>();
    for (const p of comp.pins) if (isPinUsed(comp.id, p.id)) s.add(p.id);
    m.set(comp.id, s);
  }
  return m;
})();

export function endpointLabel(e: Endpoint): string {
  const comp = COMPONENT_MAP.get(e.c);
  const pin = pinDef(e.c, e.p);
  let label = `${comp?.short ?? e.c} · ${pin?.label ?? e.p}`;
  if (e.c === 'shield' && pin?.routesTo && !pin.id.startsWith('T_')) label += ` (→ Mega ${pin.routesTo})`;
  return label;
}

/** Broche de la Mega réellement concernée par une extrémité (via le shield). */
export function megaPinOf(e: Endpoint): string | undefined {
  if (e.c === 'mega') return e.p;
  if (e.c === 'shield') return pinDef('shield', e.p)?.routesTo;
  return undefined;
}

export { familyOf };
