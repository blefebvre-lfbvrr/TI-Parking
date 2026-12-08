import { useFrame } from '@react-three/fiber';
import { CUT_NONE } from '../../config/site';
import { useUI } from '../../state/ui';
import { cutPlane } from '../materials';
import { IndoorSensors } from '../sensors/Sensors';
import { GymInterior } from './GymInterior';
import { GymShell } from './GymShell';

// Pilote le plan de coupe : la hauteur affichée rejoint progressivement la hauteur
// demandée (mode d'affichage ou curseur), ce qui donne une transition fluide.
function CutController() {
  useFrame((_, dt) => {
    const target = useUI.getState().cutHeight;
    const cur = cutPlane.constant;
    // Au-delà du faîtage, inutile d'interpoler : on saute directement
    if (target >= CUT_NONE && cur > 12) {
      cutPlane.constant = target;
      return;
    }
    const from = cur > 12 ? 12 : cur;
    const to = target > 12 ? 12.5 : target;
    let next = from + (to - from) * (1 - Math.exp(-3.2 * dt));
    if (target >= CUT_NONE && next > 12.4) next = target;
    cutPlane.constant = next;
  });
  return null;
}

export function Gymnasium() {
  return (
    <group>
      <CutController />
      <GymShell />
      <GymInterior />
      <IndoorSensors />
    </group>
  );
}
