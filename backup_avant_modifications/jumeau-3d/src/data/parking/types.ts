// Format de l'API existante de la NodeMCU (inchangé) :
//   GET /data -> {"age":120,"d":{"places":[0,1,0,0],"pmr":[0],"bar":0,"nb":1,"id":7,"evt":"entree"}}
// Voir WEB_Ben/TRAME_JSON.md et page.html.

export interface ParkingFrame {
  places: number[]; // 0 = libre, 1 = occupée
  pmr: number[]; // 0 = libre, 1 = occupée
  bar: number; // 0 = fermée, 1 = ouverte
  nb: number; // véhicules comptés à la barrière (entrées - sorties)
  id: number; // numéro du dernier événement
  evt: string; // entree, sortie, refus, complet, pmr_ok, pmr_refus
}

export interface DataResponse {
  age: number; // ms depuis la dernière trame valide (999999 si aucune)
  d: Partial<ParkingFrame>;
}

// Mêmes libellés que page.html
export const EVENT_TEXT: Record<string, string> = {
  entree: "Entrée d'un véhicule",
  sortie: "Sortie d'un véhicule",
  refus: 'Accès refusé à la barrière',
  complet: 'Accès refusé : parking complet',
  pmr_ok: 'Place PMR autorisée',
  pmr_refus: 'Place PMR refusée',
};

export type LinkStatus =
  | 'demo' // données simulées par l'application
  | 'connecting' // première requête en cours
  | 'connected' // trames fraîches reçues
  | 'waiting' // NodeMCU joignable mais aucune trame de la Mega
  | 'stale' // dernière trame trop ancienne (> AGE_MAX)
  | 'lost'; // requête /data en échec

export interface JournalEntry {
  id: number;
  evt: string;
  receivedAt: number; // heure de réception par le navigateur (la Mega n'a pas d'horloge)
}
