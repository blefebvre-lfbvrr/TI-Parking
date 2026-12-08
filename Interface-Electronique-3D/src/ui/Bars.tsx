// Barre du bas, outils de navigation, légende, info-bulle et bandeau de mode.
import { useEffect, useRef, useState } from 'react';
import {
  Expand,
  Shrink,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Box,
  ArrowDownToLine,
  ArrowUpToLine,
  MoveHorizontal,
  Square,
  Home,
  RefreshCw,
  Move,
  Maximize,
  Undo2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useUI, runtime } from '../state/store';
import { SCENARIOS } from '../data/scenarios';
import { GUIDE } from '../data/guide';
import { COMPONENT_MAP } from '../data/components';
import { CONNECTION_MAP, SIGNAL_COLORS, SIGNAL_LABEL, STATUS_LABEL } from '../data/connections';
import { connectionsOfPin, endpointLabel, pinDef } from '../lib/graph';
import type { SignalType } from '../data/types';
import { MODES, toggleFullscreen } from './TopBar';
import { cableColor } from '../scene/Cables';

export function resetScene() {
  runtime.offsets.clear();
  runtime.version++;
  const s = useUI.getState();
  s.set({ hidden: [], isolated: null, selection: null, onlySelectedCables: false, offsetsVersion: s.offsetsVersion + 1, moveTool: false });
  s.requestView('reset');
}

export function BottomBar() {
  const mode = useUI((s) => s.mode);
  const explode = useUI((s) => s.explode);
  const playing = useUI((s) => s.playing);
  const speed = useUI((s) => s.speed);
  const step = useUI((s) => s.scenarioStep);
  const scenarioId = useUI((s) => s.scenarioId);
  const guideStep = useUI((s) => s.guideStep);
  const set = useUI((s) => s.set);
  const sc = SCENARIOS.find((s) => s.id === scenarioId)!;
  const anim = mode === 'animation';
  const guide = mode === 'guide';
  return (
    <footer className="bottombar">
      <div className="bb-group">
        <span className="bb-label hide-sm">Éclatement</span>
        <button className="icon-btn" title="Compacter (touche C)" onClick={() => set({ explode: 0 })}>
          <Shrink size={16} />
        </button>
        <input
          className="range"
          type="range"
          min={0}
          max={100}
          value={Math.round(explode * 100)}
          style={{ ['--v' as string]: `${explode * 100}%` }}
          onChange={(e) => set({ explode: Number(e.target.value) / 100 })}
          aria-label="Taux d’éclatement"
        />
        <span className="pct">{Math.round(explode * 100)} %</span>
        <button className="icon-btn" title="Éclater entièrement (touche E)" onClick={() => set({ explode: 1 })}>
          <Expand size={16} />
        </button>
      </div>
      <div className="sep" />
      {anim && (
        <div className="bb-group">
          <span className="bb-label hide-sm">Scénario</span>
          <select className="select" value={scenarioId} onChange={(e) => set({ scenarioId: e.target.value, scenarioStep: 0, playing: false })}>
            {SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <button className="icon-btn" title="Étape précédente" disabled={step === 0} onClick={() => set({ scenarioStep: step - 1, playing: false })}>
            <SkipBack size={16} />
          </button>
          <button className="icon-btn active" title="Lecture / pause (Espace)" onClick={() => set({ playing: !playing })}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button className="icon-btn" title="Étape suivante" disabled={step >= sc.steps.length - 1} onClick={() => set({ scenarioStep: step + 1, playing: false })}>
            <SkipForward size={16} />
          </button>
          <button className="icon-btn" title="Recommencer" onClick={() => set({ scenarioStep: 0, playing: true })}>
            <RotateCcw size={16} />
          </button>
          <span className="pct">
            {step + 1}/{sc.steps.length}
          </span>
        </div>
      )}
      {guide && (
        <div className="bb-group">
          <span className="bb-label hide-sm">Guide</span>
          <button className="icon-btn" title="Étape précédente" disabled={guideStep === 0} onClick={() => set({ guideStep: guideStep - 1 })}>
            <SkipBack size={16} />
          </button>
          <span className="pct">
            {guideStep + 1}/{GUIDE.length}
          </span>
          <button className="icon-btn active" title="Étape suivante" disabled={guideStep >= GUIDE.length - 1} onClick={() => set({ guideStep: guideStep + 1 })}>
            <SkipForward size={16} />
          </button>
          <button className="icon-btn" title="Recommencer le guide" onClick={() => set({ guideStep: 0 })}>
            <RotateCcw size={16} />
          </button>
        </div>
      )}
      <div className="bb-group">
        <span className="bb-label hide-sm">Vitesse</span>
        <select className="select" value={speed} onChange={(e) => set({ speed: Number(e.target.value) })} aria-label="Vitesse des animations">
          {[0.25, 0.5, 1, 1.5, 2].map((v) => (
            <option key={v} value={v}>
              × {String(v).replace('.', ',')}
            </option>
          ))}
        </select>
      </div>
      <div style={{ flex: 1 }} />
      <button className="btn small" onClick={resetScene} title="Réafficher tout, annuler les déplacements et recadrer (touche R)">
        <RotateCcw size={13} /> Réinitialiser la scène
      </button>
    </footer>
  );
}

export function NavTools() {
  const requestView = useUI((s) => s.requestView);
  const autoRotate = useUI((s) => s.autoRotate);
  const moveTool = useUI((s) => s.moveTool);
  const set = useUI((s) => s.set);
  const B = ({ t, onClick, active, children }: { t: string; onClick: () => void; active?: boolean; children: React.ReactNode }) => (
    <button className={`icon-btn ${active ? 'active' : ''}`} title={t} onClick={onClick}>
      {children}
    </button>
  );
  return (
    <div className="nav-tools">
      <B t="Vue isométrique" onClick={() => requestView('iso')}>
        <Box size={16} />
      </B>
      <B t="Vue de dessus" onClick={() => requestView('dessus')}>
        <ArrowDownToLine size={16} />
      </B>
      <B t="Vue de dessous" onClick={() => requestView('dessous')}>
        <ArrowUpToLine size={16} />
      </B>
      <B t="Vue de face" onClick={() => requestView('face')}>
        <Square size={16} />
      </B>
      <B t="Vue de côté" onClick={() => requestView('cote')}>
        <MoveHorizontal size={16} />
      </B>
      <B t="Recadrer (vue initiale)" onClick={() => requestView('reset')}>
        <Home size={16} />
      </B>
      <div className="sep-h" />
      <B t="Rotation automatique" active={autoRotate} onClick={() => set({ autoRotate: !autoRotate })}>
        <RefreshCw size={16} />
      </B>
      <B t="Déplacer temporairement un composant (glisser dans la vue)" active={moveTool} onClick={() => set({ moveTool: !moveTool })}>
        <Move size={16} />
      </B>
      <B
        t="Remettre les composants déplacés en place"
        onClick={() => {
          runtime.offsets.clear();
          runtime.version++;
          set({ offsetsVersion: useUI.getState().offsetsVersion + 1 });
        }}
      >
        <Undo2 size={16} />
      </B>
      <B t="Plein écran" onClick={toggleFullscreen}>
        <Maximize size={16} />
      </B>
    </div>
  );
}

const LEGEND: { s: SignalType; t: string }[] = [
  { s: 'alim', t: 'Alimentation (5 V, 3,3 V)' },
  { s: 'gnd', t: 'Masse (GND)' },
  { s: 'tx', t: 'Émission série (TX)' },
  { s: 'rx', t: 'Réception série (RX)' },
  { s: 'capteur', t: 'Signal de capteur' },
  { s: 'commande', t: 'Commande (PWM, sorties, clavier)' },
  { s: 'autre', t: 'Autres bus (SPI, I2C)' },
];

export function Legend() {
  const open = useUI((s) => s.legendOpen);
  const physical = useUI((s) => s.physicalColors);
  const set = useUI((s) => s.set);
  return (
    <div className="legend">
      <div className="legend-head" onClick={() => set({ legendOpen: !open })}>
        <span>Légende des câbles</span>
        {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </div>
      {open && (
        <div className="legend-body">
          {LEGEND.map((l) => (
            <div className="legend-row" key={l.s}>
              <span className="swatch" style={{ background: SIGNAL_COLORS[l.s], border: l.s === 'gnd' ? '1px solid #4b5563' : undefined }} />
              {l.t}
            </div>
          ))}
          <div className="legend-row">
            <span className="swatch" style={{ background: 'transparent', border: '1px dashed #fbbf24' }} />
            Broche grise : non utilisée
          </div>
          <div className="legend-note">
            {physical
              ? 'Couleurs physiques documentées affichées quand elles sont connues (schéma, standard Grove, fils du servo) ; sinon couleur conventionnelle.'
              : 'Couleurs conventionnelles choisies pour la lisibilité : elles ne correspondent pas forcément aux fils réels. Réglages → « Couleurs physiques documentées ».'}
          </div>
        </div>
      )}
    </div>
  );
}

export function Tooltip({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  const hover = useUI((s) => s.hover);
  const physical = useUI((s) => s.physicalColors);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!hover || !container.current || !ref.current) return setPos(null);
    const r = container.current.getBoundingClientRect();
    const w = ref.current.offsetWidth;
    const h = ref.current.offsetHeight;
    let x = hover.x - r.left + 14;
    let y = hover.y - r.top + 14;
    if (x + w > r.width - 60) x = hover.x - r.left - w - 14;
    if (y + h > r.height - 8) y = hover.y - r.top - h - 14;
    setPos({ x: Math.max(6, x), y: Math.max(6, y) });
  }, [hover, container]);
  if (!hover) return null;
  let content: React.ReactNode = null;
  if (hover.type === 'connection') {
    const c = CONNECTION_MAP.get(hover.id);
    if (!c) return null;
    content = (
      <>
        <div className="t-title">
          <span className="swatch" style={{ background: cableColor(c, physical), display: 'inline-block', marginRight: 6 }} />
          {c.func}
        </div>
        <div className="t-row t-mono">{endpointLabel(c.from)}</div>
        <div className="t-row t-mono">→ {endpointLabel(c.to)}</div>
        <div className="t-row muted">
          {SIGNAL_LABEL[c.signal]}
          {c.voltage ? ` · ${c.voltage}` : ''} · {STATUS_LABEL[c.status]}
        </div>
      </>
    );
  } else if (hover.type === 'pin') {
    const p = pinDef(hover.c, hover.p);
    const comp = COMPONENT_MAP.get(hover.c);
    const conns = connectionsOfPin(hover.c, hover.p);
    content = (
      <>
        <div className="t-title">
          {comp?.short} · broche {p?.label}
        </div>
        {p?.func && <div className="t-row">{p.func}</div>}
        {p?.routesTo && <div className="t-row muted">Reliée à la broche {p.routesTo} de la Mega</div>}
        <div className="t-row" style={{ color: conns.length ? '#7dd3fc' : '#8b9ab3' }}>
          {conns.length ? `Utilisée : ${conns.map((k) => k.func).join(' ; ')}` : 'Non utilisée'}
        </div>
        {conns[0] && <div className="t-row muted">{SIGNAL_LABEL[conns[0].signal]}{conns[0].voltage ? ` · ${conns[0].voltage}` : ''}</div>}
      </>
    );
  } else {
    const comp = COMPONENT_MAP.get(hover.id);
    if (!comp) return null;
    content = (
      <>
        <div className="t-title">{comp.name}</div>
        <div className="t-row muted">{comp.reference}</div>
        <div className="t-row">Cliquer pour la fiche</div>
      </>
    );
  }
  return (
    <div ref={ref} className="tooltip" style={{ left: pos?.x ?? -9999, top: pos?.y ?? -9999 }}>
      {content}
    </div>
  );
}

export function ModeBanner() {
  const mode = useUI((s) => s.mode);
  const selection = useUI((s) => s.selection);
  const [hidden, setHidden] = useState(false);
  useEffect(() => setHidden(false), [mode]);
  useEffect(() => {
    if (hidden) return;
    const t = setTimeout(() => setHidden(true), 9000);
    return () => clearTimeout(t);
  }, [mode, hidden]);
  if (hidden || selection || mode === 'architecture' || mode === 'inventaire') return null;
  const m = MODES.find((x) => x.id === mode)!;
  const extra: Record<string, string> = {
    eclatee: 'Le curseur en bas règle l’écartement. Les câbles suivent les composants. Le shield se soulève au-dessus de la Mega sans être démonté de ses soudures.',
    alimentation: 'Rouge : alimentations. Noir : masses. Vérifiez la masse commune entre la Mega et la NodeMCU.',
    communication: 'SPI vers le RFID, I2C vers l’écran, UART TX1 vers la NodeMCU à travers le pont diviseur.',
    capteurs: 'Deux couples laser + photorésistance (entrée A0, sortie A6) et le capteur à ultrasons de la place PMR (D2).',
    actionneurs: 'Servomoteurs D7 et D6, LED verte A2, LED rouge A4, buzzer D4.',
    schema: 'Schéma généré depuis les mêmes données que la 3D : une sélection d’un côté est reprise de l’autre.',
    animation: 'Choisissez un scénario, puis lecture, pause ou étape par étape.',
    guide: 'Les câbles apparaissent un à un dans l’ordre conseillé. Les étapes barrées sont exclues des instructions validées.',
  };
  return (
    <div className="mode-banner" onClick={() => setHidden(true)} title="Cliquer pour masquer">
      <h3>{m.label}</h3>
      <p>{extra[mode] ?? m.desc}</p>
    </div>
  );
}
