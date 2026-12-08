import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef, type ElementRef } from 'react';
import * as THREE from 'three';
import { CAM_GYM, CAM_INTRO, CAM_PARKING, CAM_SCHOOL, CAM_SITE, type CamPose } from '../config/cameras';
import { useUI } from '../state/ui';

// Caméra unique pour toute l'application : chaque changement de vue est une
// interpolation douce depuis la position courante (pas de rechargement, pas de saut).

function basePose(s: ReturnType<typeof useUI.getState>): CamPose {
  if (s.focus) return s.focus;
  if (s.zone === 'parking') return CAM_PARKING[s.parkingView];
  if (s.zone === 'gym') return CAM_GYM[s.gymMode];
  if (s.zone === 'school') return CAM_SCHOOL;
  return CAM_SITE;
}

// Sur un écran en portrait (téléphone), on recule la caméra pour garder le même champ.
function poseFor(s: ReturnType<typeof useUI.getState>, aspect: number): CamPose {
  const p = basePose(s);
  const k = aspect >= 1.2 || s.focus || (s.zone === 'gym' && s.gymMode === 'interieur') ? 1 : Math.min(2.2, 1.25 / aspect);
  if (k === 1) return p;
  return [p[3] + (p[0] - p[3]) * k, p[4] + (p[1] - p[4]) * k, p[5] + (p[2] - p[5]) * k, p[3], p[4], p[5]];
}

export function CameraRig() {
  const ref = useRef<ElementRef<typeof CameraControls>>(null);
  const zone = useUI((s) => s.zone);
  const pv = useUI((s) => s.parkingView);
  const gm = useUI((s) => s.gymMode);
  const focus = useUI((s) => s.focus);
  const panelOpen = useUI((s) => s.panelOpen);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const intro = useRef(true);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const p = poseFor(useUI.getState(), size.width / size.height);
    if (intro.current) {
      intro.current = false;
      c.setLookAt(...CAM_INTRO, false);
    }
    c.setLookAt(p[0], p[1], p[2], p[3], p[4], p[5], true);
  }, [zone, pv, gm, focus]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const p = poseFor(useUI.getState(), size.width / size.height);
    // Le tableau de bord occupe la droite de l'écran : on décale le cadrage pour que
    // l'installation reste centrée dans la partie visible de la scène.
    const panelPx = zone !== 'site' && panelOpen && size.width > 820 ? 354 : 0;
    const dist = Math.hypot(p[0] - p[3], p[1] - p[4], p[2] - p[5]);
    const halfW = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (size.width / size.height);
    c.setFocalOffset((halfW * panelPx) / size.width, 0, 0, true);
  }, [zone, pv, gm, focus, panelOpen, size.width, size.height, camera]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      smoothTime={0.75}
      draggingSmoothTime={0.12}
      minDistance={3}
      maxDistance={280}
      maxPolarAngle={Math.PI * 0.48}
      dollySpeed={0.7}
      truckSpeed={1.6}
    />
  );
}
