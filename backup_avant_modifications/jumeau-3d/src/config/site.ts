// Géométrie du site, en mètres. Repère : x vers l'est, y vers le haut, z vers le sud.
// Toutes les positions 3D (bâtiments, voies, capteurs) dérivent de ce fichier :
// c'est lui qu'il faut modifier pour faire évoluer l'implantation.

export type Vec3 = [number, number, number];

// Organisation de l'établissement, d'ouest en est :
//   bâtiment scolaire  |  cour centrale avec le parking  |  gymnase
// La route principale longe le site au sud ; l'accès au parking s'en détache.
export const SITE = {
  parcel: { x0: -112, x1: 40, z0: -56, z1: 34 },
  sidewalkN: { z0: 34, z1: 36.5 },
  street: { z0: 36.5, z1: 44.5 },
  sidewalkS: { z0: 44.5, z1: 47 },
};

// Voies de la route principale (circulation à droite)
export const ROAD = {
  westboundZ: 38.5, // voie vers l'ouest (côté établissement)
  eastboundZ: 42.5, // voie vers l'est
  xMin: -260,
  xMax: 160,
};

// Cour centrale pavée, entre l'école (ouest) et le gymnase (est)
export const COURT = { x0: -80, x1: -17, z0: -34, z1: 30 };

// ---------------------------------------------------------------------------
// Parking : accès à deux voies séparées par une ligne pointillée (entrée à l'est,
// sortie à l'ouest), une barrière par voie, puis une allée desservant une rangée
// de places. Le nombre de places suit la trame /data.
// ---------------------------------------------------------------------------
export const PARKING = {
  placeW: 2.5, // largeur d'une place ordinaire
  placeD: 5.0, // profondeur d'une place
  pmrW: 3.3, // largeur d'une place PMR (bande latérale comprise)
  accessX: -40, // axe de l'accès (ligne centrale pointillée)
  laneOffset: 2.25, // distance axe de voie / ligne centrale
  pavedHalf: 3.85, // demi-largeur de la chaussée d'accès
  islandHalf: 0.6, // demi-largeur de l'îlot central (zone des barrières)
  islandZ0: 19.6,
  islandZ1: 28.6,
  rowEastX: -47.5, // extrémité est de la rangée de places
  rowBackZ: 0, // fond des places (butées)
  rowFrontZ: 5, // avant des places
  aisleNorthZ: 6.6, // file nord de l'allée (vers l'ouest, desserte des places)
  aisleSouthZ: 10.2, // file sud de l'allée (vers l'est, retour vers la sortie)
  aisleZ1: 12, // bord sud de l'allée
  barrierZ: 24, // axe des deux barrières
  usOffset: 1.5, // ultrasons de part et d'autre de chaque barrière
  reverseRoom: 6.6, // dégagement à l'ouest pour les manœuvres de sortie
  defaultPlaces: 4, // valeurs du simulateur Mega, en attendant la trame réelle
  defaultPmr: 1,
};

export interface SpaceDef {
  key: string;
  kind: 'normal' | 'pmr';
  index: number; // position dans le tableau "places" ou "pmr" de la trame
  label: string;
  x0: number;
  x1: number;
  cx: number;
  width: number;
}

export interface ParkingLayout {
  spaces: SpaceDef[];
  lotX0: number;
  lotX1: number;
  accessX0: number; // bord ouest de la chaussée d'accès
  accessX1: number; // bord est
  entryX: number; // axe de la voie d'entrée
  exitX: number; // axe de la voie de sortie
}

export function parkingLayout(nPlaces: number, nPmr: number): ParkingLayout {
  const total = nPlaces * PARKING.placeW + nPmr * PARKING.pmrW;
  const spaces: SpaceDef[] = [];
  let x = PARKING.rowEastX - total;
  for (let i = 0; i < nPlaces; i++) {
    const w = PARKING.placeW;
    spaces.push({ key: `P${i + 1}`, kind: 'normal', index: i, label: `P${i + 1}`, x0: x, x1: x + w, cx: x + w / 2, width: w });
    x += w;
  }
  // Les places PMR sont placées au plus près de l'accès piéton de la cour.
  for (let j = 0; j < nPmr; j++) {
    const w = PARKING.pmrW;
    spaces.push({ key: `PMR${j + 1}`, kind: 'pmr', index: j, label: `PMR${j + 1}`, x0: x, x1: x + w, cx: x + w / 2, width: w });
    x += w;
  }
  const accessX0 = PARKING.accessX - PARKING.pavedHalf;
  const accessX1 = PARKING.accessX + PARKING.pavedHalf;
  const lotX0 = (spaces[0]?.x0 ?? PARKING.rowEastX) - PARKING.reverseRoom;
  return {
    spaces,
    lotX0,
    lotX1: accessX1,
    accessX0,
    accessX1,
    entryX: PARKING.accessX + PARKING.laneOffset,
    exitX: PARKING.accessX - PARKING.laneOffset,
  };
}

// ---------------------------------------------------------------------------
// Bâtiment scolaire (représenté uniquement de l'extérieur)
// ---------------------------------------------------------------------------
export const SCHOOL = {
  main: { x0: -102, x1: -84, z0: -34, z1: 22, h: 7.6 }, // aile des classes, R+1
  north: { x0: -102, x1: -56, z0: -46, z1: -34, h: 7.6 }, // aile nord (administration, restauration)
  hall: { x0: -84, x1: -80, z0: -8, z1: 2, h: 4.4 }, // hall d'entrée vitré, côté cour
  preau: { x0: -84, x1: -78.5, z0: 8, z1: 20, h: 3.3 }, // préau couvert
  floors: [
    [1.0, 2.7],
    [4.7, 6.4],
  ] as [number, number][], // allège / linteau des fenêtres, par niveau
};

// ---------------------------------------------------------------------------
// Gymnase : salle principale à portiques métalliques, toiture deux pans,
// soubassement béton, bandeau vitré haut, annexe (vestiaires / local technique).
// ---------------------------------------------------------------------------
export const GYM = {
  x0: -10,
  x1: 26,
  z0: -18,
  z1: 8,
  zMid: -5, // faîtage
  eave: 7.5, // hauteur à l'égout
  ridge: 9.7, // hauteur au faîtage
  wall: 0.3, // épaisseur des murs
  plinth: 4.4, // haut du soubassement béton
  glassTop: 6.6, // haut du bandeau vitré
  bay: 6, // entraxe des portiques
  entrance: { x0: 9, x1: 13, h: 3.6 },
  annex: { x0: -17, x1: -10, z0: -18, z1: -4, h: 3.8 },
  court: { cx: 8, cz: -5, len: 28, wid: 15 },
};

export const FRAME_XS: number[] = (() => {
  const xs: number[] = [];
  for (let x = GYM.x0; x <= GYM.x1 + 0.01; x += GYM.bay) xs.push(x);
  return xs;
})();

// Plan de coupe horizontal (hauteur en m). Au-dessus de CUT_NONE rien n'est coupé.
export const CUT_NONE = 40;
export const CUT_SECTION = 5.4;
export const CUT_MIN = 1.2;
export const CUT_MAX = 11;

// Aménagements extérieurs
export const PLAZA = { x0: 0, x1: 18, z0: 8, z1: 16 };
export const WEATHER_STATION: Vec3 = [-25, 0, 18];
export const COURT_LAWN = { x0: -32, x1: -20, z0: 13, z1: 27 };
