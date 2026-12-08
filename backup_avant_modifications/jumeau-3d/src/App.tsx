import { useEffect } from 'react';
import { startEnvDemo } from './data/env/store';
import { sourceFromUrl, startParkingSource } from './data/parking/sources';
import { SiteScene } from './scene/SiteScene';
import { useUI } from './state/ui';
import { GymPanel } from './ui/GymPanel';
import { HomeOverlay, SchoolCard } from './ui/HomeOverlay';
import { useLabelLayout } from './ui/labelLayout';
import { ParkingPanel } from './ui/ParkingPanel';
import { SensorCard } from './ui/SensorCard';
import { TopBar } from './ui/TopBar';

export default function App() {
  const zone = useUI((s) => s.zone);
  const goSite = useUI((s) => s.goSite);

  useLabelLayout();
  // Les sources de données tournent en continu, quelle que soit la vue affichée.
  useEffect(() => startParkingSource(sourceFromUrl()), []);
  useEffect(() => startEnvDemo(), []);

  return (
    <div className="app">
      <div className="viewport">
        <SiteScene />
      </div>
      <TopBar />
      {zone !== 'site' && (
        <button className="back" onClick={goSite}>
          ← Retour à la vue globale
        </button>
      )}
      <HomeOverlay />
      <ParkingPanel />
      <GymPanel />
      <SensorCard />
      <SchoolCard />
    </div>
  );
}
