import { create } from 'zustand';
import { ENDPOINTS, MEETING, NODES, route, type P2 } from './nav';

// ===========================================================================
// Personnes animées de l'établissement : SIMULATION VISUELLE uniquement.
// Aucune de ces animations ne provient d'un capteur.
//  - cour : passants, petits groupes, arrêts près des bancs ;
//  - école : déplacements dans les couloirs vitrés côté cour ;
//  - gymnase : séances de volley-ball occasionnelles (arrivée, match, départ).
// Les cheminements contournent le parking : aucun piéton sur les voies des véhicules.
// ===========================================================================

export type Pose = 'neutre' | 'pret' | 'manchette' | 'passe' | 'attaque' | 'service' | 'geste';

export interface Agent {
  id: number;
  x: number;
  y: number; // niveau du sol de l'agent (0 ou étage)
  z: number;
  h: number; // cap (rad), 0 = regarde vers +z
  s: number; // échelle (taille / 1,75 m)
  fade: number;
  fadeDir: 1 | -1 | 0;
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  path: P2[];
  seg: number;
  offset: number; // décalage latéral (personnes qui se croisent, groupes)
  speed: number;
  delay: number; // attente avant de partir (membres d'un groupe)
  wait: number; // arrêt en cours (conversation, attente)
  then: (() => void) | null; // action à l'arrivée
  walk: number; // intensité de la marche (0..1)
  phase: number;
  pose: Pose;
  poseT: number;
  jump: number;
  face: number | null; // cap imposé à l'arrêt
  zone: 'cour' | 'ecole' | 'gym';
  team?: 0 | 1;
  home?: P2;
  remove: boolean;
}

const SHIRTS = ['#3f5d7a', '#7a3f3f', '#c8b58a', '#5f7a4f', '#d9d6cf', '#2f3438', '#8a6d9a', '#b05a35', '#486b78', '#9aa3a8', '#6b5a48'];
const PANTS = ['#2b3038', '#3d4a5c', '#5a4a3a', '#6b6f74', '#1f2328', '#47505a'];
const SKIN = ['#e3c3a3', '#c99b77', '#a26f4c', '#7a4e33', '#f0d2b8', '#d8b08c'];
const HAIR = ['#2a221c', '#4b3526', '#7a5a3a', '#c9a36b', '#1c1c1c', '#8a8a86'];
const TEAM = ['#2f5f9a', '#c76b2e'];
const pick = <T,>(t: T[]) => t[Math.floor(Math.random() * t.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

// Couloir vitré de l'aile des classes (rez-de-chaussée et étage)
const CORRIDOR_X = -85.5;
const CORRIDOR_Z: P2 = [-32.4, 20.4];
const FLOOR_1 = 3.97;

// Gymnase : terrain de volley 18 × 9 m centré en (8 ; -5), filet en x = 8
const NET_X = 8;
const COURT_Z: P2 = [-9.2, -0.8];
const DOOR_IN: P2 = [-9.0, -11.4]; // porte des vestiaires, côté salle
const VIA_NET: P2 = [8, -12.7]; // passage entre poteau du filet et gradins
const TEACHER_SPOT: P2 = [6.2, 2.7];
const HOMES: P2[][] = [
  [[6.4, -7.4], [6.4, -2.6], [2.0, -7.4], [2.0, -2.6]],
  [[9.6, -7.4], [9.6, -2.6], [14.0, -7.4], [14.0, -2.6]],
];

export type Session = 'vide' | 'trajet' | 'vestiaires' | 'echauffement' | 'match' | 'fin' | 'retour';

interface PeopleUI {
  session: Session;
  score: [number, number];
  counts: { cour: number; ecole: number; gym: number };
}
export const usePeople = create<PeopleUI>(() => ({ session: 'vide', score: [0, 0], counts: { cour: 0, ecole: 0, gym: 0 } }));

interface Ball {
  active: boolean;
  p0: [number, number, number];
  p1: [number, number, number];
  apex: number;
  T: number;
  t: number;
  receiver: Agent | null;
  touch: number; // prochaine touche de l'équipe qui reçoit (1 réception, 2 passe, 3 attaque)
  team: 0 | 1; // équipe qui doit jouer la balle à l'arrivée
  floor: boolean; // la balle touche le sol à l'arrivée (fin de l'échange)
  x: number;
  y: number;
  z: number;
}

class PeopleSim {
  agents: Agent[] = [];
  private nextId = 1;
  private spawnIn = 0;
  private schoolIn = 0;
  private sessionT = 25; // première séance peu après l'ouverture
  private session: Session = 'vide';
  private group: Agent[] = [];
  private players: Agent[] = [];
  private teacher: Agent | null = null;
  private serveTeam: 0 | 1 = 0;
  private rallyPause = 0;
  private exchanges = 0;
  private score: [number, number] = [0, 0];
  ball: Ball = { active: false, p0: [0, 0, 0], p1: [0, 0, 0], apex: 0, T: 1, t: 0, receiver: null, touch: 1, team: 0, floor: false, x: 0, y: -10, z: 0 };
  version = 0; // change quand la liste d'agents change
  eco = false;
  private started = false;
  private tasks: { t: number; f: () => void }[] = [];
  private later(t: number, f: () => void) {
    this.tasks.push({ t, f });
  }

  private setUI(p: Partial<PeopleUI>) {
    usePeople.setState(p);
  }

  private make(zone: Agent['zone'], x: number, z: number, y = 0, child = true): Agent {
    const height = child ? rand(1.45, 1.68) : rand(1.62, 1.88);
    const a: Agent = {
      id: this.nextId++,
      x,
      y,
      z,
      h: 0,
      s: height / 1.75,
      fade: 0,
      fadeDir: 1,
      shirt: pick(SHIRTS),
      pants: pick(PANTS),
      skin: pick(SKIN),
      hair: pick(HAIR),
      path: [[x, z]],
      seg: 0,
      offset: rand(-0.45, 0.45),
      speed: child ? rand(1.15, 1.45) : rand(1.1, 1.35),
      delay: 0,
      wait: 0,
      then: null,
      walk: 0,
      phase: Math.random() * 6,
      pose: 'neutre',
      poseT: 0,
      jump: 0,
      face: null,
      zone,
      remove: false,
    };
    this.agents.push(a);
    this.version++;
    return a;
  }

  private go(a: Agent, path: P2[], then: (() => void) | null = null) {
    a.path = [[a.x, a.z], ...path];
    a.seg = 0;
    a.then = then;
  }

  private leave(a: Agent) {
    a.fadeDir = -1;
  }

  // ----------------------------------------------------------------- cour
  private spawnCourt(prefill = false) {
    const from = pick(ENDPOINTS);
    const chat = Math.random() < 0.35;
    let to = chat ? pick(MEETING) : pick(ENDPOINTS);
    if (to === from) to = 'banc_2';
    const path = route(from, to);
    const n = Math.random() < 0.3 ? (Math.random() < 0.5 ? 2 : 3) : 1;
    const child = Math.random() < 0.75;
    const start = NODES[from];
    const members: Agent[] = [];
    for (let i = 0; i < n; i++) {
      const a = this.make('cour', start[0], start[1], 0, child);
      a.offset = n === 1 ? a.offset : (i - (n - 1) / 2) * 0.5;
      a.delay = i * 0.35;
      members.push(a);
    }
    const speed = Math.min(...members.map((m) => m.speed));
    const waitT = rand(6, 16);
    const next = pick(ENDPOINTS);
    for (const a of members) {
      a.speed = speed;
      const onArrive = () => {
        if (MEETING.includes(to)) {
          // Arrêt pour discuter (même durée pour tout le groupe), puis départ vers une sortie
          a.wait = waitT;
          a.pose = Math.random() < 0.3 ? 'geste' : 'neutre';
          a.poseT = 0;
          a.then = null;
          a.path = [[a.x, a.z], ...route(to, next).slice(1)];
          a.seg = 0;
          a.then = () => this.leave(a);
        } else this.leave(a);
      };
      this.go(a, path.slice(1), onArrive);
      if (prefill) {
        // Répartition le long du trajet dès l'ouverture
        const k = Math.floor(Math.random() * Math.max(1, a.path.length - 1));
        a.seg = k;
        const p = a.path[k];
        a.x = p[0];
        a.z = p[1];
        a.fade = 1;
        a.fadeDir = 0;
      }
    }
  }

  // ---------------------------------------------------------------- école
  private spawnSchool() {
    const floor = Math.random() < 0.5 ? 0 : FLOOR_1;
    const z0 = rand(CORRIDOR_Z[0], CORRIDOR_Z[1]);
    let z1 = rand(CORRIDOR_Z[0], CORRIDOR_Z[1]);
    if (Math.abs(z1 - z0) < 8) z1 = z0 > 0 ? z0 - 14 : z0 + 14;
    const a = this.make('ecole', CORRIDOR_X, z0, floor, Math.random() < 0.85);
    a.offset = rand(-0.35, 0.35);
    this.go(a, [[CORRIDOR_X, z1]], () => this.leave(a));
  }

  // -------------------------------------------------------------- gymnase
  private dressPlayer(a: Agent, team: 0 | 1) {
    a.shirt = TEAM[team];
    a.pants = '#22262b';
    a.team = team;
  }

  startSession(quick = true) {
    if (this.session !== 'vide') return;
    if (quick) this.beginWarmup();
    else this.beginTrip();
  }

  endSession() {
    if (this.session === 'match' || this.session === 'echauffement') this.beginEnd();
  }

  private setSession(s: Session) {
    this.session = s;
    this.setUI({ session: s });
  }

  private beginTrip() {
    // Une classe et son enseignant quittent l'école pour les vestiaires du gymnase
    this.setSession('trajet');
    this.group = [];
    const path = route('ecole_couloir', 'vestiaire_porte');
    const start = NODES.ecole_couloir;
    for (let i = 0; i < 9; i++) {
      const a = this.make('cour', start[0], start[1], 0, i < 8);
      a.offset = ((i % 3) - 1) * 0.65;
      a.delay = Math.floor(i / 3) * 1.1;
      a.speed = 1.25;
      this.go(a, path.slice(1), () => {
        this.leave(a);
        a.then = null;
      });
      this.group.push(a);
    }
  }

  private beginWarmup() {
    this.setSession('echauffement');
    this.players = [];
    this.score = [0, 0];
    this.setUI({ score: [0, 0] });
    for (let i = 0; i < 8; i++) {
      const team = (i < 4 ? 0 : 1) as 0 | 1;
      const a = this.make('gym', DOOR_IN[0], DOOR_IN[1], 0, true);
      this.dressPlayer(a, team);
      a.home = HOMES[team][i % 4];
      a.offset = 0;
      a.delay = i * 0.8;
      a.speed = 1.5;
      this.go(a, team === 0 ? [a.home] : [VIA_NET, a.home], () => {
        a.face = team === 0 ? Math.PI / 2 : -Math.PI / 2;
        a.pose = 'pret';
      });
      this.players.push(a);
    }
    const t = this.make('gym', DOOR_IN[0], DOOR_IN[1], 0, false);
    t.shirt = '#3d4f45';
    t.pants = '#2b3038';
    t.delay = 7;
    this.go(t, [TEACHER_SPOT], () => {
      t.face = Math.PI;
    });
    this.teacher = t;
    this.sessionT = rand(80, 115);
  }

  private beginEnd() {
    this.setSession('fin');
    this.ball.active = false;
    this.ball.y = -10;
    const all = [...this.players, ...(this.teacher ? [this.teacher] : [])];
    all.forEach((a, i) => {
      a.face = null;
      a.pose = 'neutre';
      a.wait = 0;
      a.delay = i * 0.5;
      a.speed = 1.4;
      const back: P2[] = a.team === 1 ? [VIA_NET, DOOR_IN] : [DOOR_IN];
      this.go(a, back, () => this.leave(a));
    });
  }

  private beginReturn() {
    this.setSession('retour');
    const path = route('vestiaire_porte', 'ecole_couloir');
    const start = NODES.vestiaire_porte;
    for (let i = 0; i < 9; i++) {
      const a = this.make('cour', start[0], start[1], 0, i < 8);
      a.offset = ((i % 3) - 1) * 0.65;
      a.delay = Math.floor(i / 3) * 1.2;
      a.speed = 1.2;
      this.go(a, path.slice(1), () => this.leave(a));
    }
    this.sessionT = rand(70, 130);
  }

  private stepSession(dt: number) {
    this.sessionT -= dt;
    switch (this.session) {
      case 'vide':
        if (this.sessionT <= 0) this.beginTrip();
        break;
      case 'trajet':
        if (this.group.every((a) => a.remove)) {
          this.setSession('vestiaires');
          this.sessionT = 10;
        }
        break;
      case 'vestiaires':
        if (this.sessionT <= 0) this.beginWarmup();
        break;
      case 'echauffement':
        if (this.players.every((a) => a.face !== null) && this.teacher?.face !== null) {
          this.setSession('match');
          this.serveTeam = Math.random() < 0.5 ? 0 : 1;
          this.rallyPause = 1.5;
        }
        break;
      case 'match':
        this.stepRally(dt);
        if (this.sessionT <= 0 && !this.ball.active) this.beginEnd();
        break;
      case 'fin':
        if (this.players.every((a) => a.remove) && (!this.teacher || this.teacher.remove)) {
          this.players = [];
          this.teacher = null;
          this.beginReturn();
        }
        break;
      case 'retour':
        this.setSession('vide');
        break;
    }
  }

  // ------------------------------------------------------- échanges de volley
  private side(team: 0 | 1, rng: { x: [number, number]; z?: [number, number] }): [number, number] {
    const [a, b] = rng.x;
    const x = team === 0 ? rand(a, b) : 2 * NET_X - rand(a, b);
    const z = rand(...(rng.z ?? COURT_Z));
    return [x, z];
  }

  private nearest(team: 0 | 1, p: P2, exclude?: Agent | null) {
    let best: Agent | null = null;
    let d = Infinity;
    for (const a of this.players)
      if (a.team === team && a !== exclude) {
        const dd = Math.hypot(a.x - p[0], a.z - p[1]);
        if (dd < d) ((d = dd), (best = a));
      }
    return best;
  }

  private launch(from: [number, number, number], to: [number, number, number], apex: number, T: number, team: 0 | 1, touch: number, receiver: Agent | null, floor = false) {
    Object.assign(this.ball, { active: true, p0: from, p1: to, apex, T, t: 0, team, touch, receiver, floor });
    if (receiver) {
      receiver.path = [[receiver.x, receiver.z], [to[0], to[2]]];
      receiver.seg = 0;
      receiver.speed = 4;
      receiver.then = null;
      receiver.face = null;
    }
  }

  private serve() {
    const t = this.serveTeam;
    const server = this.players.find((a) => a.team === t && a.home === HOMES[t][3]) ?? this.players.find((a) => a.team === t)!;
    const sx = t === 0 ? -1.9 : 17.9;
    const sz = -3.4;
    if (Math.hypot(server.x - sx, server.z - sz) > 0.3) {
      if (server.path[server.path.length - 1]?.[0] !== sx) this.go(server, [[sx, sz]]);
      server.speed = 2.5;
      return false;
    }
    server.face = t === 0 ? Math.PI / 2 : -Math.PI / 2;
    server.pose = 'service';
    server.poseT = 0;
    const other = (1 - t) as 0 | 1;
    const tg = this.side(other, { x: [1.5, 5] });
    const rec = this.nearest(other, tg);
    this.launch([sx + (t === 0 ? 0.3 : -0.3), 2.7, sz], [tg[0], 0.95, tg[1]], 4.8, 1.6, other, 1, rec);
    this.exchanges = 0;
    // le serveur regagne sa place
    this.later(0.7, () => {
      if (server.home && this.session === 'match') this.go(server, [server.home]);
      server.speed = 3;
    });
    return true;
  }

  private stepRally(dt: number) {
    const b = this.ball;
    if (!b.active) {
      this.rallyPause -= dt;
      if (this.rallyPause <= 0) {
        if (this.serve()) this.rallyPause = 0;
        else this.rallyPause = 0.1;
      }
      return;
    }
    b.t += dt;
    const u = Math.min(1, b.t / b.T);
    const [x0, y0, z0] = b.p0;
    const [x1, y1, z1] = b.p1;
    const yc = 2 * b.apex - (y0 + y1) / 2;
    b.x = x0 + (x1 - x0) * u;
    b.z = z0 + (z1 - z0) * u;
    b.y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * yc + u * u * y1;
    // l'attaquant saute juste avant le contact
    if (b.receiver && b.touch === 3 && b.T - b.t < 0.38 && b.receiver.pose !== 'attaque') {
      b.receiver.pose = 'attaque';
      b.receiver.poseT = 0;
    }
    if (u < 1) return;
    // Arrivée de la balle
    if (b.floor) {
      // point marqué par l'équipe adverse de celle qui devait jouer
      const winner = (1 - b.team) as 0 | 1;
      this.score[winner]++;
      this.setUI({ score: [...this.score] as [number, number] });
      this.serveTeam = winner;
      b.active = false;
      b.y = 0.11;
      this.rallyPause = 2.8;
      if (this.teacher) {
        this.teacher.pose = 'geste';
        this.teacher.poseT = 0;
      }
      for (const a of this.players) if (a.home) this.go(a, [a.home], () => (a.face = a.team === 0 ? Math.PI / 2 : -Math.PI / 2));
      return;
    }
    const hitter = b.receiver!;
    const team = b.team;
    const other = (1 - team) as 0 | 1;
    const net = team === 0 ? NET_X - 1.3 : NET_X + 1.3;
    hitter.face = team === 0 ? Math.PI / 2 : -Math.PI / 2;
    hitter.poseT = 0;
    if (b.touch === 1) {
      hitter.pose = 'manchette';
      const tgt: P2 = [net, rand(-6.2, -3.8)];
      const setter = this.nearest(team, tgt, hitter) ?? hitter;
      this.launch([b.x, 0.95, b.z], [tgt[0], 2.45, tgt[1]], 5.0, 1.35, team, 2, setter);
    } else if (b.touch === 2) {
      hitter.pose = 'passe';
      const tgt: P2 = [team === 0 ? NET_X - 2.0 : NET_X + 2.0, Math.random() < 0.5 ? -7.6 : -2.4];
      const attacker = this.nearest(team, tgt, hitter) ?? hitter;
      this.launch([b.x, 2.45, b.z], [tgt[0], 2.95, tgt[1]], 4.3, 1.05, team, 3, attacker);
    } else {
      hitter.pose = 'attaque';
      this.exchanges++;
      const tg = this.side(other, { x: [0.5, 6.5] });
      const received = Math.random() < (this.exchanges < 2 ? 0.8 : 0.55);
      const rec = received ? this.nearest(other, tg) : null;
      this.launch([b.x, 2.95, b.z], [tg[0], received ? 0.95 : 0.11, tg[1]], 3.3, 0.8, other, 1, rec, !received);
    }
    // les autres joueurs se replacent
    for (const a of this.players) if (a !== hitter && a !== b.receiver && a.home && a.wait <= 0) this.go(a, [a.home]);
    this.later(0.6, () => {
      if (hitter.home && this.session === 'match' && this.ball.receiver !== hitter) {
        hitter.speed = 3;
        this.go(hitter, [hitter.home]);
      }
    });
  }

  // ------------------------------------------------------------ mouvement
  private move(a: Agent, dt: number) {
    if (a.fadeDir !== 0) {
      a.fade = Math.min(1, Math.max(0, a.fade + a.fadeDir * dt * 2.2));
      if (a.fade >= 1 && a.fadeDir === 1) a.fadeDir = 0;
      if (a.fade <= 0 && a.fadeDir === -1) {
        a.remove = true;
        return;
      }
    }
    if (a.poseT < 5) a.poseT += dt;
    if (['manchette', 'passe', 'attaque', 'service'].includes(a.pose) && a.poseT > 0.75) a.pose = a.zone === 'gym' && this.session === 'match' ? 'pret' : 'neutre';
    if (a.pose === 'geste' && a.poseT > 1.4) a.pose = 'neutre';
    // saut de l'attaquant
    a.jump = a.pose === 'attaque' && a.poseT < 0.7 ? Math.sin((a.poseT / 0.7) * Math.PI) * 0.55 : 0;
    if (a.delay > 0) {
      a.delay -= dt;
      a.walk = Math.max(0, a.walk - dt * 4);
      return;
    }
    if (a.wait > 0) {
      a.wait -= dt;
      a.walk = Math.max(0, a.walk - dt * 4);
      return;
    }
    if (a.seg < a.path.length - 1) {
      const p = a.path[a.seg];
      const q = a.path[a.seg + 1];
      const dx = q[0] - p[0];
      const dz = q[1] - p[1];
      const L = Math.hypot(dx, dz) || 1;
      // cible décalée latéralement (les personnes ne se marchent pas dessus)
      const last = a.seg + 1 === a.path.length - 1;
      const off = last && a.zone === 'gym' ? 0 : a.offset;
      const tx = q[0] + (-dz / L) * off;
      const tz = q[1] + (dx / L) * off;
      const ex = tx - a.x;
      const ez = tz - a.z;
      const d = Math.hypot(ex, ez);
      const step = a.speed * dt;
      if (d <= step + 0.02) {
        a.x = tx;
        a.z = tz;
        a.seg++;
      } else {
        a.x += (ex / d) * step;
        a.z += (ez / d) * step;
        turnToward(a, Math.atan2(ex, ez), dt * 7);
      }
      a.walk = Math.min(1, a.walk + dt * 4);
      a.phase += dt * a.speed * 5.2;
    } else {
      a.walk = Math.max(0, a.walk - dt * 4);
      if (a.face !== null) turnToward(a, a.face, dt * 5);
      if (a.then) {
        const f = a.then;
        a.then = null;
        f();
      }
    }
  }

  step(dt: number) {
    if (!this.started) {
      this.started = true;
      for (let i = 0; i < (this.eco ? 4 : 8); i++) this.spawnCourt(true);
      for (let i = 0; i < (this.eco ? 2 : 5); i++) this.spawnSchool();
    }
    dt = Math.min(dt, 0.1);
    for (const t of this.tasks) t.t -= dt;
    const due = this.tasks.filter((t) => t.t <= 0);
    this.tasks = this.tasks.filter((t) => t.t > 0);
    due.forEach((t) => t.f());
    // Arrivées dans la cour et dans les couloirs
    const nCour = this.agents.filter((a) => a.zone === 'cour').length;
    const nEcole = this.agents.filter((a) => a.zone === 'ecole').length;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = rand(2.5, 5);
      if (nCour < (this.eco ? 7 : 15)) this.spawnCourt();
    }
    this.schoolIn -= dt;
    if (this.schoolIn <= 0) {
      this.schoolIn = rand(3, 6);
      if (nEcole < (this.eco ? 3 : 7)) this.spawnSchool();
    }
    this.stepSession(dt);
    for (const a of this.agents) this.move(a, dt);
    if (this.agents.some((a) => a.remove)) {
      this.agents = this.agents.filter((a) => !a.remove);
      this.version++;
    }
    const counts = { cour: 0, ecole: 0, gym: 0 };
    for (const a of this.agents) counts[a.zone]++;
    const c = usePeople.getState().counts;
    if (c.cour !== counts.cour || c.ecole !== counts.ecole || c.gym !== counts.gym) this.setUI({ counts });
  }
}

function turnToward(a: Agent, target: number, k: number) {
  let d = target - a.h;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  a.h += d * Math.min(1, k);
}

export const people = new PeopleSim();

if (import.meta.env.DEV) (window as unknown as { __people: unknown }).__people = people;
