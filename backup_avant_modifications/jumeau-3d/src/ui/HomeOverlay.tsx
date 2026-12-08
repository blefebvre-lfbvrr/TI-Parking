import { useParking } from '../data/parking/store';
import { useUI } from '../state/ui';

// Vue d'ensemble : un seul encart, qui met en avant la supervision du parking.
// Le gymnase et le bâtiment scolaire s'ouvrent en cliquant directement dessus.
export function HomeOverlay() {
  const zone = useUI((s) => s.zone);
  const hover = useUI((s) => s.hoverZone);
  const setHover = useUI((s) => s.setHover);
  const goParking = useUI((s) => s.goParking);
  const frame = useParking((s) => s.frame);
  const source = useParking((s) => s.source);
  const status = useParking((s) => s.status);
  if (zone !== 'site') return null;
  const libres = frame ? frame.places.filter((v) => !v).length : null;
  const pmr = frame ? (frame.pmr[0] ? 'occupée' : 'libre') : null;
  const summary = !frame
    ? 'En attente des données'
    : source === 'demo'
      ? `${libres} places libres sur ${frame.places.length} · PMR ${pmr} · simulation`
      : status === 'connected'
        ? `Place PMR ${pmr} (mesure IR) · ${frame.nb} véhicule(s) compté(s)`
        : 'Liaison avec le parking interrompue';
  return (
    <div className="home-intro">
      <span className="kicker">Établissement scolaire · jumeau numérique</span>
      <h1>Vue d'ensemble</h1>
      <p>Bâtiment scolaire à l'ouest, cour centrale avec le parking, gymnase à l'est ; accès depuis la route principale.</p>
      <button
        className={'cta-primary' + (hover === 'parking' ? ' hot' : '')}
        onClick={() => goParking()}
        onMouseEnter={() => setHover('parking')}
        onMouseLeave={() => setHover(null)}
      >
        <span className="cta-kicker">Projet 4 · parking intelligent</span>
        <strong>SUPERVISION DU PARKING</strong>
        <span className="cta-sub">{summary}</span>
      </button>
      <p className="secondary-hint">Gymnase et bâtiment scolaire : cliquez directement sur les bâtiments.</p>
      <ul className="hints">
        <li>
          <kbd>Clic gauche</kbd> rotation
        </li>
        <li>
          <kbd>Clic droit</kbd> déplacement
        </li>
        <li>
          <kbd>Molette</kbd> zoom
        </li>
      </ul>
    </div>
  );
}

// Fiche succincte du bâtiment scolaire (contexte architectural uniquement)
export function SchoolCard() {
  const zone = useUI((s) => s.zone);
  const goParking = useUI((s) => s.goParking);
  if (zone !== 'school') return null;
  return (
    <aside className="zone-card">
      <span className="kicker">Environnement du parking</span>
      <h2>Bâtiment scolaire</h2>
      <p>Aile des classes en R+1, aile nord, hall vitré et préau, côté cour. Représentation extérieure uniquement, sans capteur.</p>
      <p className="muted">Les couloirs vitrés côté cour laissent voir des élèves et du personnel : animation visuelle simulée, sans lien avec des mesures.</p>
      <button className="cta-small" onClick={() => goParking()}>
        Supervision du parking →
      </button>
    </aside>
  );
}
