import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Presentation } from 'lucide-react';
import { Scene } from './scene/Scene';
import { useUI } from './state/store';
import { TopBar, MODES, toggleFullscreen } from './ui/TopBar';
import { LeftPanel } from './ui/LeftPanel';
import { RightPanel } from './ui/RightPanel';
import { BottomBar, NavTools, Legend, Tooltip, ModeBanner, resetScene } from './ui/Bars';
import { Schema2D } from './ui/Schema2D';
import { Inventory } from './ui/Inventory';
import { InspectModal } from './ui/InspectModal';
import { SCENARIOS } from './data/scenarios';
import { GUIDE } from './data/guide';
import { CONNECTION_MAP } from './data/connections';

/** WebGL disponible ? (sinon message clair plutôt qu'un écran noir) */
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('Erreur de l’interface 3D :', error);
  }
  render() {
    if (this.state.error)
      return (
        <div className="loader">
          <div className="error-box">
            <h3>La vue 3D n’a pas pu s’afficher</h3>
            <p>{this.state.error.message}</p>
            <p className="muted">Essayez de recharger la page, ou d’utiliser un navigateur récent (Chrome, Edge, Firefox, Safari) avec l’accélération graphique activée.</p>
            <button className="btn primary" onClick={() => location.reload()}>
              Recharger
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

function Loader({ done }: { done: boolean }) {
  const [p, setP] = useState(8);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (done) {
      setP(100);
      const t = setTimeout(() => setGone(true), 600);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setP((v) => Math.min(92, v + (95 - v) * 0.12)), 120);
    return () => clearInterval(t);
  }, [done]);
  if (gone) return null;
  return (
    <div className={`loader ${done ? 'done' : ''}`}>
      <div className="loader-inner">
        <div className="brand-title" style={{ fontSize: 16 }}>
          Parking G1 · Architecture électronique 3D
        </div>
        <div className="muted small" style={{ margin: '6px 0 14px' }}>
          Construction des modèles et des câbles…
        </div>
        <div className="loader-bar">
          <div style={{ width: `${p}%` }} />
        </div>
      </div>
    </div>
  );
}

/** Guide de câblage : la caméra cadre les composants de l'étape courante. */
function useGuideCamera() {
  const mode = useUI((s) => s.mode);
  const step = useUI((s) => s.guideStep);
  useEffect(() => {
    if (mode !== 'guide') return;
    const ids = new Set<string>();
    for (const id of GUIDE[step].connections) {
      const c = CONNECTION_MAP.get(id);
      if (c) [c.from.c, c.to.c].forEach((x) => ids.add(x === 'shield' ? 'mega' : x));
    }
    if (!ids.size) ids.add('mega').add('shield');
    // laisse le temps à l'éclatement de se stabiliser
    const t = setTimeout(() => useUI.getState().focus([...ids]), 450);
    return () => clearTimeout(t);
  }, [mode, step]);
}

/** Recadre la scène quand l'éclatement change fortement (changement de mode). */
function useModeCamera() {
  const mode = useUI((s) => s.mode);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (['architecture', 'eclatee', 'alimentation', 'communication', 'capteurs', 'actionneurs', 'animation'].includes(mode)) {
      const t = setTimeout(() => useUI.getState().requestView('iso'), 350);
      return () => clearTimeout(t);
    }
  }, [mode]);
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = useUI.getState();
      const k = e.key.toLowerCase();
      if (/^[0-9]$/.test(k)) {
        const i = k === '0' ? 9 : Number(k) - 1;
        if (MODES[i]) s.setMode(MODES[i].id);
      } else if (k === 'e') s.set({ explode: 1 });
      else if (k === 'c') s.set({ explode: 0 });
      else if (k === 'p') s.set({ presentation: !s.presentation, leftOpen: s.presentation, rightOpen: s.presentation });
      else if (k === 'f') toggleFullscreen();
      else if (k === 'r') resetScene();
      else if (k === 'escape') {
        if (s.inspect) s.set({ inspect: null });
        else if (s.settingsOpen) s.set({ settingsOpen: false });
        else if (s.selection) s.select(null);
        else if (s.isolated) s.set({ isolated: null });
        else if (s.presentation) s.set({ presentation: false, leftOpen: true, rightOpen: true });
      } else if (k === ' ') {
        if (s.mode === 'animation') {
          e.preventDefault();
          s.set({ playing: !s.playing });
        }
      } else if (k === 'arrowright' || k === 'arrowleft') {
        const d = k === 'arrowright' ? 1 : -1;
        if (s.mode === 'animation') {
          const n = SCENARIOS.find((x) => x.id === s.scenarioId)!.steps.length;
          s.set({ scenarioStep: Math.min(n - 1, Math.max(0, s.scenarioStep + d)), playing: false });
        } else if (s.mode === 'guide') s.set({ guideStep: Math.min(GUIDE.length - 1, Math.max(0, s.guideStep + d)) });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function App() {
  const mode = useUI((s) => s.mode);
  const presentation = useUI((s) => s.presentation);
  const set = useUI((s) => s.set);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);
  const center = useRef<HTMLDivElement>(null);
  useShortcuts();
  useGuideCamera();
  useModeCamera();

  if (!webgl)
    return (
      <div className="loader">
        <div className="error-box">
          <h3>WebGL n’est pas disponible</h3>
          <p>Cette interface 3D nécessite WebGL. Activez l’accélération matérielle du navigateur ou utilisez une version récente de Chrome, Edge, Firefox ou Safari.</p>
        </div>
      </div>
    );

  const split = mode === 'schema';
  const inventory = mode === 'inventaire';
  return (
    <div className={`app ${presentation ? 'presentation' : ''}`}>
      <TopBar />
      <div className="main">
        {!presentation && <LeftPanel />}
        <div className="center" ref={center}>
          <div className={split ? 'split' : 'scene-wrap'}>
            <div style={{ position: 'relative', minWidth: 0, minHeight: 0, ...(split ? {} : { position: 'absolute', inset: 0 }), visibility: inventory ? 'hidden' : 'visible' }}>
              <ErrorBoundary>
                <Scene onReady={() => setTimeout(() => setReady(true), 250)} />
              </ErrorBoundary>
              {split && <span className="chip split-label">Vue 3D</span>}
              {!inventory && <NavTools />}
              {!inventory && !split && <Legend />}
            </div>
            {split && (
              <div style={{ position: 'relative', minWidth: 0, minHeight: 0 }}>
                <Schema2D />
                <span className="chip split-label">Schéma 2D</span>
              </div>
            )}
            {split && <div className="divider" />}
          </div>
          {inventory && <Inventory />}
          {!inventory && !split && <ModeBanner />}
          <Tooltip container={center} />
          {presentation && (
            <button className="btn small" style={{ position: 'absolute', top: 12, left: 12, zIndex: 30 }} onClick={() => set({ presentation: false, leftOpen: true, rightOpen: true })}>
              <Presentation size={13} /> Quitter la présentation (P)
            </button>
          )}
        </div>
        {!presentation && <RightPanel />}
      </div>
      <BottomBar />
      <InspectModal />
      <Loader done={ready} />
    </div>
  );
}
