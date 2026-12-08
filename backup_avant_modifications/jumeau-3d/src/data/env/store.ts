import { create } from 'zustand';
import { SENSORS } from '../../config/sensors';

// Mesures environnementales du gymnase.
// Aucune trame réelle n'est définie à ce jour : toutes les valeurs ci-dessous sont
// SIMULÉES et marquées comme telles dans l'interface.

export type SensorState = 'normal' | 'alerte' | 'indisponible';

export interface Reading {
  value: number;
  at: number;
}

interface EnvState {
  simulated: true;
  values: Record<string, Reading>;
  update: (v: Record<string, number>) => void;
}

export const useEnv = create<EnvState>((set) => ({
  simulated: true,
  values: {},
  update: (v) => {
    const at = Date.now();
    const values: Record<string, Reading> = {};
    for (const k of Object.keys(v)) values[k] = { value: v[k], at };
    set({ values });
  },
}));

export function quantityState(key: string, value: number | undefined): SensorState {
  if (value === undefined) return 'indisponible';
  for (const s of SENSORS)
    for (const q of s.quantities)
      if (q.key === key && q.threshold !== undefined && value > q.threshold) return 'alerte';
  return 'normal';
}

export function sensorState(id: string, values: Record<string, Reading>): SensorState {
  if (id === 'alerte') {
    const son = values.son?.value;
    const air = values.air?.value;
    if (son === undefined && air === undefined) return 'indisponible';
    return quantityState('son', son) === 'alerte' || quantityState('air', air) === 'alerte' ? 'alerte' : 'normal';
  }
  const def = SENSORS.find((s) => s.id === id);
  if (!def) return 'indisponible';
  let st: SensorState = 'normal';
  for (const q of def.quantities) {
    const r = quantityState(q.key, values[q.key]?.value);
    if (r === 'indisponible') return 'indisponible';
    if (r === 'alerte') st = 'alerte';
  }
  return st;
}

// Simulateur simple : marches aléatoires bornées, avec de rares pics de bruit.
export function startEnvDemo(): () => void {
  const v = { temp: 11.8, hum: 71, press: 1016.4, lum: 610, son: 58, air: 230 };
  let pic = 0;
  const walk = (x: number, step: number, min: number, max: number) =>
    Math.min(max, Math.max(min, x + (Math.random() - 0.5) * step));
  const tick = () => {
    v.temp = walk(v.temp, 0.2, 4, 22);
    v.hum = walk(v.hum, 1.2, 40, 95);
    v.press = walk(v.press, 0.15, 1005, 1030);
    v.lum = walk(v.lum, 30, 80, 980);
    if (pic > 0) pic--;
    else if (Math.random() < 0.03) pic = 4 + Math.floor(Math.random() * 4);
    v.son = pic > 0 ? walk(84, 6, 81, 92) : walk(v.son, 6, 42, 76);
    v.air = walk(v.air, 14, 150, 460);
    useEnv.getState().update({ ...v });
  };
  tick();
  const h = window.setInterval(tick, 1000);
  return () => window.clearInterval(h);
}
