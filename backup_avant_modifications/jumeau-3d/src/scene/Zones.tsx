import { Line } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { GYM, PARKING, SCHOOL, SITE, parkingLayout } from '../config/site';
import { useParking } from '../data/parking/store';
import { useUI, type Zone } from '../state/ui';
import { LABEL_PRIO, SceneLabel } from './labels/SceneLabel';

// Zones interactives : survol = contour lumineux au sol, clic = transition vers la zone.

type P2 = [number, number];

export function zoneOutline(zone: Exclude<Zone, 'site'>, nP = PARKING.defaultPlaces, nM = PARKING.defaultPmr): P2[] {
  if (zone === 'school') {
    const m = SCHOOL.main, n = SCHOOL.north;
    return [
      [m.x0 - 1.5, n.z0 - 1.5],
      [n.x1 + 1.5, n.z0 - 1.5],
      [n.x1 + 1.5, n.z1 + 1.5],
      [SCHOOL.preau.x1 + 0.8, n.z1 + 1.5],
      [SCHOOL.preau.x1 + 0.8, m.z1 + 1.5],
      [m.x0 - 1.5, m.z1 + 1.5],
    ];
  }
  if (zone === 'gym') {
    const a = GYM.annex;
    return [
      [a.x0 - 1.2, GYM.z0 - 1.6],
      [GYM.x1 + 1.6, GYM.z0 - 1.6],
      [GYM.x1 + 1.6, GYM.z1 + 3.4],
      [a.x0 - 1.2, GYM.z1 + 3.4],
    ];
  }
  const l = parkingLayout(nP, nM);
  return [
    [l.lotX0 - 1.2, PARKING.rowBackZ - 3.6],
    [l.accessX1 + 1.4, PARKING.rowBackZ - 3.6],
    [l.accessX1 + 1.4, SITE.sidewalkN.z0 - 0.2],
    [l.accessX0 - 1.4, SITE.sidewalkN.z0 - 0.2],
    [l.accessX0 - 1.4, PARKING.aisleZ1 + 1.0],
    [l.lotX0 - 1.2, PARKING.aisleZ1 + 1.0],
  ];
}

function Outline({ pts, active, visible }: { pts: P2[]; active: boolean; visible: boolean }) {
  const fill = useRef<THREE.MeshBasicMaterial>(null);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, [pts]);
  const line = useMemo(() => [...pts, pts[0]].map(([x, z]) => new THREE.Vector3(x, 0.2, z)), [pts]);
  useFrame((s, dt) => {
    if (!fill.current) return;
    const target = visible ? (active ? 0.16 + 0.05 * Math.sin(s.clock.elapsedTime * 3) : 0.05) : 0;
    fill.current.opacity = THREE.MathUtils.damp(fill.current.opacity, target, 6, dt);
  });
  return (
    <group>
      <mesh geometry={shape} rotation-x={-Math.PI / 2} position-y={0.18} renderOrder={5}>
        <meshBasicMaterial ref={fill} color="#5fc4d4" transparent opacity={0} depthWrite={false} />
      </mesh>
      {visible && (
        <Line points={line} color={active ? '#7fd8e6' : '#e9f3f6'} lineWidth={active ? 2.6 : 1.4} dashed={!active} dashSize={1.2} gapSize={0.8} transparent opacity={0.95} />
      )}
    </group>
  );
}

function ZoneLabel({ position, title, sub, primary, priority, onClick, onHover }: { position: [number, number, number]; title: string; sub: string; primary: boolean; priority: number; onClick: () => void; onHover: (h: boolean) => void }) {
  return (
    <SceneLabel position={position} priority={priority} interactive>
      <button className={'zone-label' + (primary ? ' primary' : ' secondary')} onClick={onClick} onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)}>
        <strong>{title}</strong>
        <span>{sub}</span>
      </button>
    </SceneLabel>
  );
}

// Enveloppe cliquable autour d'une installation
export function ZoneGroup({ zone, children }: { zone: Exclude<Zone, 'site'>; children: ReactNode }) {
  const current = useUI((s) => s.zone);
  const hover = useUI((s) => s.hoverZone);
  const setHover = useUI((s) => s.setHover);
  const goParking = useUI((s) => s.goParking);
  const goGym = useUI((s) => s.goGym);
  const goSchool = useUI((s) => s.goSchool);
  const source = useParking((s) => s.source);
  const frame = useParking((s) => s.frame);
  const nP = frame?.places.length ?? PARKING.defaultPlaces;
  const nM = frame?.pmr.length ?? PARKING.defaultPmr;
  const pts = useMemo(() => zoneOutline(zone, nP, nM), [zone, nP, nM]);
  const selectable = current !== zone;
  const go = () => (zone === 'parking' ? goParking() : zone === 'gym' ? goGym() : goSchool());

  const handlers = selectable
    ? {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHover(zone);
          document.body.style.cursor = 'pointer';
        },
        onPointerOut: () => {
          setHover(null);
          document.body.style.cursor = '';
        },
        onClick: (e: ThreeEvent<MouseEvent>) => {
          // Un clic au bout d'un glisser (rotation caméra) ne doit pas naviguer
          if (e.delta > 6) return;
          e.stopPropagation();
          setHover(null);
          document.body.style.cursor = '';
          go();
        },
      }
    : {};

  const labelPos: [number, number, number] =
    zone === 'parking' ? [-52, 5, 3] : zone === 'gym' ? [(GYM.x0 + GYM.x1) / 2, GYM.ridge + 3.5, GYM.zMid] : [(SCHOOL.main.x0 + SCHOOL.main.x1) / 2, SCHOOL.main.h + 4, -6];
  const libres = frame ? frame.places.filter((v) => !v).length : null;
  const pmrLibre = frame ? !frame.pmr[0] : null;
  const label = {
    parking: {
      title: 'SUPERVISION DU PARKING',
      sub: frame ? (source === 'demo' ? `${libres} places libres · PMR ${pmrLibre ? 'libre' : 'occupée'} · simulé` : `PMR ${pmrLibre ? 'libre' : 'occupée'} (mesure IR)`) : 'en attente des données',
      prio: LABEL_PRIO.parking,
    },
    gym: { title: 'Gymnase', sub: 'terrain de volley-ball', prio: LABEL_PRIO.gymnase },
    school: { title: 'Bâtiment scolaire', sub: 'vue extérieure', prio: LABEL_PRIO.ecole },
  }[zone];

  return (
    <group>
      <group {...handlers}>{children}</group>
      <Outline pts={pts} active={hover === zone} visible={current === 'site' || (selectable && hover === zone)} />
      {current === 'site' && (
        <ZoneLabel
          position={labelPos}
          title={label.title}
          sub={label.sub}
          primary={zone === 'parking'}
          priority={label.prio}
          onClick={go}
          onHover={(h) => setHover(h ? zone : null)}
        />
      )}
    </group>
  );
}
