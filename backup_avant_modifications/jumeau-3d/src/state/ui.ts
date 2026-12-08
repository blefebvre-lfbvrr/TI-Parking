import { create } from 'zustand';
import { CUT_NONE, CUT_SECTION } from '../config/site';
import type { CamPose } from '../config/cameras';

// État de navigation et d'affichage (indépendant des données capteurs).

export type Zone = 'site' | 'parking' | 'gym' | 'school';
export type PeopleMode = 'anime' | 'pause' | 'masque';
export type ParkingView = 'global' | 'places' | 'entree' | 'circulation' | 'aerienne';
export type GymMode = 'exterieur' | 'coupe' | 'interieur' | 'aerienne';
export type Quality = 'haute' | 'eco';

interface UIState {
  zone: Zone;
  parkingView: ParkingView;
  gymMode: GymMode;
  cutHeight: number; // hauteur cible du plan de coupe (m)
  hoverZone: Zone | null;
  selectedSensor: string | null;
  focus: CamPose | null; // vue ponctuelle (ex. centrer un capteur)
  panelOpen: boolean;
  quality: Quality;
  people: PeopleMode; // animations humaines (simulation visuelle)
  goSite: () => void;
  goSchool: () => void;
  setPeople: (m: PeopleMode) => void;
  goParking: (view?: ParkingView) => void;
  goGym: (mode?: GymMode) => void;
  setCut: (h: number) => void;
  setHover: (z: Zone | null) => void;
  selectSensor: (id: string | null, focus?: CamPose | null) => void;
  togglePanel: () => void;
  setQuality: (q: Quality) => void;
}

const cutFor = (mode: GymMode) => (mode === 'exterieur' ? CUT_NONE : CUT_SECTION);

export const useUI = create<UIState>((set) => ({
  zone: 'site',
  parkingView: 'global',
  gymMode: 'coupe',
  cutHeight: CUT_NONE,
  hoverZone: null,
  selectedSensor: null,
  focus: null,
  panelOpen: true,
  quality: 'haute',
  people: 'anime',
  goSchool: () => set({ zone: 'school', cutHeight: CUT_NONE, selectedSensor: null, focus: null }),
  setPeople: (m) => set({ people: m }),
  goSite: () => set({ zone: 'site', cutHeight: CUT_NONE, selectedSensor: null, focus: null }),
  goParking: (view = 'global') =>
    set({ zone: 'parking', parkingView: view, cutHeight: CUT_NONE, selectedSensor: null, focus: null }),
  // En arrivant sur le gymnase, la vue en coupe s'affiche automatiquement.
  goGym: (mode = 'coupe') => set({ zone: 'gym', gymMode: mode, cutHeight: cutFor(mode), focus: null }),
  setCut: (h) =>
    set((s) => ({ cutHeight: h, gymMode: s.gymMode === 'exterieur' && h < 10 ? 'coupe' : s.gymMode })),
  setHover: (z) => set({ hoverZone: z }),
  selectSensor: (id, focus = null) => set({ selectedSensor: id, focus }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  setQuality: (q) => set({ quality: q }),
}));
