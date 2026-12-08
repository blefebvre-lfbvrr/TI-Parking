import type { CamPose } from '../config/cameras';
import { PARKING_SENSORS, type ParkingSensorDef } from '../config/sensors';
import { useParking } from '../data/parking/store';
import { EVENT_TEXT } from '../data/parking/types';
import { useBarrierOpen, useTraffic } from '../data/traffic/store';
import { SPACE_COLORS } from '../scene/parking/ParkingLot';
import { useUI, type ParkingView } from '../state/ui';
import { fmtTime } from './format';

const VIEWS: { id: ParkingView; label: string }[] = [
  { id: 'global', label: 'Vue globale' },
  { id: 'places', label: 'Places' },
  { id: 'entree', label: 'Entrée / sortie' },
  { id: 'circulation', label: 'Circulation' },
  { id: 'aerienne', label: 'Aérienne' },
];

export function parkingSensorPose(d: ParkingSensorDef): CamPose {
  const [x, y, z] = d.position;
  return [x + 4.5, y + 2.8, z + 6.5, x, y, z];
}

export function ParkingPanel() {
  const zone = useUI((s) => s.zone);
  const view = useUI((s) => s.parkingView);
  const goParking = useUI((s) => s.goParking);
  const open = useUI((s) => s.panelOpen);
  const togglePanel = useUI((s) => s.togglePanel);
  const selected = useUI((s) => s.selectedSensor);
  const selectSensor = useUI((s) => s.selectSensor);
  const { frame, status, journal, missed, source, counts } = useParking();
  const irCut = useTraffic((s) => s.irEntreeCoupe);
  const moving = useTraffic((s) => s.enCirculation);
  const entreeOpen = useBarrierOpen('entree');
  const sortieOpen = useBarrierOpen('sortie');
  if (zone !== 'parking') return null;

  const demo = source === 'demo';
  const fresh = status === 'connected' || status === 'demo';
  const nP = frame?.places.length ?? 0;
  const nM = frame?.pmr.length ?? 0;
  const libP = frame ? frame.places.filter((v) => !v).length : null;
  const libM = frame ? frame.pmr.filter((v) => !v).length : null;
  const last = journal[0];
  const lastEntree = journal.find((j) => j.evt === 'entree');
  const origin = demo ? 'simulé' : 'mesuré · capteur IR';
  const pmrText = libM === null ? '–' : nM === 1 ? (libM ? 'Libre' : 'Occupée') : `${libM} / ${nM}`;

  return (
    <aside className={'panel' + (open ? '' : ' collapsed')}>
      <div className="panel-head">
        <div>
          <span className="kicker">Supervision</span>
          <h2>Parking du personnel</h2>
        </div>
        <button className="icon" onClick={togglePanel} title={open ? 'Réduire' : 'Agrandir'}>
          {open ? '–' : '+'}
        </button>
      </div>
      {open && (
        <>
          {!fresh && <div className="banner warn">Données non actualisées : valeurs affichées = dernières reçues.</div>}
          {demo ? (
            <div className="banner demo">Mode démonstration : circulation, occupation et barrières simulées.</div>
          ) : (
            <div className="banner info">Mode réel : seule la place PMR est mesurée. Les places ordinaires n'ont pas de capteur.</div>
          )}
          <div className="kpis">
            <div className="kpi">
              <span>Places ordinaires libres</span>
              {demo ? (
                <strong className={libP === 0 && nP > 0 ? 'bad' : ''}>
                  {libP ?? '–'}
                  <em>/ {nP}</em>
                </strong>
              ) : (
                <strong className="muted-val small">Non mesuré</strong>
              )}
              <small>{demo ? 'simulé' : 'aucun capteur sur ces places'}</small>
            </div>
            <div className="kpi">
              <span>Place PMR</span>
              <strong className={libM === 0 && nM > 0 ? 'bad' : 'ok'}>{pmrText}</strong>
              <small>{origin}</small>
            </div>
            <div className="kpi">
              <span>Véhicules présents</span>
              <strong>{frame?.nb ?? '–'}</strong>
              <small>compteur de la trame (nb)</small>
            </div>
            <div className="kpi">
              <span>{demo ? 'En circulation' : 'Dernier passage IR'}</span>
              <strong className={demo ? '' : 'evt'}>{demo ? moving : lastEntree ? fmtTime(lastEntree.receivedAt) : '—'}</strong>
              <small>{demo ? 'véhicules simulés' : "événement « entree »"}</small>
            </div>
            <div className="kpi">
              <span>Barrière d'entrée</span>
              <strong className={entreeOpen ? 'ok' : ''}>{frame ? (entreeOpen ? 'Ouverte' : 'Fermée') : '–'}</strong>
              <small>{demo ? 'simulée' : 'déduite (champ bar)'}</small>
            </div>
            <div className="kpi">
              <span>Barrière de sortie</span>
              <strong className={sortieOpen ? 'ok' : ''}>{frame ? (sortieOpen ? 'Ouverte' : 'Fermée') : '–'}</strong>
              <small>{demo ? 'simulée' : 'déduite (champ bar)'}</small>
            </div>
            <div className="kpi wide counts">
              <span>Entrées / sorties comptées</span>
              <strong>
                {counts.entree ?? 0} <em>entrées</em> · {counts.sortie ?? 0} <em>sorties</em>
              </strong>
              <small>
                d'après les événements reçus depuis l'ouverture{(counts.refus ?? 0) + (counts.complet ?? 0) > 0 ? ` · ${(counts.refus ?? 0) + (counts.complet ?? 0)} refus` : ''}
              </small>
            </div>
            <div className="kpi wide">
              <span>Dernier événement</span>
              <strong className="evt">{last ? EVENT_TEXT[last.evt] ?? last.evt : 'Aucun'}</strong>
              {last && <small>reçu à {fmtTime(last.receivedAt)}</small>}
            </div>
          </div>

          <div className="legend">
            <span><i style={{ background: SPACE_COLORS.libre }} /> Libre</span>
            <span><i style={{ background: SPACE_COLORS.occupee }} /> Occupée</span>
            <span><i style={{ background: SPACE_COLORS.pmr }} /> PMR libre</span>
            {!demo && <span><i style={{ background: SPACE_COLORS.nonsurv }} /> Non surveillée</span>}
            <span><i style={{ background: SPACE_COLORS.inconnu }} /> État inconnu</span>
          </div>

          <h3>Capteurs infrarouges</h3>
          <ul className="sensor-list">
            {PARKING_SENSORS.map((d) => {
              const val =
                d.id === 'ir_entree'
                  ? demo
                    ? irCut ? 'faisceau coupé' : 'faisceau libre'
                    : lastEntree ? `passage ${fmtTime(lastEntree.receivedAt)}` : 'aucun passage'
                  : pmrText;
              return (
                <li key={d.id}>
                  <button className={selected === d.id ? 'on' : ''} onClick={() => selectSensor(d.id, parkingSensorPose(d))}>
                    <i style={{ background: fresh ? (d.id === 'ir_entree' && demo && irCut ? '#e0503f' : '#3aa7b8') : '#8a9096' }} />
                    <span className="name">{d.name}</span>
                    <span className="val">
                      <em>{val}</em>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <h3>Points de vue</h3>
          <div className="seg">
            {VIEWS.map((v) => (
              <button key={v.id} className={view === v.id ? 'on' : ''} onClick={() => goParking(v.id)}>
                {v.label}
              </button>
            ))}
          </div>

          <h3>
            Derniers mouvements {missed > 0 && <span className="tag warn">{missed} non reçu(s)</span>}
          </h3>
          <ul className="journal">
            {journal.length === 0 && <li className="muted">Aucun mouvement pour l'instant</li>}
            {journal.slice(0, 6).map((j) => (
              <li key={j.id + '-' + j.receivedAt}>
                <time>{fmtTime(j.receivedAt)}</time>
                {EVENT_TEXT[j.evt] ?? j.evt}
              </li>
            ))}
          </ul>
          <p className="footnote">
            {demo
              ? 'Les trajectoires des véhicules sont simulées : aucun capteur ne mesure leur position.'
              : "Mode réel : aucune trajectoire n'est animée, faute de données de position. La trame ne transmet qu'un état de barrière (bar), attribué à l'entrée ou à la sortie selon le dernier événement."}
          </p>
        </>
      )}
    </aside>
  );
}
