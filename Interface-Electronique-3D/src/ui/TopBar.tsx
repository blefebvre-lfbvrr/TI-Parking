import {
  Boxes,
  Expand,
  Zap,
  Network,
  ScanLine,
  Cog,
  CircuitBoard,
  Package,
  Play,
  Cable,
  Settings,
  Maximize,
  Minimize,
  Presentation,
  Layers,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useUI, type Mode } from '../state/store';
import { Settings as SettingsMenu } from './Settings';

export const MODES: { id: Mode; label: string; icon: typeof Boxes; desc: string }[] = [
  { id: 'architecture', label: 'Architecture', icon: Layers, desc: 'Tous les composants et tous les branchements.' },
  { id: 'eclatee', label: 'Vue éclatée', icon: Expand, desc: 'Composants séparés dans l’espace, curseur d’éclatement.' },
  { id: 'alimentation', label: 'Alimentation', icon: Zap, desc: 'Alimentations et masses uniquement.' },
  { id: 'communication', label: 'Communication', icon: Network, desc: 'Liaisons de données : UART, SPI, I2C.' },
  { id: 'capteurs', label: 'Capteurs', icon: ScanLine, desc: 'Capteurs de détection et leurs connexions.' },
  { id: 'actionneurs', label: 'Actionneurs', icon: Cog, desc: 'Servomoteurs, LED et buzzer.' },
  { id: 'schema', label: 'Schéma 2D', icon: CircuitBoard, desc: 'Schéma électrique synchronisé avec la 3D.' },
  { id: 'inventaire', label: 'Inventaire', icon: Package, desc: 'Catalogue technique des composants.' },
  { id: 'animation', label: 'Scénarios', icon: Play, desc: 'Circulation des informations, étape par étape.' },
  { id: 'guide', label: 'Guide de câblage', icon: Cable, desc: 'Ordre pédagogique de câblage, hors tension.' },
];

export function TopBar() {
  const mode = useUI((s) => s.mode);
  const setMode = useUI((s) => s.setMode);
  const settingsOpen = useUI((s) => s.settingsOpen);
  const presentation = useUI((s) => s.presentation);
  const set = useUI((s) => s.set);
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-logo">
          <CircuitBoard size={17} color="#e0f2fe" />
        </div>
        <div>
          <div className="brand-title">Parking G1 · Architecture électronique</div>
          <div className="brand-sub">EPF 3A · Transmission de l’information · Gr_C</div>
        </div>
      </div>
      <nav className="modes" aria-label="Modes de visualisation">
        {MODES.map((m, i) => (
          <button key={m.id} className={`mode-btn ${mode === m.id ? 'active' : ''}`} onClick={() => setMode(m.id)} title={`${i + 1}. ${m.label} : ${m.desc}`}>
            <m.icon size={15} />
            <span className="txt">{m.label}</span>
          </button>
        ))}
      </nav>
      <div className="top-actions">
        <button className={`icon-btn hide-xs ${presentation ? 'active' : ''}`} title="Mode présentation (touche P)" onClick={() => set({ presentation: !presentation, leftOpen: presentation, rightOpen: presentation })}>
          <Presentation size={17} />
        </button>
        <button className={`icon-btn ${settingsOpen ? 'active' : ''}`} title="Réglages" onClick={() => set({ settingsOpen: !settingsOpen })}>
          <Settings size={17} />
        </button>
        <button className="icon-btn" title="Plein écran (touche F)" onClick={toggleFullscreen}>
          {fs ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
      </div>
      {settingsOpen && <SettingsMenu />}
    </header>
  );
}

export function toggleFullscreen() {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  const d = document as Document & { webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element };
  if (document.fullscreenElement || d.webkitFullscreenElement) {
    (document.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
  } else if (el.requestFullscreen) {
    el.requestFullscreen().catch(() => undefined);
  } else {
    el.webkitRequestFullscreen?.();
  }
}
