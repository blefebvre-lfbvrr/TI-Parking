import { useEffect, useState } from 'react';
import { useParking } from '../data/parking/store';
import { useUI } from '../state/ui';
import { LINK_LABEL, fmtTime } from './format';

function ConnectionChip() {
  const status = useParking((s) => s.status);
  const lastRx = useParking((s) => s.lastRx);
  const age = useParking((s) => s.age);
  const l = LINK_LABEL[status];
  const detail =
    status === 'stale' && age !== null
      ? `depuis ${Math.round(age / 1000)} s`
      : status === 'lost' || status === 'waiting'
        ? `dernière réception ${fmtTime(lastRx)}`
        : `reçu ${fmtTime(lastRx)}`;
  return (
    <div className={`chip ${l.cls}`} title="État de la liaison avec le parking (API /data)">
      <i />
      <div>
        <strong>{l.text}</strong>
        <small>{detail}</small>
      </div>
    </div>
  );
}

function Clock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const h = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(h);
  }, []);
  return <span className="clock">{new Date(now).toLocaleTimeString('fr-FR')}</span>;
}

export function TopBar() {
  const zone = useUI((s) => s.zone);
  const { goSite, goParking, goGym, goSchool, togglePanel, panelOpen, quality, setQuality, people, setPeople } = useUI();
  return (
    <header className="topbar">
      <div className="brand">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <div>
          <strong>Jumeau numérique · Établissement scolaire</strong>
          <small>Parking du personnel &amp; gymnase instrumenté</small>
        </div>
      </div>
      <nav className="nav">
        <button className={zone === 'site' ? 'on' : ''} onClick={goSite}>
          Vue globale
        </button>
        <button className={'primary' + (zone === 'parking' ? ' on' : '')} onClick={() => goParking()}>
          Supervision du parking
        </button>
        <span className="sep" />
        <button className={'secondary' + (zone === 'gym' ? ' on' : '')} onClick={() => goGym()} title="Environnement : gymnase">
          Gymnase
        </button>
        <button className={'secondary' + (zone === 'school' ? ' on' : '')} onClick={goSchool} title="Environnement : bâtiment scolaire">
          École
        </button>
        <span className="sep" />
        <button className={panelOpen ? 'on-soft' : ''} onClick={togglePanel} disabled={zone === 'site' || zone === 'school'} title="Afficher ou réduire le tableau de bord">
          Tableau de bord
        </button>
        <select value={quality} onChange={(e) => setQuality(e.target.value as 'haute' | 'eco')} title="Qualité de rendu">
          <option value="haute">Qualité haute</option>
          <option value="eco">Qualité éco</option>
        </select>
        <select value={people} onChange={(e) => setPeople(e.target.value as 'anime' | 'pause' | 'masque')} title="Personnes animées (simulation visuelle)">
          <option value="anime">Personnes animées</option>
          <option value="pause">Personnes en pause</option>
          <option value="masque">Personnes masquées</option>
        </select>
      </nav>
      <div className="status">
        <ConnectionChip />
        <Clock />
      </div>
    </header>
  );
}
