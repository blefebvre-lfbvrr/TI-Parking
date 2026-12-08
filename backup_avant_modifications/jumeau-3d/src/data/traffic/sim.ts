import { IR_ENTREE_Z } from '../../config/sensors';
import { PARKING, ROAD, parkingLayout, type ParkingLayout, type SpaceDef } from '../../config/site';
import { CAR_COLORS, CAR_DIMS, CAR_KINDS, type CarKind } from '../../config/vehicles';
import type { DataResponse, ParkingFrame } from '../parking/types';
import { Path, arc, line, type PathSample, type Seg } from './path';
import { useTraffic, type BarrierPhase, type TerminalState } from './store';

// ===========================================================================
// Simulation de la circulation (mode démonstration uniquement).
//
// Les capteurs du site ne mesurent pas la position des véhicules : toutes les
// trajectoires ci-dessous sont SIMULÉES. La simulation produit des trames au
// format exact de la Mega ({places, pmr, bar, nb, id, evt}), ce qui alimente le
// tableau de bord comme le ferait le matériel.
//
// Règles :
//  - entrée uniquement par la voie d'entrée, sortie uniquement par la voie de sortie ;
//  - une barrière par voie, chacune avec son propre cycle ;
//  - allée du parking et jonction avec la route : un seul véhicule à la fois
//    (aucun croisement impossible) ;
//  - anticollision : chaque véhicule vérifie sa trajectoire devant lui ;
//  - une place n'est attribuée que si elle est libre et compatible (PMR réservée
//    aux badges PMR) ; elle est réservée dès que le véhicule s'engage.
// ===========================================================================

type Badge = 'normal' | 'pmr' | 'invalide';

interface Mark {
  s: number;
  gate: (c: SimCar) => boolean;
  cleared: boolean;
  noStop?: boolean; // point de décision, sans arrêt
  evalAt?: number; // distance à partir de laquelle la condition est évaluée
}

interface Phase {
  path: Path;
  reverse: boolean;
  marks: Mark[];
  endStop: boolean;
  onEnd: (c: SimCar) => void;
}

export interface SimCar {
  id: number;
  kind: CarKind;
  color: string;
  len: number;
  phases: Phase[];
  pi: number;
  s: number;
  v: number;
  x: number;
  z: number;
  hx: number; // direction de la caisse (avant du véhicule)
  hz: number;
  braking: boolean;
  reversing: boolean;
  badge: Badge;
  place: SpaceDef | null;
  state: 'route' | 'entree' | 'apres_barriere' | 'allee' | 'stationne' | 'sortie' | 'refuse';
  departAt: number;
  parkedAt: [number, number] | null;
  inEntryLane: boolean;
  afterEntry: boolean;
  inExitLane: boolean;
  afterExit: boolean;
  crossed: boolean; // barrière d'entrée franchie
  exitCounted: boolean; // barrière de sortie franchie
  remove: boolean;
}

const V_ROAD = 9; // 32 km/h
const V_TURN = 4.2;
const V_LANE = 4;
const V_AISLE = 2.6;
const V_PARK = 1.4;
const V_REV = 1.0;
const ACC = 1.8;
const DEC = 2.6;
const R_IN = 4.5; // virage d'entrée depuis la route
const R_MERGE = 4.5; // virage de sortie vers la route
const R_AISLE = 3.5;
const R_EXIT = 3.0;
const PARK_Z = 2.75; // position du centre du véhicule garé
const LANE_HEAD_Z = PARKING.aisleZ1 + 2.5;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(t: T[]) => t[Math.floor(Math.random() * t.length)];

class Gate {
  holder: SimCar | null = null;
  tryAcquire(c: SimCar, extra = () => true) {
    if (this.holder === c) return true;
    if (this.holder || !extra()) return false;
    this.holder = c;
    return true;
  }
  release(c: SimCar) {
    if (this.holder === c) this.holder = null;
  }
}

// Cycle d'une barrière : fermée → lecture → ouverture → ouverte → fermeture
class BarrierCtl {
  phase: BarrierPhase = 'ferme';
  car: SimCar | null = null;
  t = 0;
  constructor(
    readonly kind: 'entree' | 'sortie',
    readonly readTime: number,
    readonly canOpen: () => boolean,
    readonly decide: (c: SimCar) => boolean,
    readonly passed: (c: SimCar) => boolean,
    readonly clear: () => boolean,
  ) {}
  set(p: BarrierPhase) {
    this.phase = p;
    this.t = 0;
    useTraffic.setState(this.kind === 'entree' ? { entree: p } : { sortie: p });
  }
  request(c: SimCar) {
    if (this.phase === 'ferme' && !this.car && this.canOpen()) {
      this.car = c;
      this.set('lecture');
    }
  }
  isOpenFor(c: SimCar) {
    return this.car === c && this.phase === 'ouvert';
  }
  update(dt: number) {
    this.t += dt;
    if (this.phase === 'lecture' && this.t >= this.readTime && this.car) {
      if (this.decide(this.car)) this.set('ouverture');
      else {
        this.car = null;
        this.set('ferme');
      }
    } else if (this.phase === 'ouverture' && this.t >= 1.1) this.set('ouvert');
    else if (this.phase === 'ouvert' && this.car && this.passed(this.car) && this.clear()) {
      this.car = null;
      this.set('fermeture');
    } else if (this.phase === 'fermeture' && this.t >= 1.1) this.set('ferme');
  }
}

class TrafficSim {
  cars = new Map<number, SimCar>();
  private nextId = 1;
  private t = 0;
  private spawnIn = 1;
  private lay: ParkingLayout = parkingLayout(PARKING.defaultPlaces, PARKING.defaultPmr);
  private frame: ParkingFrame = { places: [], pmr: [], bar: 0, nb: 0, id: 0, evt: '' };
  private reserved = new Set<string>();
  private aisle = new Gate();
  private zone = new Gate();
  private laneLock: SimCar | null = null;
  private entry!: BarrierCtl;
  private exit!: BarrierCtl;
  private onFrame: ((r: DataResponse) => void) | null = null;
  private borneTimers: { entree: number; sortie: number } = { entree: 0, sortie: 0 };
  private tmp: PathSample = { x: 0, z: 0, dx: 0, dz: 1, v: 0 };
  running = false;

  start(onFrame: (r: DataResponse) => void) {
    this.reset();
    this.onFrame = onFrame;
    this.running = true;
    this.emitFrame();
  }

  stop() {
    this.running = false;
    this.onFrame = null;
    this.cars.clear();
    useTraffic.setState({ carIds: [] });
  }

  currentFrame(): DataResponse {
    return { age: 100, d: { ...this.frame, places: [...this.frame.places], pmr: [...this.frame.pmr] } };
  }

  private emitFrame() {
    this.frame.bar = this.entry.phase !== 'ferme' && this.entry.phase !== 'lecture' ? 1 : this.exit.phase !== 'ferme' && this.exit.phase !== 'lecture' ? 1 : 0;
    this.onFrame?.(this.currentFrame());
  }

  private event(evt: string) {
    this.frame.id++;
    this.frame.evt = evt;
    this.emitFrame();
  }

  private borne(kind: 'entree' | 'sortie', st: TerminalState, hold = 0) {
    useTraffic.setState(kind === 'entree' ? { borneEntree: st } : { borneSortie: st });
    this.borneTimers[kind] = hold;
  }

  private reset() {
    this.cars.clear();
    this.reserved.clear();
    this.aisle = new Gate();
    this.zone = new Gate();
    this.laneLock = null;
    this.t = 0;
    this.spawnIn = 0.5;
    this.lay = parkingLayout(PARKING.defaultPlaces, PARKING.defaultPmr);
    const nP = this.lay.spaces.filter((s) => s.kind === 'normal').length;
    const nM = this.lay.spaces.length - nP;
    this.frame = { places: new Array(nP).fill(0), pmr: new Array(nM).fill(0), bar: 0, nb: 0, id: 0, evt: '' };
    const bz = PARKING.barrierZ;
    this.entry = new BarrierCtl(
      'entree',
      1.6,
      () => this.countCars((c) => c.afterEntry) === 0,
      (c) => this.decideEntry(c),
      (c) => c.z < bz - c.len / 2 - 1.2,
      () => !this.anyCar((c) => Math.abs(c.x - this.lay.entryX) < 1.6 && Math.abs(c.z - bz) < c.len / 2 + 0.4),
    );
    this.exit = new BarrierCtl(
      'sortie',
      0.9,
      () => this.countCars((c) => c.afterExit) === 0,
      () => {
        this.borne('sortie', 'accepte', 2.5);
        return true;
      },
      (c) => c.z > bz + c.len / 2 + 1.2,
      () => !this.anyCar((c) => Math.abs(c.x - this.lay.exitX) < 1.6 && Math.abs(c.z - bz) < c.len / 2 + 0.4),
    );
    useTraffic.setState({ carIds: [], entree: 'ferme', sortie: 'ferme', borneEntree: 'veille', borneSortie: 'veille', irEntreeCoupe: false, lastIrEntree: null, irEntreeCount: 0, enCirculation: 0 });
    // État initial identique à l'ancien mode démo : la place P2 est occupée.
    const p2 = this.lay.spaces.find((s) => s.kind === 'normal' && s.index === 1);
    if (p2) this.spawnParked(p2);
    // Un premier véhicule arrive tout de suite par la route.
    this.spawnInbound(60);
  }

  // ------------------------------------------------------------------ outils
  private countCars(pred: (c: SimCar) => boolean) {
    let n = 0;
    for (const c of this.cars.values()) if (pred(c)) n++;
    return n;
  }
  private anyCar(pred: (c: SimCar) => boolean) {
    for (const c of this.cars.values()) if (pred(c)) return true;
    return false;
  }

  private newCar(badge: Badge): SimCar {
    const kind = pick(CAR_KINDS);
    return {
      id: this.nextId++,
      kind,
      color: pick(CAR_COLORS),
      len: CAR_DIMS[kind].len,
      phases: [],
      pi: 0,
      s: 0,
      v: 0,
      x: 0,
      z: 0,
      hx: 0,
      hz: 1,
      braking: false,
      reversing: false,
      badge,
      place: null,
      state: 'route',
      departAt: 0,
      parkedAt: null,
      inEntryLane: false,
      afterEntry: false,
      inExitLane: false,
      afterExit: false,
      crossed: false,
      exitCounted: false,
      remove: false,
    };
  }

  private add(c: SimCar, v = 0) {
    c.v = v;
    this.pose(c);
    this.cars.set(c.id, c);
    useTraffic.setState({ carIds: [...this.cars.keys()] });
  }

  private phase(segs: Seg[], opts: Partial<Phase> & { reverse?: boolean } = {}): Phase {
    return { path: new Path(segs), reverse: !!opts.reverse, marks: opts.marks ?? [], endStop: opts.endStop ?? false, onEnd: opts.onEnd ?? (() => {}) };
  }

  private setPhases(c: SimCar, ph: Phase[]) {
    c.phases = ph;
    c.pi = 0;
    c.s = 0;
  }

  private placeFree(s: SpaceDef) {
    const occ = s.kind === 'pmr' ? this.frame.pmr[s.index] : this.frame.places[s.index];
    return !occ && !this.reserved.has(s.key);
  }

  private findPlace(badge: Badge): SpaceDef | null {
    if (badge === 'invalide') return null;
    const sp = this.lay.spaces;
    if (badge === 'pmr') {
      const p = sp.find((s) => s.kind === 'pmr' && this.placeFree(s));
      if (p) return p;
    }
    const free = sp.filter((s) => s.kind === 'normal' && this.placeFree(s));
    return free.length ? pick(free) : null;
  }

  private setOccupied(s: SpaceDef, v: 0 | 1) {
    if (s.kind === 'pmr') this.frame.pmr[s.index] = v;
    else this.frame.places[s.index] = v;
    this.emitFrame();
  }

  // ------------------------------------------------------------ trajectoires
  private zoneMark(path: Path): Mark {
    // Arrêt avant la zone de jonction si un véhicule y manœuvre (sortie ou recul)
    const xStop = this.lay.entryX + R_IN + 9;
    return { s: path.find((x) => x <= xStop), gate: (c) => !this.zone.holder || this.zone.holder === c, cleared: false };
  }

  private inboundSegs(x0: number): Seg[] {
    const e = this.lay.entryX;
    const wb = ROAD.westboundZ;
    return [
      line([x0, wb], [e + R_IN, wb], V_ROAD),
      arc([e + R_IN, wb - R_IN], R_IN, Math.PI / 2, Math.PI, V_TURN),
      line([e, wb - R_IN], [e, LANE_HEAD_Z], V_LANE),
    ];
  }

  private spawnInbound(x0 = ROAD.xMax) {
    const r = Math.random();
    const badge: Badge = r < 0.11 ? 'invalide' : r < 0.24 ? 'pmr' : 'normal';
    const c = this.newCar(badge);
    const path = new Path(this.inboundSegs(x0));
    const bz = PARKING.barrierZ;
    const stopZ = bz + 1.0 + c.len / 2;
    const marks: Mark[] = [
      // Décision avant le virage : entrer ou poursuivre sur la route
      { s: path.find((x) => x <= -4), gate: (car) => this.decideTurnIn(car), cleared: false, noStop: true, evalAt: 25 },
      this.zoneMark(path),
      { s: path.find((_, z) => z <= stopZ), gate: (car) => this.atEntryBarrier(car), cleared: false },
      { s: path.length, gate: (car) => this.enterAisle(car), cleared: false },
    ];
    const ph = { path, reverse: false, marks, endStop: true, onEnd: () => {} };
    this.setPhases(c, [ph]);
    this.add(c, V_ROAD);
  }

  private spawnPassing(dir: 'O' | 'E') {
    const c = this.newCar('normal');
    const segs = dir === 'O' ? [line([ROAD.xMax, ROAD.westboundZ], [ROAD.xMin, ROAD.westboundZ], V_ROAD)] : [line([ROAD.xMin, ROAD.eastboundZ], [ROAD.xMax, ROAD.eastboundZ], V_ROAD)];
    const ph = this.phase(segs, { onEnd: (car) => (car.remove = true) });
    if (dir === 'O') ph.marks.push(this.zoneMark(ph.path));
    this.setPhases(c, [ph]);
    this.add(c, V_ROAD);
  }

  private spawnParked(s: SpaceDef) {
    const c = this.newCar(s.kind === 'pmr' ? 'pmr' : 'normal');
    c.place = s;
    const x = s.cx - (s.kind === 'pmr' ? 0.4 : 0);
    const ph = this.phase([line([x, PARK_Z + 0.4], [x, PARK_Z], 0.5)], {});
    this.setPhases(c, [ph]);
    c.s = ph.path.length;
    this.add(c, 0);
    this.park(c);
    this.frame.nb++;
  }

  // Le véhicule continue sur la route au lieu d'entrer
  private divert(c: SimCar) {
    const ph = this.phase([line([c.x, ROAD.westboundZ], [ROAD.xMin, ROAD.westboundZ], V_ROAD)], { onEnd: (car) => (car.remove = true) });
    if (c.x > this.lay.entryX + R_IN + 9) ph.marks.push(this.zoneMark(ph.path));
    if (c.place) this.reserved.delete(c.place.key);
    c.place = null;
    this.setPhases(c, [ph]);
  }

  // ------------------------------------------------------------- décisions
  private decideTurnIn(c: SimCar): boolean {
    const inLane = this.countCars((k) => k.inEntryLane);
    if (this.laneLock) {
      this.divert(c);
      return true;
    }
    if (c.badge === 'invalide') {
      if (inLane === 0) {
        this.laneLock = c;
        c.inEntryLane = true;
        c.state = 'entree';
      } else this.divert(c);
      return true;
    }
    const place = this.findPlace(c.badge);
    if (place && inLane < 2) {
      this.reserved.add(place.key);
      c.place = place;
      c.inEntryLane = true;
      c.state = 'entree';
    } else if (!place && inLane === 0) {
      // Parking complet : le conducteur se présente, l'accès lui sera refusé
      this.laneLock = c;
      c.inEntryLane = true;
      c.state = 'entree';
    } else this.divert(c);
    return true;
  }

  private atEntryBarrier(c: SimCar): boolean {
    const m = c.phases[c.pi].marks[2];
    if (Math.abs(m.s - c.s) < 0.4 && c.v < 0.3) this.entry.request(c);
    if (this.entry.car === c && this.entry.phase === 'lecture') this.borne('entree', 'lecture');
    return this.entry.isOpenFor(c);
  }

  // Lecture du badge à la borne d'entrée
  private decideEntry(c: SimCar): boolean {
    if (c.badge === 'invalide') {
      this.event('refus');
      this.borne('entree', 'refuse', 3);
      this.refuse(c);
      return false;
    }
    if (!c.place) {
      this.event('complet');
      this.borne('entree', 'refuse', 3);
      this.refuse(c);
      return false;
    }
    if (c.place.kind === 'pmr') this.event('pmr_ok');
    this.borne('entree', 'accepte', 3);
    return true;
  }

  // Accès refusé : le véhicule recule jusqu'à la route puis repart
  private refuse(c: SimCar) {
    const e = this.lay.entryX;
    const wb = ROAD.westboundZ;
    c.state = 'refuse';
    const rev = this.phase(
      [line([c.x, c.z], [e, wb - R_IN], V_REV * 1.4), arc([e + R_IN, wb - R_IN], R_IN, Math.PI, Math.PI / 2, V_REV * 1.4)],
      { reverse: true, endStop: true },
    );
    rev.marks.push({ s: Math.min(0.05, rev.path.length), gate: (car) => this.acquireZone(car), cleared: false });
    const fwd = this.phase([line([e + R_IN, wb], [ROAD.xMin, wb], V_ROAD)], { onEnd: (car) => (car.remove = true) });
    this.setPhases(c, [rev, fwd]);
  }

  private acquireZone(c: SimCar): boolean {
    const xa = this.lay.exitX - 10;
    const xb = this.lay.entryX + R_IN + 12;
    return this.zone.tryAcquire(c, () =>
      !this.anyCar(
        (k) =>
          k !== c &&
          !k.remove &&
          ((k.x > xa && k.x < xb && k.z > 34.2 && k.z < 40.6) ||
            // véhicule approchant trop vite pour s'arrêter avant la zone
            (Math.abs(k.z - ROAD.westboundZ) < 1 && k.x >= xb && k.x < xb + 16 && k.v > 3)),
      ),
    );
  }

  private enterAisle(c: SimCar): boolean {
    const ok = this.aisle.tryAcquire(c);
    if (ok && c.state !== 'allee') {
      c.state = 'allee';
      c.afterEntry = false;
      // Prolonge la trajectoire jusqu'à la place réservée
      const place = c.place!;
      const e = this.lay.entryX;
      const aN = PARKING.aisleNorthZ;
      const px = place.cx - (place.kind === 'pmr' ? 0.4 : 0);
      const rP = aN - PARK_Z;
      const ph = this.phase(
        [
          line([e, LANE_HEAD_Z], [e, aN + R_AISLE], V_AISLE),
          arc([e - R_AISLE, aN + R_AISLE], R_AISLE, 0, -Math.PI / 2, V_AISLE),
          line([e - R_AISLE, aN], [px + rP, aN], V_AISLE),
          arc([px + rP, PARK_Z], rP, Math.PI / 2, Math.PI, V_PARK),
          line([px, PARK_Z], [px, PARK_Z - 0.01], V_PARK),
        ],
        { endStop: true, onEnd: (car) => this.park(car) },
      );
      this.setPhases(c, [ph]);
      return false; // la nouvelle phase remplace l'ancienne
    }
    return ok;
  }

  private park(c: SimCar) {
    c.state = 'stationne';
    c.v = 0;
    c.parkedAt = [c.x, c.z];
    c.departAt = this.t + rand(28, 70);
    if (c.place) {
      this.reserved.delete(c.place.key);
      this.setOccupied(c.place, 1);
    }
    this.aisle.release(c);
  }

  private depart(c: SimCar): boolean {
    if (this.countCars((k) => k.inExitLane) >= 2) return false;
    if (!this.aisle.tryAcquire(c)) return false;
    const px = c.x;
    const aS = PARKING.aisleSouthZ;
    const x0 = this.lay.exitX;
    const wb = ROAD.westboundZ;
    const rR = aS - 5.8;
    const bz = PARKING.barrierZ;
    const stopZ = bz - 1.0 - c.len / 2;
    c.state = 'sortie';
    c.inExitLane = true;
    const rev = this.phase([line([px, PARK_Z], [px, 5.8], V_REV), arc([px - rR, 5.8], rR, 0, Math.PI / 2, V_REV)], { reverse: true, endStop: true });
    const fwd = this.phase(
      [
        line([px - rR, aS], [x0 - R_EXIT, aS], V_AISLE),
        arc([x0 - R_EXIT, aS + R_EXIT], R_EXIT, -Math.PI / 2, 0, V_AISLE),
        line([x0, aS + R_EXIT], [x0, wb - R_MERGE], V_LANE),
        arc([x0 - R_MERGE, wb - R_MERGE], R_MERGE, 0, Math.PI / 2, V_TURN),
        line([x0 - R_MERGE, wb], [ROAD.xMin, wb], V_ROAD),
      ],
      { onEnd: (car) => (car.remove = true) },
    );
    fwd.marks.push(
      { s: fwd.path.find((_, z) => z >= stopZ), gate: (car) => this.atExitBarrier(car, stopZ), cleared: false },
      { s: fwd.path.find((_, z) => z >= 31.4), gate: (car) => this.acquireZone(car), cleared: false },
    );
    this.setPhases(c, [rev, fwd]);
    return true;
  }

  private atExitBarrier(c: SimCar, stopZ: number): boolean {
    if (Math.abs(c.z - stopZ) < 0.4 && c.v < 0.3) this.exit.request(c);
    if (this.exit.car === c && this.exit.phase === 'lecture') this.borne('sortie', 'lecture');
    return this.exit.isOpenFor(c);
  }

  // ------------------------------------------------------------ cinématique
  private pose(c: SimCar) {
    const ph = c.phases[c.pi];
    if (!ph) return;
    const p = ph.path.at(c.s, this.tmp);
    c.x = p.x;
    c.z = p.z;
    c.hx = ph.reverse ? -p.dx : p.dx;
    c.hz = ph.reverse ? -p.dz : p.dz;
  }

  // Distance libre devant le véhicule, le long de sa propre trajectoire
  private freeDistance(c: SimCar): number {
    const ph = c.phases[c.pi];
    const look = Math.min(ph.path.length - c.s, (c.v * c.v) / (2 * DEC) + 7);
    if (look <= 0) return Infinity;
    const off = c.len / 2 - 0.95;
    const p = this.tmp;
    for (let d = 0.6; d <= look; d += 0.6) {
      ph.path.at(c.s + d, p);
      const hx = ph.reverse ? -p.dx : p.dx;
      const hz = ph.reverse ? -p.dz : p.dz;
      const ax = p.x + hx * off, az = p.z + hz * off;
      const bx = p.x - hx * off, bz = p.z - hz * off;
      for (const k of this.cars.values()) {
        if (k === c || k.remove) continue;
        if (Math.abs(k.x - p.x) > 7 || Math.abs(k.z - p.z) > 7) continue;
        const ko = k.len / 2 - 0.95;
        const kx1 = k.x + k.hx * ko, kz1 = k.z + k.hz * ko;
        const kx2 = k.x - k.hx * ko, kz2 = k.z - k.hz * ko;
        const lim = 1.85 * 1.85;
        if (
          (ax - kx1) ** 2 + (az - kz1) ** 2 < lim ||
          (ax - kx2) ** 2 + (az - kz2) ** 2 < lim ||
          (bx - kx1) ** 2 + (bz - kz1) ** 2 < lim ||
          (bx - kx2) ** 2 + (bz - kz2) ** 2 < lim
        )
          return d - 0.6;
      }
    }
    return Infinity;
  }

  private stepCar(c: SimCar, dt: number) {
    if (c.state === 'stationne') {
      if (this.t >= c.departAt && !this.depart(c)) c.departAt = this.t + 1.5;
      return;
    }
    const ph = c.phases[c.pi];
    if (!ph) return;
    const L = ph.path.length;
    const here = ph.path.at(c.s, this.tmp);
    let vt = ph.reverse ? Math.min(here.v, V_REV * 1.4) : here.v;
    const stopV = (d: number) => Math.sqrt(Math.max(0, 2 * DEC * d));
    // Points d'arrêt et de décision
    for (const m of ph.marks) {
      if (m.cleared || m.s < c.s - 0.5) continue;
      const d = m.s - c.s;
      const evalDist = m.evalAt ?? (c.v * c.v) / (2 * DEC) + 3;
      if (d <= evalDist) {
        const before = c.phases;
        const pass = m.gate(c);
        if (c.phases !== before) return; // trajectoire remplacée
        if (pass) {
          m.cleared = true;
          continue;
        }
      }
      if (!m.noStop) {
        vt = Math.min(vt, d < 0.12 ? 0 : stopV(d));
        break;
      }
    }
    if (ph.endStop) vt = Math.min(vt, L - c.s < 0.05 ? 0 : stopV(L - c.s));
    // Anticollision
    const free = this.freeDistance(c);
    if (free !== Infinity) vt = Math.min(vt, free < 0.8 ? 0 : stopV(free - 0.8));
    const v0 = c.v;
    c.v = vt > c.v ? Math.min(vt, c.v + ACC * dt) : Math.max(vt, c.v - DEC * 2.2 * dt);
    c.braking = c.v < v0 - 1e-3 || (c.v < 0.05 && vt < 0.05);
    c.reversing = ph.reverse && c.v > 0.02;
    c.s = Math.min(L, c.s + c.v * dt);
    // Arrivée en fin de manœuvre : on termine exactement sur le point final
    if (ph.endStop && L - c.s < 0.06 && c.v < 0.3) {
      c.s = L;
      c.v = 0;
    }
    this.pose(c);

    // Fin de phase
    if (c.s >= L - 0.02 && (!ph.endStop || c.v < 0.05)) {
      const before = c.phases;
      ph.onEnd(c);
      if (c.phases === before && !c.remove && (c.state as SimCar['state']) !== 'stationne') {
        if (c.pi < c.phases.length - 1) {
          c.pi++;
          c.s = 0;
          c.v = 0;
          this.pose(c);
        }
      }
    }
    this.watch(c);
  }

  // Passages remarquables : barrières, libération des zones, place quittée
  private watch(c: SimCar) {
    const bz = PARKING.barrierZ;
    if ((c.state === 'entree') && !c.crossed && c.z < bz && Math.abs(c.x - this.lay.entryX) < 1.5) {
      c.crossed = true;
      c.inEntryLane = false;
      c.afterEntry = true;
      c.state = 'apres_barriere';
      this.frame.nb++;
      this.event('entree');
      useTraffic.setState((s) => ({ irEntreeCount: s.irEntreeCount + 1 }));
    }
    if (c.state === 'sortie') {
      if (c.parkedAt && c.place && Math.hypot(c.x - c.parkedAt[0], c.z - c.parkedAt[1]) > 2.4) {
        this.setOccupied(c.place, 0);
        c.parkedAt = null;
      }
      if (this.aisle.holder === c && c.z > LANE_HEAD_Z - 0.5 && Math.abs(c.x - this.lay.exitX) < 0.5) this.aisle.release(c);
      if (!c.exitCounted && c.z > bz && Math.abs(c.x - this.lay.exitX) < 1.5) {
        c.exitCounted = true;
        c.afterExit = true;
        c.inExitLane = false;
        this.frame.nb = Math.max(0, this.frame.nb - 1);
        this.event('sortie');
      }
      if (c.afterExit && c.z > 36 && c.x < this.lay.exitX - 1) c.afterExit = false;
    }
    if (c.state === 'refuse' && this.laneLock === c && c.phases[c.pi] && !c.phases[c.pi].reverse) {
      this.laneLock = null;
      c.inEntryLane = false;
    }
    if (this.zone.holder === c && c.z > 37 && c.x < this.lay.exitX - 12) this.zone.release(c);
  }

  step(dtRaw: number) {
    if (!this.running) return;
    const dt = Math.min(0.05, dtRaw);
    this.t += dt;
    this.entry.update(dt);
    this.exit.update(dt);
    for (const k of ['entree', 'sortie'] as const) {
      if (this.borneTimers[k] > 0) {
        this.borneTimers[k] -= dt;
        if (this.borneTimers[k] <= 0) this.borne(k, 'veille');
      }
    }
    const prevBar = this.frame.bar;
    for (const c of this.cars.values()) this.stepCar(c, dt);
    // Suppression des véhicules sortis de la scène
    let removed = false;
    for (const c of [...this.cars.values()])
      if (c.remove) {
        this.aisle.release(c);
        this.zone.release(c);
        if (this.laneLock === c) this.laneLock = null;
        this.cars.delete(c.id);
        removed = true;
      }
    if (removed) useTraffic.setState({ carIds: [...this.cars.keys()] });
    // Barrière : le champ "bar" de la trame reflète l'une ou l'autre barrière
    const bar = this.entry.phase === 'ouverture' || this.entry.phase === 'ouvert' || this.exit.phase === 'ouverture' || this.exit.phase === 'ouvert' ? 1 : 0;
    if (bar !== prevBar) {
      this.frame.bar = bar;
      this.onFrame?.(this.currentFrame());
    }
    // Capteur IR d'entrée : faisceau coupé si un véhicule se trouve dans la voie au droit de la cellule
    const cut = this.anyCar((c) => Math.abs(c.x - this.lay.entryX) < 1.4 && Math.abs(c.z - IR_ENTREE_Z) < c.len / 2);
    const st = useTraffic.getState();
    if (cut !== st.irEntreeCoupe) useTraffic.setState(cut ? { irEntreeCoupe: true, lastIrEntree: Date.now() } : { irEntreeCoupe: false });
    const moving = this.countCars((c) => c.state !== 'stationne');
    if (moving !== st.enCirculation) useTraffic.setState({ enCirculation: moving });
    // Arrivées
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = rand(3.5, 8);
      if (this.cars.size < 16) {
        const parked = this.countCars((c) => c.state === 'stationne' || !!c.place);
        const toPark = Math.random() < (parked < this.lay.spaces.length ? 0.6 : 0.3);
        const clearW = !this.anyCar((c) => Math.abs(c.z - ROAD.westboundZ) < 1.2 && c.x > ROAD.xMax - 16);
        const clearE = !this.anyCar((c) => Math.abs(c.z - ROAD.eastboundZ) < 1.2 && c.x < ROAD.xMin + 16);
        if (toPark && clearW) this.spawnInbound();
        else if (Math.random() < 0.5 && clearW) this.spawnPassing('O');
        else if (clearE) this.spawnPassing('E');
      }
    }
  }
}

export const traffic = new TrafficSim();

// Accès de diagnostic en développement uniquement (tests automatisés)
if (import.meta.env.DEV) {
  void import('../parking/store').then((m) => {
    (window as unknown as { __diag: unknown }).__diag = { traffic, parking: m.useParking };
  });
}
