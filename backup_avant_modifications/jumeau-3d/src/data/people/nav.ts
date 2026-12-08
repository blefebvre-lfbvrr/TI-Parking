// Réseau de cheminements piétons de l'établissement.
// Les tronçons contournent le parking et ses voies d'accès : aucun piéton ne croise
// une trajectoire de véhicule. Chaque tronçon a été vérifié contre les obstacles
// (bâtiments, poteaux du préau, arbres, bancs, lampadaires, clôtures).

export type P2 = [number, number];

export const NODES: Record<string, P2> = {
  // Bâtiment scolaire (couloir vitré du rez-de-chaussée, hall, porte du hall)
  ecole_couloir: [-85.5, -3],
  ecole_hall: [-82, -3],
  ecole_porte: [-78.8, -3],
  porte_nord: [-63, -33.2],
  preau: [-80.8, 10.2],
  preau_sud: [-77.5, 22],
  // Cour, côté ouest du parking
  ouest_milieu: [-73, 6],
  ouest_sud: [-73, 18],
  rue_ecole: [-74, 29.5],
  sud_ouest: [-60, 22],
  sud_centre: [-48, 22],
  // Cour, au nord du parking
  nord_ouest: [-73, -14],
  nord_aile: [-67, -28],
  nord_centre: [-58, -14],
  nord_est: [-44, -14],
  // Cour, côté est (vers le gymnase)
  est_nord: [-31, -8],
  est_milieu: [-31, 6],
  est_sud: [-33.5, 11],
  parvis_ouest: [-15, 12],
  parvis_est: [11, 13.5],
  gym_porte: [11, 10.2],
  vestiaire_porte: [-14, -3.2],
  allee_gym: [8, 17],
  rue_gym: [8, 31],
  // Trottoirs de la route principale (sans traverser l'accès au parking)
  trottoir_o: [-74, 35.9],
  loin_o: [-118, 35.9],
  trottoir_e: [8, 35.9],
  loin_e: [46, 35.9],
  // Points de rencontre (bancs de la cour)
  banc_1: [-71.2, -24],
  banc_2: [-59.2, -24],
  banc_3: [-47.2, -24],
  banc_4: [-33.2, -24],
  banc_5: [-23.6, -12],
};

const EDGES: [string, string][] = [
  ['ecole_couloir', 'ecole_hall'],
  ['ecole_hall', 'ecole_porte'],
  ['ecole_porte', 'ouest_milieu'],
  ['ecole_porte', 'nord_ouest'],
  ['preau', 'ouest_milieu'],
  ['ouest_milieu', 'ouest_sud'],
  ['ouest_sud', 'preau_sud'],
  ['ouest_sud', 'rue_ecole'],
  ['ouest_sud', 'sud_ouest'],
  ['preau_sud', 'rue_ecole'],
  ['rue_ecole', 'sud_ouest'],
  ['sud_ouest', 'sud_centre'],
  ['rue_ecole', 'trottoir_o'],
  ['trottoir_o', 'loin_o'],
  ['ouest_milieu', 'nord_ouest'],
  ['nord_ouest', 'nord_centre'],
  ['nord_ouest', 'nord_aile'],
  ['nord_aile', 'porte_nord'],
  ['nord_aile', 'nord_centre'],
  ['nord_centre', 'nord_est'],
  ['nord_est', 'est_nord'],
  ['est_nord', 'est_milieu'],
  ['est_milieu', 'est_sud'],
  ['est_sud', 'parvis_ouest'],
  ['parvis_ouest', 'vestiaire_porte'],
  ['parvis_ouest', 'parvis_est'],
  ['parvis_est', 'gym_porte'],
  ['parvis_est', 'allee_gym'],
  ['allee_gym', 'rue_gym'],
  ['rue_gym', 'trottoir_e'],
  ['trottoir_e', 'loin_e'],
  ['banc_1', 'nord_aile'],
  ['banc_1', 'nord_ouest'],
  ['banc_2', 'nord_centre'],
  ['banc_3', 'nord_est'],
  ['banc_4', 'est_nord'],
  ['banc_5', 'est_nord'],
];

const ADJ = new Map<string, string[]>();
for (const [a, b] of EDGES) {
  if (!ADJ.has(a)) ADJ.set(a, []);
  if (!ADJ.has(b)) ADJ.set(b, []);
  ADJ.get(a)!.push(b);
  ADJ.get(b)!.push(a);
}

const dist = (a: string, b: string) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);

// Plus court chemin (Dijkstra) entre deux nœuds du réseau
export function route(from: string, to: string): P2[] {
  const d = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const open = new Set<string>([from]);
  while (open.size) {
    let u = '';
    let best = Infinity;
    for (const n of open) if ((d.get(n) ?? Infinity) < best) ((best = d.get(n)!), (u = n));
    open.delete(u);
    if (u === to) break;
    for (const v of ADJ.get(u) ?? []) {
      const nd = best + dist(u, v);
      if (nd < (d.get(v) ?? Infinity)) {
        d.set(v, nd);
        prev.set(v, u);
        open.add(v);
      }
    }
  }
  const out: P2[] = [];
  let n: string | undefined = to;
  while (n) {
    out.unshift(NODES[n]);
    if (n === from) break;
    n = prev.get(n);
  }
  return out[0] === NODES[from] ? out : [NODES[from], NODES[to]];
}

// Points d'apparition / de disparition (portes, trottoirs hors champ)
export const ENDPOINTS = ['ecole_couloir', 'ecole_couloir', 'porte_nord', 'vestiaire_porte', 'gym_porte', 'loin_o', 'loin_e', 'preau'];
export const MEETING = ['banc_1', 'banc_2', 'banc_3', 'banc_4', 'banc_5', 'preau', 'sud_ouest', 'sud_centre'];
