// =====================================================================
//  Types de la source de données centralisée
//  Toute l'interface (3D, schéma 2D, fiches, guide, scénarios) lit
//  ces structures : modifier un branchement = modifier connections.ts.
// =====================================================================

/** Statut de vérification d'une information.
 *  - confirme   : le schéma de câblage ET le code Arduino concordent
 *  - deduit     : tiré d'une seule source (code ou plan) ou d'une déduction technique
 *  - a_verifier : hypothèse de représentation, information manquante ou contradictoire
 *  Aucun statut ne signifie « contrôlé sur le matériel réel ». */
export type Status = 'confirme' | 'deduit' | 'a_verifier';

/** Type de signal, qui fixe la couleur conventionnelle du fil. */
export type SignalType = 'alim' | 'gnd' | 'tx' | 'rx' | 'capteur' | 'commande' | 'autre';

/** Famille utilisée par les filtres et les modes de visualisation. */
export type Family = 'alimentation' | 'masse' | 'communication' | 'capteur' | 'commande';

export type Category =
  | 'controleur'
  | 'communication'
  | 'detection'
  | 'commande'
  | 'actionnement'
  | 'signalisation'
  | 'alimentation'
  | 'passif';

/** Forme physique d'une broche, pour son rendu 3D. */
export type PinKind = 'female' | 'male' | 'grove' | 'servo' | 'hole' | 'wire' | 'lead' | 'usb' | 'ribbon';

export interface PinDef {
  /** Identifiant unique dans le composant (ex. « D53 », « SDA », « GA0_1 »). */
  id: string;
  /** Nom affiché (sérigraphie). */
  label: string;
  /** Position du point d'accroche du câble, repère local du composant, en mm. */
  pos: [number, number, number];
  /** Direction de sortie du câble (repère local). Par défaut : vers le haut. */
  dir?: [number, number, number];
  kind: PinKind;
  /** Fonction(s) électrique(s) de la broche. */
  func?: string;
  /** Pour le shield et les ports Grove : broche de la Mega effectivement reliée. */
  routesTo?: string;
  /** Pour la breadboard : piste interne (les trous d'une même piste sont reliés). */
  net?: string;
  /** Groupe d'affichage (ex. « Connecteur POWER »). */
  group?: string;
  /** Broche purement visuelle, non sélectionnable. */
  decorative?: boolean;
}

export interface Spec {
  label: string;
  value: string;
  status?: Status;
}

export interface ComponentDef {
  id: string;
  name: string;
  short: string;
  /** Référence exacte si connue, sinon la meilleure hypothèse annoncée comme telle. */
  reference: string;
  referenceStatus: Status;
  category: Category;
  /** Sous-ensemble pour l'arborescence. */
  subsystem: string;
  quantityNote?: string;
  role: string;
  specs: Spec[];
  supply: string;
  logic: string;
  explanation: string;
  confirmed: string[];
  toVerify: string[];
  sources: string[];
  /** Dimensions hors tout approximatives (mm) : longueur x hauteur x profondeur. */
  size: [number, number, number];
  /** Photographie réelle (aucune disponible à ce jour). */
  photo?: string;
  pins: PinDef[];
}

export type CableKind = 'dupont' | 'grove' | 'servo' | 'nappe' | 'fil' | 'usb' | 'insertion';

export interface Endpoint {
  c: string;
  p: string;
}

export interface ConnectionDef {
  id: string;
  from: Endpoint;
  to: Endpoint;
  signal: SignalType;
  /** Couleur physique documentée (schéma ou code), sinon absente. */
  physicalColor?: { name: string; hex: string; source: string };
  cable: CableKind;
  /** Câbles d'un même faisceau (câble Grove 4 fils, fils d'un servo…). */
  bundle?: string;
  voltage?: string;
  /** Sens de l'information : de « from » vers « to », l'inverse, bidirectionnel, ou sans objet. */
  direction: 'aller' | 'retour' | 'bidirectionnel' | 'sans';
  func: string;
  sources: string[];
  status: Status;
  note?: string;
  /** Exclu des instructions de montage validées (non confirmé ou à risque). */
  caution?: string;
}

export interface Anomaly {
  id: string;
  level: 'danger' | 'attention' | 'info';
  title: string;
  detail: string;
  related: string[];
  recommendation: string;
  sources: string[];
}
