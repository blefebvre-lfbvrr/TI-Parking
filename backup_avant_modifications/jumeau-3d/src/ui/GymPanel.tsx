import type { CamPose } from '../config/cameras';
import { SENSORS, type SensorDef } from '../config/sensors';
import { CUT_MAX, CUT_MIN, CUT_NONE, GYM } from '../config/site';
import { sensorState, useEnv } from '../data/env/store';
import { STATE_COLORS } from '../scene/sensors/Sensors';
import { useUI, type GymMode } from '../state/ui';
import { fmtNum } from './format';
import { people, usePeople, type Session } from '../data/people/sim';

const SESSION_TEXT: Record<Session, string> = {
  vide: 'Gymnase vide',
  trajet: 'Une classe se rend au gymnase',
  vestiaires: 'Passage aux vestiaires',
  echauffement: 'Mise en place des équipes',
  match: 'Séance de volley-ball en cours',
  fin: 'Fin de séance',
  retour: 'Retour vers l’école',
};

function Activity() {
  const session = usePeople((s) => s.session);
  const score = usePeople((s) => s.score);
  const mode = useUI((s) => s.people);
  return (
    <>
      <h3>
        Activité <span className="tag">simulation visuelle</span>
      </h3>
      <div className="activity">
        <div>
          <strong>{SESSION_TEXT[session]}</strong>
          {session === 'match' && (
            <small>
              Score : <b>{score[0]}</b> (bleus) – <b>{score[1]}</b> (orange)
            </small>
          )}
          {mode !== 'anime' && <small>Personnes {mode === 'pause' ? 'en pause' : 'masquées'} (barre du haut)</small>}
        </div>
        {session === 'vide' && (
          <button className="cta-small" onClick={() => people.startSession(true)}>
            Lancer une séance
          </button>
        )}
        {(session === 'match' || session === 'echauffement') && (
          <button className="cta-small" onClick={() => people.endSession()}>
            Terminer
          </button>
        )}
      </div>
    </>
  );
}

const MODES: { id: GymMode; label: string }[] = [
  { id: 'exterieur', label: 'Extérieur' },
  { id: 'coupe', label: 'Coupe' },
  { id: 'interieur', label: 'Intérieur' },
  { id: 'aerienne', label: 'Aérienne' },
];

// Point de vue rapproché d'un capteur
export function sensorPose(def: SensorDef): CamPose {
  const [x, y, z] = def.position;
  if (def.zone === 'exterieur') return [x + 5, y + 1.8, z + 7, x, y, z];
  let nx = 0, nz = 0;
  if (Math.abs(z - (GYM.z0 + GYM.wall)) < 0.3) nz = 1;
  else if (Math.abs(z - (GYM.z1 - GYM.wall)) < 0.3) nz = -1;
  else if (Math.abs(x - (GYM.x0 + GYM.wall)) < 0.3) nx = 1;
  else nx = -1;
  return [x + nx * 7 + nz * 2.5, y + 1.6, z + nz * 7 + nx * 2.5, x, y, z];
}

export function GymPanel() {
  const zone = useUI((s) => s.zone);
  const mode = useUI((s) => s.gymMode);
  const cut = useUI((s) => s.cutHeight);
  const { goGym, setCut, selectSensor, selectedSensor, panelOpen, togglePanel } = useUI();
  const values = useEnv((s) => s.values);
  if (zone !== 'gym') return null;

  const sliderVal = cut >= CUT_NONE ? CUT_MAX : cut;
  const group = (z: 'interieur' | 'exterieur') => SENSORS.filter((s) => s.zone === z);

  const row = (s: SensorDef) => {
    const st = sensorState(s.id, values);
    const q = s.quantities[0];
    const v = q ? values[q.key]?.value : undefined;
    return (
      <li key={s.id}>
        <button className={selectedSensor === s.id ? 'on' : ''} onClick={() => selectSensor(s.id, sensorPose(s))}>
          <i style={{ background: STATE_COLORS[st] }} />
          <span className="name">{s.name}</span>
          <span className="val">
            {q ? (
              <>
                {fmtNum(v, q.decimals)} <em>{q.unit}</em>
              </>
            ) : (
              <em>{st === 'alerte' ? 'ALERTE' : 'au repos'}</em>
            )}
          </span>
        </button>
      </li>
    );
  };

  return (
    <aside className={'panel' + (panelOpen ? '' : ' collapsed')}>
      <div className="panel-head">
        <div>
          <span className="kicker">Bâtiment instrumenté</span>
          <h2>Gymnase</h2>
        </div>
        <button className="icon" onClick={togglePanel} title={panelOpen ? 'Réduire' : 'Agrandir'}>
          {panelOpen ? '–' : '+'}
        </button>
      </div>
      {panelOpen && (
        <>
          <div className="banner demo">Mesures simulées : aucune trame environnementale n'est encore définie.</div>
          <h3>Mode d'affichage</h3>
          <div className="seg four">
            {MODES.map((m) => (
              <button key={m.id} className={mode === m.id ? 'on' : ''} onClick={() => goGym(m.id)}>
                {m.label}
              </button>
            ))}
          </div>

          <h3>
            Plan de coupe <span className="tag">{cut >= CUT_NONE ? 'aucune coupe' : `${fmtNum(cut, 1)} m`}</span>
          </h3>
          <input
            className="slider"
            type="range"
            min={CUT_MIN}
            max={CUT_MAX}
            step={0.1}
            value={sliderVal}
            onChange={(e) => {
              const h = parseFloat(e.target.value);
              setCut(h >= CUT_MAX - 0.05 ? CUT_NONE : h);
            }}
          />
          <div className="slider-scale">
            <span>Plan à 1,2 m</span>
            <span>Toiture</span>
            <span>Bâtiment entier</span>
          </div>

          <Activity />
          <h3>Capteurs intérieurs</h3>
          <ul className="sensor-list">{group('interieur').map(row)}</ul>
          <h3>Capteurs extérieurs · station météo</h3>
          <ul className="sensor-list">{group('exterieur').map(row)}</ul>
          <p className="footnote">Cliquez sur un capteur, dans la liste ou dans la scène, pour afficher sa fiche.</p>
        </>
      )}
    </aside>
  );
}
