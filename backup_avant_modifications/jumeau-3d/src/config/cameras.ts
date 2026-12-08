// Points de vue de la caméra : [position x, y, z, cible x, y, z].
// Les transitions sont interpolées par CameraControls (aucune coupure brutale).

export type CamPose = [number, number, number, number, number, number];

export const CAM_SITE: CamPose = [-12, 124, 116, -38, 0, -8];

export const CAM_PARKING: Record<string, CamPose> = {
  global: [-22, 34, 52, -49, 0, 12],
  places: [-54, 9, 19, -54, 0.5, 2.5],
  entree: [-31, 7.5, 43, -40.5, 0.8, 23.5],
  circulation: [-12, 17, 60, -44, 0, 20],
  aerienne: [-50, 78, 16.5, -50, 0, 16],
};

export const CAM_GYM: Record<string, CamPose> = {
  exterieur: [46, 24, 44, 6, 3, -5],
  coupe: [40, 36, 34, 7, 1.5, -5],
  interieur: [-3, 4.6, 3.5, 12, 2, -9],
  aerienne: [7, 72, -4.5, 7, 0, -5],
};

// Bâtiment scolaire, vu depuis la cour (façade vitrée des couloirs)
export const CAM_SCHOOL: CamPose = [-58, 15, 22, -88, 3.5, -5];

// Point de départ de l'animation d'introduction (au chargement).
export const CAM_INTRO: CamPose = [110, 190, 250, -38, 0, -8];
