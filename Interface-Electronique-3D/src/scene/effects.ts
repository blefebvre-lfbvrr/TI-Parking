// Effets visuels du scénario en cours (écran, LED, servos, faisceaux…).
import { useUI } from '../state/store';
import { SCENARIOS, type SceneEffects } from '../data/scenarios';

const DEFAULT: SceneEffects = { beam_in: 'actif', beam_out: 'actif' };

/** Effets cumulés jusqu'à l'étape courante (un état persiste tant qu'une étape ne le change pas). */
export function effectsFor(scenarioId: string, step: number): SceneEffects {
  const sc = SCENARIOS.find((s) => s.id === scenarioId);
  if (!sc) return DEFAULT;
  const acc: SceneEffects = { ...DEFAULT };
  sc.steps.forEach((s, i) => {
    if (i > step) return;
    const fx = s.effects ?? {};
    // les événements ponctuels ne persistent pas
    acc.buzzer = undefined;
    acc.badge = undefined;
    acc.json = undefined;
    Object.assign(acc, fx);
  });
  return acc;
}

export function useEffects(): SceneEffects {
  const mode = useUI((s) => s.mode);
  const id = useUI((s) => s.scenarioId);
  const step = useUI((s) => s.scenarioStep);
  if (mode !== 'animation') return DEFAULT;
  return effectsFor(id, step);
}
