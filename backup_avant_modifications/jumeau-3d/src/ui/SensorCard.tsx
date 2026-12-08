import { PARKING_SENSORS, SENSORS } from '../config/sensors';
import { quantityState, sensorState, useEnv } from '../data/env/store';
import { useParking } from '../data/parking/store';
import { useTraffic } from '../data/traffic/store';
import { STATE_COLORS } from '../scene/sensors/Sensors';
import { useUI } from '../state/ui';
import { fmtNum, fmtTime } from './format';

const STATE_TEXT = { normal: 'Fonctionnement normal', alerte: 'Seuil dépassé', indisponible: 'Indisponible' } as const;

// Fiche d'un des deux capteurs infrarouges du parking
function ParkingSensorCard({ id }: { id: string }) {
  const def = PARKING_SENSORS.find((s) => s.id === id)!;
  const selectSensor = useUI((s) => s.selectSensor);
  const { frame, status, source, lastRx, journal } = useParking();
  const ir = useTraffic();
  const demo = source === 'demo';
  const ok = status === 'connected' || status === 'demo';
  const lastEntree = journal.find((j) => j.evt === 'entree');
  const pmrOcc = frame?.pmr[0];
  const etat = !ok ? 'Indisponible ou données anciennes' : demo ? 'Fonctionnement simulé' : 'Fonctionnel (trames reçues)';
  return (
    <section className="sensor-card">
      <header>
        <div>
          <span className="kicker">Capteur du parking · technologie infrarouge</span>
          <h2>{def.name}</h2>
        </div>
        <button className="icon" onClick={() => selectSensor(null)} title="Fermer">
          ×
        </button>
      </header>
      <dl>
        <dt>Type</dt>
        <dd>{def.type}</dd>
        <dt>Fonction</dt>
        <dd>{def.role}</dd>
        <dt>Localisation</dt>
        <dd>{def.location}</dd>
        <dt>État</dt>
        <dd>
          <span className="state" style={{ color: ok ? STATE_COLORS.normal : STATE_COLORS.indisponible }}>
            ● {etat}
          </span>
        </dd>
      </dl>
      <div className="readings">
        {id === 'ir_entree' ? (
          <>
            <div className={'reading' + (demo && ir.irEntreeCoupe ? ' alert' : '')}>
              <span>Faisceau infrarouge</span>
              <strong>{demo ? (ir.irEntreeCoupe ? 'Coupé · véhicule détecté' : 'Libre') : 'Non transmis'}</strong>
              {!demo && <small>L'état instantané du faisceau ne figure pas dans la trame /data.</small>}
            </div>
            <div className="reading">
              <span>Dernier passage détecté</span>
              <strong>{fmtTime(demo ? ir.lastIrEntree : lastEntree?.receivedAt ?? null)}</strong>
              <small>{demo ? `${ir.irEntreeCount} entrée(s) comptée(s) depuis le démarrage` : `Véhicules comptés (nb) : ${frame?.nb ?? '—'}`}</small>
            </div>
          </>
        ) : (
          <div className={'reading' + (pmrOcc ? ' alert' : '')}>
            <span>Place PMR</span>
            <strong>{pmrOcc === undefined ? '—' : pmrOcc ? 'Occupée' : 'Libre'}</strong>
            <small>{demo ? 'Présence simulée par la circulation de démonstration' : 'Présence mesurée par le capteur IR (champ pmr de la trame)'}</small>
          </div>
        )}
      </div>
      <footer>
        <span className={'tag ' + (demo ? 'demo' : '')}>{demo ? 'SIMULÉ' : 'MESURÉ'}</span>
        <span>Dernière réception à {fmtTime(lastRx)}</span>
      </footer>
    </section>
  );
}

// Fiche d'information d'un capteur
export function SensorCard() {
  const id = useUI((s) => s.selectedSensor);
  const zone = useUI((s) => s.zone);
  const selectSensor = useUI((s) => s.selectSensor);
  const values = useEnv((s) => s.values);
  if (id && zone === 'parking' && PARKING_SENSORS.some((s) => s.id === id)) return <ParkingSensorCard id={id} />;
  const def = SENSORS.find((s) => s.id === id);
  if (!def || zone !== 'gym') return null;
  const st = sensorState(def.id, values);
  const at = def.quantities.length ? values[def.quantities[0].key]?.at : values.son?.at;
  return (
    <section className="sensor-card">
      <header>
        <div>
          <span className="kicker">{def.zone === 'interieur' ? 'Capteur intérieur' : 'Capteur extérieur'}</span>
          <h2>{def.name}</h2>
        </div>
        <button className="icon" onClick={() => selectSensor(null)} title="Fermer">
          ×
        </button>
      </header>
      <dl>
        <dt>Type</dt>
        <dd>{def.type}</dd>
        <dt>Fonction</dt>
        <dd>{def.role}</dd>
        <dt>Localisation</dt>
        <dd>{def.location}</dd>
        <dt>État</dt>
        <dd>
          <span className="state" style={{ color: STATE_COLORS[st] }}>
            ● {STATE_TEXT[st]}
          </span>
        </dd>
      </dl>
      <div className="readings">
        {def.quantities.map((q) => {
          const v = values[q.key]?.value;
          const qs = quantityState(q.key, v);
          return (
            <div key={q.key} className={'reading' + (qs === 'alerte' ? ' alert' : '')}>
              <span>{q.label}</span>
              <strong>
                {fmtNum(v, q.decimals)} <em>{q.unit}</em>
              </strong>
              {q.threshold !== undefined && <small>Seuil d'alerte : {q.threshold} {q.unit}</small>}
              {q.note && <small>{q.note}</small>}
            </div>
          );
        })}
        {def.quantities.length === 0 && (
          <div className={'reading' + (st === 'alerte' ? ' alert' : '')}>
            <span>Signalisation</span>
            <strong>{st === 'alerte' ? 'Buzzer et LED actifs' : 'Au repos'}</strong>
            <small>Déclenchée si le bruit dépasse 80 dB ou si l'air se dégrade</small>
          </div>
        )}
      </div>
      <footer>
        <span className="tag demo">SIMULÉ</span>
        <span>Dernière valeur à {fmtTime(at ?? null)}</span>
        <span className="muted">Historique : prévu à l'étape 5</span>
      </footer>
    </section>
  );
}
