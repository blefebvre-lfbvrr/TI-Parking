import { PERIODE, setSource, useParking, type SourceKind } from './store';
import { traffic } from '../traffic/sim';
import type { DataResponse } from './types';

// ---------------------------------------------------------------------------
// Source réelle : interroge /data comme page.html, avec deux sécurités en plus
// pour ne pas surcharger l'ESP8266 :
//  - une seule requête à la fois (la suivante part quand la précédente est finie)
//  - abandon d'une requête au bout de 2,5 s
// ---------------------------------------------------------------------------
const DATA_URL = (import.meta.env.VITE_DATA_URL as string | undefined) || '/data';
const TIMEOUT = 2500;

function startReal(): () => void {
  let stopped = false;
  let timer: number | undefined;
  const loop = async () => {
    const t0 = performance.now();
    const ctrl = new AbortController();
    const to = window.setTimeout(() => ctrl.abort(), TIMEOUT);
    try {
      const r = await fetch(DATA_URL, { cache: 'no-store', signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rep = (await r.json()) as DataResponse;
      if (!stopped) useParking.getState().ingest(rep);
    } catch {
      if (!stopped) useParking.getState().setStatus('lost');
    } finally {
      window.clearTimeout(to);
    }
    if (!stopped) timer = window.setTimeout(loop, Math.max(0, PERIODE - (performance.now() - t0)));
  };
  loop();
  return () => {
    stopped = true;
    window.clearTimeout(timer);
  };
}

// ---------------------------------------------------------------------------
// Source démo : la simulation de circulation produit les trames au format de la
// Mega (mêmes champs, mêmes événements). Le tableau de bord les lit comme des
// trames réelles, mais l'interface les signale comme simulées.
// ---------------------------------------------------------------------------
function startDemo(): () => void {
  traffic.start((rep) => useParking.getState().ingest(rep));
  // Une trame toutes les 0,5 s, comme la Mega, en plus des envois sur événement
  const h = window.setInterval(() => {
    if (traffic.running) useParking.getState().ingest(traffic.currentFrame());
  }, PERIODE);
  return () => {
    window.clearInterval(h);
    traffic.stop();
  };
}

// Choix de la source : ?source=reel pour interroger la NodeMCU, sinon démo.
export function sourceFromUrl(): SourceKind {
  const p = new URLSearchParams(window.location.search);
  return p.get('source') === 'reel' ? 'reel' : 'demo';
}

export function startParkingSource(kind: SourceKind): () => void {
  setSource(kind);
  return kind === 'reel' ? startReal() : startDemo();
}
