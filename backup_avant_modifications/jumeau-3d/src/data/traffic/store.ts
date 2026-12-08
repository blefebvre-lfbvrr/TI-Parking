import { create } from 'zustand';
import { useParking } from '../parking/store';

// État visible de la circulation (mis à jour seulement quand il change, pas à chaque image).

export type BarrierPhase = 'ferme' | 'lecture' | 'ouverture' | 'ouvert' | 'fermeture';
export type TerminalState = 'veille' | 'lecture' | 'accepte' | 'refuse';

interface TrafficState {
  carIds: number[];
  entree: BarrierPhase;
  sortie: BarrierPhase;
  borneEntree: TerminalState;
  borneSortie: TerminalState;
  irEntreeCoupe: boolean; // faisceau du capteur IR d'entrée interrompu
  lastIrEntree: number | null; // dernière détection par le capteur IR d'entrée
  irEntreeCount: number; // passages détectés depuis le démarrage
  enCirculation: number; // véhicules simulés en mouvement sur le site
}

export const useTraffic = create<TrafficState>(() => ({
  carIds: [],
  entree: 'ferme',
  sortie: 'ferme',
  borneEntree: 'veille',
  borneSortie: 'veille',
  irEntreeCoupe: false,
  lastIrEntree: null,
  irEntreeCount: 0,
  enCirculation: 0,
}));

export const isOpenPhase = (p: BarrierPhase) => p === 'ouverture' || p === 'ouvert';

// État d'une barrière à afficher.
// - Démonstration : état de la barrière simulée correspondante.
// - Mode réel : la trame ne contient qu'un champ "bar" (une seule barrière sur le
//   montage). Il est attribué à la barrière du dernier sens détecté : c'est une
//   déduction, signalée comme telle dans le tableau de bord.
export function useBarrierOpen(kind: 'entree' | 'sortie'): boolean {
  const source = useParking((s) => s.source);
  const bar = useParking((s) => s.frame?.bar ?? 0);
  const evt = useParking((s) => s.frame?.evt ?? '');
  const phase = useTraffic((s) => s[kind]);
  if (source === 'demo') return isOpenPhase(phase);
  if (!bar) return false;
  return kind === (evt === 'sortie' ? 'sortie' : 'entree');
}
