// Transparence d'un groupe : clone les matériaux à la demande, sans toucher aux originaux partagés.
import * as THREE from 'three';

export function applyOpacity(root: THREE.Object3D, opacity: number) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.material || o.userData.noFade) return;
    if (!o.userData.origMat) o.userData.origMat = m.material;
    const orig = o.userData.origMat as THREE.Material | THREE.Material[];
    if (opacity >= 0.999) {
      m.material = orig;
      return;
    }
    if (!o.userData.fadeMat) {
      const mk = (mat: THREE.Material) => {
        const c = mat.clone();
        c.transparent = true;
        c.userData.baseOpacity = mat.opacity;
        return c;
      };
      o.userData.fadeMat = Array.isArray(orig) ? orig.map(mk) : mk(orig);
    }
    const fm = o.userData.fadeMat as THREE.Material | THREE.Material[];
    const set = (mat: THREE.Material) => {
      mat.opacity = (mat.userData.baseOpacity ?? 1) * opacity;
      mat.depthWrite = opacity > 0.6;
    };
    if (Array.isArray(fm)) fm.forEach(set);
    else set(fm);
    m.material = fm;
  });
}
