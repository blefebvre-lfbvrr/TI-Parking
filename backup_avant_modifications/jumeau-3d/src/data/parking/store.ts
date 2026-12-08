import { create } from 'zustand';
import type { DataResponse, JournalEntry, LinkStatus, ParkingFrame } from './types';

// Mêmes constantes que page.html
export const PERIODE = 500; // ms entre deux lectures de /data
export const AGE_MAX = 3000; // au-delà, la Mega est considérée comme muette
const JOURNAL_MAX = 30;

export type SourceKind = 'demo' | 'reel';

interface ParkingState {
  source: SourceKind;
  status: LinkStatus;
  frame: ParkingFrame | null; // dernière trame connue (peut être ancienne : voir status)
  age: number | null;
  lastRx: number | null; // date de la dernière réponse exploitable
  journal: JournalEntry[];
  missed: number; // événements non reçus (saut de "id" > 1)
  counts: Record<string, number>; // événements reçus par type depuis l'ouverture
  ingest: (rep: DataResponse) => void;
  setStatus: (s: LinkStatus) => void;
}

let lastId: number | null = null;

export const useParking = create<ParkingState>((set, get) => ({
  source: 'demo',
  status: 'connecting',
  frame: null,
  age: null,
  lastRx: null,
  journal: [],
  missed: 0,
  counts: {},
  setStatus: (status) => set({ status }),
  // Reprend la fonction affiche() de page.html
  ingest: (rep) => {
    const d = rep.d;
    if (!d || !Array.isArray(d.places)) {
      set({ status: 'waiting', age: rep.age ?? null });
      return;
    }
    const frame: ParkingFrame = {
      places: d.places,
      pmr: Array.isArray(d.pmr) ? d.pmr : [],
      bar: d.bar ? 1 : 0,
      nb: typeof d.nb === 'number' ? d.nb : 0,
      id: typeof d.id === 'number' ? d.id : 0,
      evt: typeof d.evt === 'string' ? d.evt : '',
    };
    const now = Date.now();
    let journal = get().journal;
    let missed = get().missed;
    let counts = get().counts;
    // Nouvel événement : son numéro a changé depuis la dernière lecture
    if (lastId !== null && frame.id !== lastId && frame.evt) {
      if (frame.id > lastId + 1) missed += frame.id - lastId - 1;
      journal = [{ id: frame.id, evt: frame.evt, receivedAt: now }, ...journal].slice(0, JOURNAL_MAX);
      counts = { ...counts, [frame.evt]: (counts[frame.evt] ?? 0) + 1 };
    }
    lastId = frame.id;
    const isDemo = get().source === 'demo';
    const status: LinkStatus = rep.age > AGE_MAX ? 'stale' : isDemo ? 'demo' : 'connected';
    set({ frame, age: rep.age, lastRx: now, journal, missed, counts, status });
  },
}));

export function setSource(source: SourceKind) {
  lastId = null;
  useParking.setState({ source, status: 'connecting', journal: [], missed: 0, counts: {} });
}
