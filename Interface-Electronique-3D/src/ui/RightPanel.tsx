import { ChevronLeft, ChevronRight, X, TriangleAlert, Ban, RotateCcw, SkipBack, SkipForward, Play, Pause } from 'lucide-react';
import { useUI } from '../state/store';
import { COMPONENTS, COMPONENT_MAP } from '../data/components';
import { CONNECTIONS, CONNECTION_MAP } from '../data/connections';
import { ANOMALIES } from '../data/anomalies';
import { SCENARIOS } from '../data/scenarios';
import { GUIDE } from '../data/guide';
import { endpointLabel } from '../lib/graph';
import { effectsFor } from '../scene/effects';
import { MODES } from './TopBar';
import { ComponentSheet, ConnectionSheet, PinSheet, AnomalySheet, TOTAL_CONNECTIONS } from './Sheets';
import { StatusBadge } from './common';

export function RightPanel() {
  const open = useUI((s) => s.rightOpen);
  const set = useUI((s) => s.set);
  const selection = useUI((s) => s.selection);
  const mode = useUI((s) => s.mode);
  const select = useUI((s) => s.select);

  let title = 'Informations';
  let body: React.ReactNode;
  if (selection?.type === 'component' && COMPONENT_MAP.has(selection.id)) {
    title = 'Fiche composant';
    body = <ComponentSheet id={selection.id} />;
  } else if (selection?.type === 'connection' && CONNECTION_MAP.has(selection.id)) {
    title = 'Fiche branchement';
    body = <ConnectionSheet id={selection.id} />;
  } else if (selection?.type === 'pin') {
    title = 'Fiche broche';
    body = <PinSheet c={selection.c} p={selection.p} />;
  } else if (selection?.type === 'anomaly') {
    title = 'Point de vigilance';
    body = <AnomalySheet id={selection.id} />;
  } else if (mode === 'animation') {
    title = 'Scénario animé';
    body = <ScenarioPanel />;
  } else if (mode === 'guide') {
    title = 'Guide de câblage';
    body = <GuidePanel />;
  } else {
    body = <Overview />;
  }

  return (
    <aside className={`panel right ${open ? '' : 'collapsed'}`}>
      <button className="collapse-tab" title={open ? 'Replier' : 'Déplier'} onClick={() => set({ rightOpen: !open })}>
        {open ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
      <div className="panel-head">
        <span>{title}</span>
        {selection && (
          <button className="btn small ghost" onClick={() => select(null)} title="Fermer la fiche (Échap)">
            <X size={13} /> {mode === 'animation' ? 'Retour au scénario' : mode === 'guide' ? 'Retour au guide' : 'Fermer'}
          </button>
        )}
      </div>
      <div className="panel-body" key={JSON.stringify(selection) + mode}>
        {body}
      </div>
    </aside>
  );
}

function Overview() {
  const mode = useUI((s) => s.mode);
  const select = useUI((s) => s.select);
  const m = MODES.find((x) => x.id === mode)!;
  const nVerify = CONNECTIONS.filter((c) => c.cable !== 'insertion' && c.status === 'a_verifier').length;
  const nConf = CONNECTIONS.filter((c) => c.cable !== 'insertion' && c.status === 'confirme').length;
  const nDed = TOTAL_CONNECTIONS - nVerify - nConf;
  return (
    <>
      <div className="sheet-title">{m.label}</div>
      <p className="para">{m.desc}</p>
      <div className="callout info">
        Cliquez un composant, un câble ou une broche dans la vue 3D (ou dans le schéma 2D) pour afficher sa fiche. Survolez un câble pour voir ses deux extrémités.
      </div>
      <div className="section-title">Le système en chiffres</div>
      <table className="spec-table">
        <tbody>
          <tr>
            <td>Composants représentés</td>
            <td>{COMPONENTS.length}</td>
          </tr>
          <tr>
            <td>Branchements (câbles)</td>
            <td>{TOTAL_CONNECTIONS}</td>
          </tr>
          <tr>
            <td>
              <StatusBadge status="confirme" short />
            </td>
            <td>{nConf} : schéma et code concordent</td>
          </tr>
          <tr>
            <td>
              <StatusBadge status="deduit" short />
            </td>
            <td>{nDed} : une seule source ou déduction</td>
          </tr>
          <tr>
            <td>
              <StatusBadge status="a_verifier" short />
            </td>
            <td>{nVerify} : hypothèse à contrôler</td>
          </tr>
        </tbody>
      </table>
      <div className="section-title">Architecture retenue (code v4)</div>
      <ul className="list">
        <li>Une seule Arduino Mega 2560 avec un shield Grove gère l’accès, la détection et l’affichage.</li>
        <li>Une NodeMCU ESP8266 reçoit l’état par liaison série (TX1, 9600 bauds) à travers un pont diviseur 1 kΩ / 2 kΩ, puis le sert en Wi-Fi.</li>
        <li>Deux barrières (entrée D7, sortie D6), chacune avec un laser et une photorésistance (A0, A6).</li>
        <li>Une place PMR surveillée par un capteur à ultrasons à une seule broche de signal (D2).</li>
      </ul>
      <div className="callout warn">
        <TriangleAlert size={13} /> Le cahier des charges parle de « deux capteurs infrarouges ». Le code et le schéma fournis utilisent des couples laser + photorésistance : rien
        d’autre n’a été inventé. Voir les points de vigilance.
      </div>
      <div className="section-title">Points de vigilance prioritaires</div>
      {ANOMALIES.filter((a) => a.level !== 'info')
        .slice(0, 6)
        .map((a) => (
          <div key={a.id} className={`callout ${a.level === 'danger' ? 'danger' : 'warn'}`} style={{ cursor: 'pointer' }} onClick={() => select({ type: 'anomaly', id: a.id })}>
            {a.title}
          </div>
        ))}
    </>
  );
}

// ------------------------------------------------------------------ scénarios
export function ScenarioPanel() {
  const scenarioId = useUI((s) => s.scenarioId);
  const step = useUI((s) => s.scenarioStep);
  const playing = useUI((s) => s.playing);
  const set = useUI((s) => s.set);
  const sc = SCENARIOS.find((s) => s.id === scenarioId)!;
  const st = sc.steps[step];
  const fx = effectsFor(scenarioId, step);
  return (
    <>
      <div className="chips" style={{ marginBottom: 10 }}>
        {SCENARIOS.map((s) => (
          <button key={s.id} className={`btn small ${s.id === scenarioId ? 'primary' : ''}`} onClick={() => set({ scenarioId: s.id, scenarioStep: 0, playing: false, selection: null })}>
            {s.title}
          </button>
        ))}
      </div>
      <p className="para muted">{sc.summary}</p>
      <div className="btn-row">
        <button className="btn small" onClick={() => set({ scenarioStep: Math.max(0, step - 1), playing: false })} disabled={step === 0}>
          <SkipBack size={13} /> Précédente
        </button>
        <button className="btn small primary" onClick={() => set({ playing: !playing })}>
          {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Pause' : 'Lecture'}
        </button>
        <button className="btn small" onClick={() => set({ scenarioStep: Math.min(sc.steps.length - 1, step + 1), playing: false })} disabled={step === sc.steps.length - 1}>
          Suivante <SkipForward size={13} />
        </button>
        <button className="btn small ghost" onClick={() => set({ scenarioStep: 0, playing: false })}>
          <RotateCcw size={13} /> Recommencer
        </button>
      </div>
      <div className="progress" style={{ marginTop: 10 }}>
        <div style={{ width: `${((step + 1) / sc.steps.length) * 100}%` }} />
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <div style={{ fontWeight: 650 }}>
          Étape {step + 1} / {sc.steps.length} · {st.title}
        </div>
        <p className="para" style={{ marginBottom: 6 }}>
          {st.text}
        </p>
        {Object.entries(st.roles).map(([id, r]) => (
          <div className="role" key={id}>
            <b>{COMPONENT_MAP.get(id)?.short ?? id}</b> : {r}
          </div>
        ))}
        {st.code && <div className="code">{st.code}</div>}
        {fx.json && (
          <>
            <div className="muted small" style={{ marginTop: 8 }}>
              Trame JSON transmise (exemple fidèle au format du code) :
            </div>
            <div className="code json">{fx.json}</div>
          </>
        )}
      </div>
      <div className="steps">
        {sc.steps.map((s, i) => (
          <div key={i} className={`step ${i === step ? 'current' : i < step ? 'done' : ''}`} onClick={() => set({ scenarioStep: i, playing: false })}>
            <span className="n">{i + 1}</span>
            <span>{s.title}</span>
          </div>
        ))}
      </div>
      <div className="section-title">Sources</div>
      <ul className="list">
        {sc.sources.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className="muted small">Les impulsions lumineuses représentent le trajet logique de l’information, pas une simulation électrique.</p>
    </>
  );
}

// ------------------------------------------------------------------ guide
export function GuidePanel() {
  const step = useUI((s) => s.guideStep);
  const set = useUI((s) => s.set);
  const select = useUI((s) => s.select);
  const g = GUIDE[step];
  return (
    <>
      <div className="callout danger">Câbler uniquement hors tension (USB débranchés). Ce guide est pédagogique : il n’a pas été validé sur le matériel réel.</div>
      <div className="progress">
        <div style={{ width: `${((step + 1) / GUIDE.length) * 100}%` }} />
      </div>
      <div className="muted small" style={{ marginTop: 4 }}>
        Étape {step + 1} sur {GUIDE.length}
      </div>
      <div className="btn-row" style={{ marginTop: 8 }}>
        <button className="btn small" disabled={step === 0} onClick={() => set({ guideStep: step - 1 })}>
          <SkipBack size={13} /> Précédente
        </button>
        <button className="btn small primary" disabled={step === GUIDE.length - 1} onClick={() => set({ guideStep: step + 1 })}>
          Suivante <SkipForward size={13} />
        </button>
        <button className="btn small ghost" onClick={() => set({ guideStep: 0 })}>
          <RotateCcw size={13} /> Recommencer
        </button>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <div style={{ fontWeight: 650, display: 'flex', gap: 6, alignItems: 'center' }}>
          {g.excluded && <Ban size={14} color="#f87171" />}
          {g.title}
        </div>
        {g.excluded && (
          <div className="callout danger" style={{ marginTop: 8 }}>
            Étape exclue des instructions validées : branchement non confirmé ou à risque. Affichée à titre d’information seulement.
          </div>
        )}
        <p className="para">{g.text}</p>
        {g.connections.map((id) => {
          const c = CONNECTION_MAP.get(id);
          if (!c) return null;
          return (
            <div key={id} className="conn-row" onClick={() => select({ type: 'connection', id })}>
              <span style={{ flex: 1 }}>
                {endpointLabel(c.from)} <span className="arrow">→</span> {endpointLabel(c.to)}
              </span>
              <StatusBadge status={c.status} short />
            </div>
          );
        })}
        {g.warnings?.map((w) => (
          <div key={w} className="callout warn">
            <TriangleAlert size={12} /> {w}
          </div>
        ))}
      </div>
      <div className="steps">
        {GUIDE.map((s, i) => (
          <div key={i} className={`step ${i === step ? 'current' : i < step ? 'done' : ''}`} onClick={() => set({ guideStep: i })}>
            <span className="n">{i + 1}</span>
            <span style={{ textDecoration: s.excluded ? 'line-through' : undefined, opacity: s.excluded ? 0.7 : 1 }}>{s.title}</span>
          </div>
        ))}
      </div>
    </>
  );
}
