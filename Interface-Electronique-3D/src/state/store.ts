// État global de l'interface (zustand) + valeurs animées « runtime » (mutables, hors React).
import { create } from 'zustand';
import type { Family } from '../data/types';

export type Mode =
  | 'architecture'
  | 'eclatee'
  | 'alimentation'
  | 'communication'
  | 'capteurs'
  | 'actionneurs'
  | 'schema'
  | 'inventaire'
  | 'animation'
  | 'guide';

export type Selection =
  | { type: 'component'; id: string }
  | { type: 'connection'; id: string }
  | { type: 'pin'; c: string; p: string }
  | { type: 'anomaly'; id: string }
  | null;

export type Hover =
  | { type: 'connection'; id: string; x: number; y: number }
  | { type: 'pin'; c: string; p: string; x: number; y: number }
  | { type: 'component'; id: string; x: number; y: number }
  | null;

export type ViewName = 'iso' | 'dessus' | 'dessous' | 'face' | 'cote' | 'reset';

interface UIState {
  mode: Mode;
  explode: number;
  selection: Selection;
  hover: Hover;
  hidden: string[];
  isolated: string | null;
  onlySelectedCables: boolean;
  families: Record<Family, boolean>;
  onlyToVerify: boolean;
  leftOpen: boolean;
  rightOpen: boolean;
  legendOpen: boolean;
  presentation: boolean;
  autoRotate: boolean;
  labels: boolean;
  physicalColors: boolean;
  showPins: boolean;
  moveTool: boolean;
  settingsOpen: boolean;
  inspect: string | null;
  search: string;
  /** Scénarios */
  scenarioId: string;
  scenarioStep: number;
  playing: boolean;
  speed: number;
  /** Guide de câblage */
  guideStep: number;
  /** Version des déplacements manuels (pour forcer un rendu). */
  offsetsVersion: number;
  viewRequest: { name: ViewName; n: number } | null;
  focusRequest: { ids: string[]; n: number } | null;

  set: (p: Partial<UIState>) => void;
  setMode: (m: Mode) => void;
  select: (s: Selection) => void;
  toggleHidden: (id: string) => void;
  requestView: (v: ViewName) => void;
  focus: (id: string | string[]) => void;
}

const ALL_FAMILIES: Record<Family, boolean> = {
  alimentation: true,
  masse: true,
  communication: true,
  capteur: true,
  commande: true,
};

const isSmall = typeof window !== 'undefined' && window.innerWidth < 900;

export const useUI = create<UIState>((set, get) => ({
  mode: 'architecture',
  explode: 0.45,
  selection: null,
  hover: null,
  hidden: [],
  isolated: null,
  onlySelectedCables: false,
  families: { ...ALL_FAMILIES },
  onlyToVerify: false,
  leftOpen: !isSmall,
  rightOpen: !isSmall,
  legendOpen: typeof window !== 'undefined' && window.innerWidth >= 1280,
  presentation: false,
  autoRotate: false,
  labels: true,
  physicalColors: false,
  showPins: true,
  moveTool: false,
  settingsOpen: false,
  inspect: null,
  search: '',
  scenarioId: 'entree',
  scenarioStep: 0,
  playing: false,
  speed: 1,
  guideStep: 0,
  offsetsVersion: 0,
  viewRequest: null,
  focusRequest: null,

  set: (p) => set(p),
  setMode: (m) => {
    const fam = { ...ALL_FAMILIES };
    const patch: Partial<UIState> = { mode: m, families: fam, onlyToVerify: false, isolated: null, playing: false };
    if (m === 'alimentation') Object.assign(fam, { communication: false, capteur: false, commande: false });
    if (m === 'communication') Object.assign(fam, { alimentation: false, masse: false, capteur: false, commande: false });
    if (m === 'eclatee') patch.explode = 1;
    if (m === 'schema') patch.leftOpen = false;
    else if (get().mode === 'schema') patch.leftOpen = window.innerWidth >= 900;
    if (m === 'architecture') patch.explode = 0.45;
    if (m === 'animation') {
      patch.scenarioStep = 0;
      patch.explode = Math.max(get().explode, 0.45);
    }
    if (m === 'guide') {
      patch.guideStep = 0;
      patch.explode = Math.max(get().explode, 0.6);
    }
    set(patch);
  },
  select: (s) => set({ selection: s, rightOpen: s ? true : get().rightOpen }),
  toggleHidden: (id) => {
    const h = get().hidden;
    set({ hidden: h.includes(id) ? h.filter((x) => x !== id) : [...h, id] });
  },
  requestView: (v) => set({ viewRequest: { name: v, n: Date.now() } }),
  focus: (id) => set({ focusRequest: { ids: Array.isArray(id) ? id : [id], n: Date.now() } }),
}));

/** Valeurs animées lues à chaque image (pas de re-rendu React). */
export const runtime = {
  explode: 0.45,
  /** Déplacements temporaires des composants (outil « Déplacer »). */
  offsets: new Map<string, [number, number, number]>(),
  /** Angle animé de chaque servo (degrés). */
  servo: { servo_in: 0, servo_out: 0 } as Record<string, number>,
  /** Progression d'apparition d'un câble (guide), 0 à 1. */
  reveal: new Map<string, number>(),
  dragging: false,
  /** Incrémenté quand une position change, pour recalculer les câbles. */
  version: 0,
};
