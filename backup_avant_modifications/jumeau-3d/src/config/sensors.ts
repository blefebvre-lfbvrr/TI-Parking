import { GYM, PARKING, WEATHER_STATION, parkingLayout, type Vec3 } from './site';

// ---------------------------------------------------------------------------
// Capteurs du parking : le montage repose exclusivement sur deux capteurs
// infrarouges. Les places ordinaires ne sont pas équipées.
// ---------------------------------------------------------------------------
export interface ParkingSensorDef {
  id: 'ir_entree' | 'ir_pmr';
  name: string;
  type: string;
  role: string;
  location: string;
  position: Vec3;
}

const defaultLayout = parkingLayout(PARKING.defaultPlaces, PARKING.defaultPmr);
const pmrSpace = defaultLayout.spaces.find((s) => s.kind === 'pmr');
export const IR_ENTREE_Z = PARKING.barrierZ + 1.6;

export const PARKING_SENSORS: ParkingSensorDef[] = [
  {
    id: 'ir_entree',
    name: "Capteur IR d'entrée",
    type: 'Infrarouge · cellule à faisceau (émetteur-récepteur + réflecteur)',
    role: "Détecte le passage d'un véhicule, déclenche l'ouverture de la barrière d'entrée et compte les entrées",
    location: "Voie d'entrée, 1,6 m avant la barrière, faisceau à 0,6 m du sol",
    position: [defaultLayout.entryX, 0.75, IR_ENTREE_Z],
  },
  {
    id: 'ir_pmr',
    name: 'Capteur IR place PMR',
    type: 'Infrarouge · détection de présence',
    role: 'Détecte la présence ou l’absence d’un véhicule sur la place PMR',
    location: 'Fond de la place PMR, sur potelet à 0,8 m',
    position: [pmrSpace?.cx ?? PARKING.rowEastX - 1.6, 0.8, PARKING.rowBackZ - 0.75],
  },
];

// Description des capteurs du projet 3 (pollution du gymnase).
// Les unités suivent ce que le montage peut réellement fournir : pas de lux pour la
// photorésistance, pas de ppm pour le MQ135 tant qu'aucun étalonnage n'est fourni.

export type SensorZone = 'interieur' | 'exterieur';

export interface Quantity {
  key: string;
  label: string;
  unit: string;
  decimals: number;
  threshold?: number; // seuil d'alerte (valeur au-delà de laquelle on alerte)
  note?: string;
}

export interface SensorDef {
  id: string;
  name: string;
  type: string;
  role: string;
  zone: SensorZone;
  location: string;
  position: Vec3; // position du boîtier dans la scène
  quantities: Quantity[];
}

const [wx, , wz] = WEATHER_STATION;

export const SENSORS: SensorDef[] = [
  {
    id: 'dht11',
    name: 'DHT11',
    type: 'Température et humidité · numérique 1 fil',
    role: "Mesure la température et l'humidité de l'air extérieur",
    zone: 'exterieur',
    location: 'Station extérieure, abri ventilé à 1,8 m',
    position: [wx, 1.85, wz],
    quantities: [
      { key: 'temp', label: 'Température', unit: '°C', decimals: 1, note: 'Précision du capteur ±2 °C' },
      { key: 'hum', label: 'Humidité relative', unit: '%', decimals: 0, note: 'Précision du capteur ±5 %' },
    ],
  },
  {
    id: 'bmp180',
    name: 'BMP180',
    type: 'Pression atmosphérique · I²C',
    role: 'Mesure la pression atmosphérique',
    zone: 'exterieur',
    location: 'Station extérieure, boîtier à 1,3 m',
    position: [wx + 0.22, 1.3, wz],
    quantities: [{ key: 'press', label: 'Pression', unit: 'hPa', decimals: 1 }],
  },
  {
    id: 'ldr',
    name: 'Photorésistance',
    type: 'Luminosité · analogique (A0)',
    role: 'Évalue le niveau de lumière ambiante',
    zone: 'exterieur',
    location: 'Station extérieure, sommet du mât',
    position: [wx, 3.25, wz],
    quantities: [
      {
        key: 'lum',
        label: 'Luminosité',
        unit: 'brut /1023',
        decimals: 0,
        note: 'Valeur du convertisseur, sans conversion en lux',
      },
    ],
  },
  {
    id: 'micro',
    name: 'Microphone',
    type: 'Niveau sonore · analogique',
    role: 'Surveille le niveau sonore dans la salle',
    zone: 'interieur',
    location: 'Salle de sport, mur nord, au-dessus des gradins (4 m)',
    position: [8, 4.0, GYM.z0 + GYM.wall + 0.09],
    quantities: [
      {
        key: 'son',
        label: 'Niveau sonore',
        unit: 'dB (estimé)',
        decimals: 0,
        threshold: 80,
        note: 'Conversion en dB à étalonner avec un sonomètre',
      },
    ],
  },
  {
    id: 'mq135',
    name: 'MQ135',
    type: "Qualité de l'air · analogique",
    role: "Évalue la qualité globale de l'air (gaz, COV)",
    zone: 'interieur',
    location: 'Salle de sport, pignon ouest, à 2,4 m',
    position: [GYM.x0 + GYM.wall + 0.09, 2.4, -9],
    quantities: [
      {
        key: 'air',
        label: "Indice qualité de l'air",
        unit: 'brut /1023',
        decimals: 0,
        threshold: 400,
        note: 'Seuil provisoire, à ajuster. Aucune valeur en ppm sans étalonnage',
      },
    ],
  },
  {
    id: 'alerte',
    name: 'Buzzer + LED',
    type: "Signalisation d'alerte · actionneur",
    role: "Signale sur place un dépassement de seuil (bruit > 80 dB, air dégradé)",
    zone: 'interieur',
    location: "Salle de sport, au-dessus de l'entrée (3,9 m)",
    position: [11, 3.95, GYM.z1 - GYM.wall - 0.09],
    quantities: [],
  },
];
