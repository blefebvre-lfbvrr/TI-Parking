// Calcule, pour l'état courant de l'interface, ce qui est visible, estompé ou mis
// en évidence. Partagé par la vue 3D et le schéma 2D (sélections synchronisées).
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useUI, type Mode, type Selection } from '../state/store';
import { COMPONENTS } from '../data/components';
import { CONNECTIONS, familyOf } from '../data/connections';
import { SCENARIOS } from '../data/scenarios';
import { GUIDE } from '../data/guide';
import { connectionsOfPin } from './graph';
import type { ConnectionDef, Family } from '../data/types';

export const MODE_COMPONENTS: Partial<Record<Mode, string[]>> = {
  capteurs: ['ldr_in', 'ldr_out', 'laser_in', 'laser_out', 'ultrason'],
  actionneurs: ['servo_in', 'servo_out', 'led_v', 'led_r', 'buzzer'],
};
const CORE = ['mega', 'shield'];

export interface Vis {
  comp: Map<string, { visible: boolean; opacity: number }>;
  conn: Map<string, { visible: boolean; opacity: number; active: boolean; reveal?: boolean }>;
  /** Connexions de l'étape de scénario courante. */
  stepConns: Set<string>;
  focusComps: Set<string>;
}

function touches(c: ConnectionDef, id: string) {
  if (id === 'mega' || id === 'shield') return [c.from.c, c.to.c].some((x) => x === 'mega' || x === 'shield');
  return c.from.c === id || c.to.c === id;
}

export function relatedOfSelection(sel: Selection): { comps: Set<string>; conns: Set<string> } {
  const comps = new Set<string>();
  const conns = new Set<string>();
  if (!sel) return { comps, conns };
  if (sel.type === 'component') {
    comps.add(sel.id);
    for (const c of CONNECTIONS) if (touches(c, sel.id)) {
      conns.add(c.id);
      comps.add(c.from.c);
      comps.add(c.to.c);
    }
  } else if (sel.type === 'connection') {
    const c = CONNECTIONS.find((x) => x.id === sel.id);
    if (c) {
      conns.add(c.id);
      comps.add(c.from.c);
      comps.add(c.to.c);
    }
  } else if (sel.type === 'pin') {
    comps.add(sel.c);
    for (const c of connectionsOfPin(sel.c, sel.p)) {
      conns.add(c.id);
      comps.add(c.from.c);
      comps.add(c.to.c);
    }
  }
  // La Mega et son shield forment un ensemble
  if (comps.has('shield') || comps.has('mega')) {
    comps.add('mega');
    comps.add('shield');
  }
  return { comps, conns };
}

export function useVisibility(): Vis {
  const s = useUI(
    useShallow((st) => ({
      mode: st.mode,
      hidden: st.hidden,
      isolated: st.isolated,
      selection: st.selection,
      families: st.families,
      onlyToVerify: st.onlyToVerify,
      onlySelectedCables: st.onlySelectedCables,
      scenarioId: st.scenarioId,
      scenarioStep: st.scenarioStep,
      guideStep: st.guideStep,
    })),
  );
  return useMemo(() => computeVisibility(s), [s]);
}

export function computeVisibility(s: {
  mode: Mode;
  hidden: string[];
  isolated: string | null;
  selection: Selection;
  families: Record<Family, boolean>;
  onlyToVerify: boolean;
  onlySelectedCables: boolean;
  scenarioId: string;
  scenarioStep: number;
  guideStep: number;
}): Vis {
  const comp = new Map<string, { visible: boolean; opacity: number }>();
  const conn = new Map<string, { visible: boolean; opacity: number; active: boolean; reveal?: boolean }>();
  const stepConns = new Set<string>();
  const focusComps = new Set<string>();

  // ---- composants
  let isoSet: Set<string> | null = null;
  if (s.isolated) {
    isoSet = new Set([s.isolated]);
    for (const c of CONNECTIONS) if (touches(c, s.isolated)) {
      isoSet.add(c.from.c);
      isoSet.add(c.to.c);
    }
  }
  const modeSet = MODE_COMPONENTS[s.mode] ? new Set([...MODE_COMPONENTS[s.mode]!, ...CORE]) : null;
  const sc = SCENARIOS.find((x) => x.id === s.scenarioId);
  const step = s.mode === 'animation' ? sc?.steps[s.scenarioStep] : undefined;
  if (step) {
    for (const p of step.pulses) stepConns.add(p.id);
    for (const k of Object.keys(step.roles)) focusComps.add(k);
    for (const id of stepConns) {
      const c = CONNECTIONS.find((x) => x.id === id);
      if (c) {
        focusComps.add(c.from.c);
        focusComps.add(c.to.c);
      }
    }
    CORE.forEach((c) => focusComps.add(c));
  }
  let guideConns: Set<string> | null = null;
  let guideCurrent = new Set<string>();
  if (s.mode === 'guide') {
    guideConns = new Set();
    GUIDE.forEach((g, i) => {
      if (i <= s.guideStep) g.connections.forEach((c) => guideConns!.add(c));
      if (i === s.guideStep) {
        guideCurrent = new Set(g.connections);
        for (const id of g.connections) {
          const c = CONNECTIONS.find((x) => x.id === id);
          if (c) {
            focusComps.add(c.from.c);
            focusComps.add(c.to.c);
          }
        }
      }
    });
    if (s.guideStep === 0) CORE.forEach((c) => focusComps.add(c));
  }
  const rel = relatedOfSelection(s.selection);
  const hasSel = !!s.selection && s.selection.type !== 'anomaly';

  for (const c of COMPONENTS) {
    let visible = !s.hidden.includes(c.id);
    let opacity = 1;
    if (isoSet && !isoSet.has(c.id)) visible = false;
    if (isoSet && isoSet.has(c.id) && c.id !== s.isolated && !CORE.includes(c.id)) opacity = 0.35;
    if (modeSet && !modeSet.has(c.id)) opacity = Math.min(opacity, 0.1);
    if (step && !focusComps.has(c.id)) opacity = Math.min(opacity, 0.22);
    if (s.mode === 'guide' && focusComps.size && !focusComps.has(c.id)) opacity = Math.min(opacity, 0.45);
    if (hasSel && !rel.comps.has(c.id)) opacity = Math.min(opacity, 0.2);
    comp.set(c.id, { visible, opacity });
  }

  // ---- connexions
  for (const c of CONNECTIONS) {
    const a = comp.get(c.from.c)!;
    const b = comp.get(c.to.c)!;
    let visible = a.visible && b.visible && c.cable !== 'insertion';
    if (!s.families[familyOf(c)]) visible = false;
    if (s.onlyToVerify && c.status === 'confirme') visible = false;
    if (modeSet && !(modeSet.has(c.from.c) && modeSet.has(c.to.c))) visible = false;
    if (guideConns && !guideConns.has(c.id)) visible = false;
    if (s.onlySelectedCables && hasSel && !rel.conns.has(c.id)) visible = false;
    let opacity = 1;
    let active = false;
    if (step) {
      active = stepConns.has(c.id);
      if (!active) opacity = 0.14;
    }
    if (guideConns && guideCurrent.has(c.id)) active = true;
    if (hasSel) {
      if (rel.conns.has(c.id)) active = true;
      else opacity = Math.min(opacity, 0.1);
    }
    conn.set(c.id, { visible, opacity, active, reveal: guideCurrent.has(c.id) });
  }
  return { comp, conn, stepConns, focusComps };
}
