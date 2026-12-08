// Clavier, écran LCD, modules Grove, servomoteurs, lasers, ultrason, alimentations.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { KEYPAD, keypadPins, LCD, TWIG, US, SERVO, LASER, PITCH } from '../data/pins';
import { Pcb, GroveSocket, Chip, Smd, SoftShadow, MAT, GEO, Crystal } from './parts';
import { silkTexture, text, FONT, MONO } from './silk';
import { runtime } from '../state/store';
import { useEffects } from '../scene/effects';

// ------------------------------------------------------------------ Clavier 4x4
const KEYS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
export function KeypadModel() {
  const tex = useMemo(
    () =>
      silkTexture('keypad', KEYPAD.d, KEYPAD.w, (ctx, mm) => {
        // dessiné « debout » (nappe en bas) puis tourné pour que la nappe pointe vers -X
        ctx.fillStyle = '#1a1b1f';
        ctx.fillRect(0, 0, mm(KEYPAD.d), mm(KEYPAD.w));
        const kw = 15.5;
        const gap = 2.6;
        const x0 = (KEYPAD.d - (4 * kw + 3 * gap)) / 2;
        const y0 = (KEYPAD.w - (4 * kw + 3 * gap)) / 2;
        KEYS.forEach((k, i) => {
          const c = i % 4;
          const r = Math.floor(i / 4);
          const x = x0 + c * (kw + gap);
          const y = y0 + r * (kw + gap);
          ctx.fillStyle = c === 3 ? '#c4302b' : r === 3 && c !== 1 ? '#2b5fc4' : '#f1f1ee';
          ctx.beginPath();
          ctx.roundRect(mm(x), mm(y), mm(kw), mm(kw), mm(2));
          ctx.fill();
          text(ctx, mm, k, x + kw / 2, y + kw / 2 + 0.4, 7, { color: c === 3 || (r === 3 && c !== 1) ? '#fff' : '#1d1d1f', weight: 700 });
        });
      }, 10),
    [],
  );
  const ribbonTex = useMemo(
    () =>
      silkTexture('ribbon', KEYPAD.tail, 20, (ctx, mm) => {
        ctx.fillStyle = 'rgba(210,210,215,0.35)';
        ctx.fillRect(0, 0, mm(KEYPAD.tail), mm(20));
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = 'rgba(190,190,200,0.95)';
          ctx.fillRect(0, mm(10 - 8.9 + i * PITCH - 0.5), mm(KEYPAD.tail), mm(1));
        }
      }, 8),
    [],
  );
  const conX = -KEYPAD.w / 2 - KEYPAD.tail - 3;
  return (
    <group>
      <SoftShadow w={KEYPAD.w} d={KEYPAD.d} />
      <mesh position={[0, 0.5, 0]} scale={[KEYPAD.w, 1, KEYPAD.d]} geometry={GEO.box} castShadow>
        <meshStandardMaterial color="#121316" roughness={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 2]} position={[0, 1.02, 0]}>
        <planeGeometry args={[KEYPAD.d, KEYPAD.w]} />
        <meshStandardMaterial map={tex} roughness={0.35} />
      </mesh>
      {/* nappe souple */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-KEYPAD.w / 2 - KEYPAD.tail / 2, 0.25, 0]}>
        <planeGeometry args={[KEYPAD.tail, 20]} />
        <meshStandardMaterial map={ribbonTex} transparent side={THREE.DoubleSide} roughness={0.3} />
      </mesh>
      {/* connecteur femelle 8 points */}
      <mesh position={[conX, 2.6, 0]} scale={[6, 5.2, 20.4]} geometry={GEO.box} material={MAT.blackPlastic} castShadow />
      {keypadPins.map((p) => (
        <mesh key={p.id} position={[conX - 3.01, 2.6, p.pos[2]]} scale={[0.02, 1, 1]} geometry={GEO.box} material={MAT.hole} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ Écran LCD RGB
const LCD_COLORS = { bleu: '#2f7bff', vert: '#2fd35a', rouge: '#ff3030' };
function lcdCanvas() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 160;
  return c;
}
export function LcdModel() {
  const canvas = useMemo(lcdCanvas, []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [canvas]);
  const fx = useEffects();
  const lcd = fx.lcd ?? { l1: 'Libres N:4 PMR:1', l2: 'Bienvenue', color: 'bleu' as const };
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  useEffect(() => {
    const ctx = canvas.getContext('2d')!;
    const bg = LCD_COLORS[lcd.color];
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 160);
    // grille de caractères 5x8
    const cw = 640 / 16;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) ctx.fillRect(i * cw + 3, r * 80 + 8, cw - 6, 64);
    ctx.fillStyle = '#f4faff';
    ctx.font = `600 54px ${MONO}`;
    ctx.textBaseline = 'middle';
    const draw = (s: string, row: number) => {
      for (let i = 0; i < Math.min(16, s.length); i++) {
        ctx.textAlign = 'center';
        ctx.fillText(s[i], i * cw + cw / 2, row * 80 + 42);
      }
    };
    draw(lcd.l1, 0);
    draw(lcd.l2, 1);
    tex.needsUpdate = true;
    if (glow.current) glow.current.emissive.set(bg);
  }, [lcd.l1, lcd.l2, lcd.color, canvas, tex]);
  const pcbTex = useMemo(
    () =>
      silkTexture('lcdpcb', LCD.w, LCD.d, (ctx, mm) => {
        text(ctx, mm, 'Grove - LCD RGB Backlight', LCD.w / 2 + 8, 3.3, 1.6, { color: 'rgba(255,255,255,0.9)', weight: 700 });
        text(ctx, mm, 'I2C', 12, 9.6, 1.3, { color: 'rgba(255,255,255,0.9)' });
      }),
    [],
  );
  return (
    <group>
      <SoftShadow w={LCD.w} d={LCD.d} />
      <Pcb w={LCD.w} d={LCD.d} color="#1b6a3a" texture={pcbTex} holes={[[-LCD.w / 2 + 2.5, -LCD.d / 2 + 2.5, 1.5], [LCD.w / 2 - 2.5, -LCD.d / 2 + 2.5, 1.5], [-LCD.w / 2 + 2.5, LCD.d / 2 - 2.5, 1.5], [LCD.w / 2 - 2.5, LCD.d / 2 - 2.5, 1.5]]} />
      {/* cadre métallique et verre */}
      <mesh position={[0, 1.6 + 4, 3]} scale={[71, 8, 26]} geometry={GEO.box} castShadow>
        <meshStandardMaterial color="#26282c" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.6 + 8.02, 3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[64.5, 16]} />
        <meshStandardMaterial ref={glow} map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.9} roughness={0.15} />
      </mesh>
      <GroveSocket position={[-LCD.w / 2 + 12, 1.6, -LCD.d / 2 + 4]} />
      <Chip w={5} d={5} t={0.9} position={[LCD.w / 2 - 8, 1.6, -LCD.d / 2 + 5]} />
    </group>
  );
}

// ------------------------------------------------------------------ Modules Grove 20 x 20
function TwigBase({ name, children, color = '#1e5aa8' }: { name: string; children?: React.ReactNode; color?: string }) {
  const tex = useMemo(
    () =>
      silkTexture(`twig_${name}`, TWIG.w, TWIG.d, (ctx, mm) => {
        text(ctx, mm, name, TWIG.w / 2, TWIG.d - 2, 1.5, { color: 'rgba(255,255,255,0.92)', weight: 700 });
        text(ctx, mm, 'GND VCC NC SIG', TWIG.w / 2, 5.8, 0.85, { color: 'rgba(255,255,255,0.75)', font: FONT });
      }),
    [name],
  );
  return (
    <group>
      <SoftShadow w={TWIG.w} d={TWIG.d} />
      <Pcb w={TWIG.w} d={TWIG.d} color={color} texture={tex} radius={1.2} holes={[[-TWIG.w / 2 + 2.2, 4, 1.2], [TWIG.w / 2 - 2.2, 4, 1.2]]} />
      <GroveSocket position={[0, 1.6, -TWIG.d / 2 + 2.5]} />
      {children}
    </group>
  );
}

export function GroveLedModel({ color, id }: { color: string; id: string }) {
  const fx = useEffects();
  const on = (fx as Record<string, unknown>)[id] === true;
  return (
    <TwigBase name={id === 'led_v' ? 'LED (verte)' : 'LED (rouge)'}>
      <group position={[0, 1.6, 3]}>
        <mesh position={[0, 3, 0]} scale={[2.5, 6, 2.5]} geometry={GEO.cyl}>
          <meshStandardMaterial color={color} transparent opacity={0.85} emissive={color} emissiveIntensity={on ? 3.2 : 0.1} roughness={0.15} toneMapped={!on} />
        </mesh>
        <mesh position={[0, 6, 0]}>
          <sphereGeometry args={[2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={color} transparent opacity={0.85} emissive={color} emissiveIntensity={on ? 3.2 : 0.1} roughness={0.15} toneMapped={!on} />
        </mesh>
        <mesh position={[0, 0.5, 0]} scale={[2.9, 1, 2.9]} geometry={GEO.cyl}>
          <meshStandardMaterial color={color} transparent opacity={0.7} />
        </mesh>
        {on && <pointLight color={color} intensity={350} distance={60} position={[0, 9, 0]} />}
      </group>
      {/* potentiomètre de réglage */}
      <group position={[6, 1.6, 2]}>
        <mesh position={[0, 1.2, 0]} scale={[4.6, 2.4, 4.6]} geometry={GEO.box} material={MAT.whitePlastic} />
        <mesh position={[0, 2.6, 0]} scale={[1.6, 0.6, 1.6]} geometry={GEO.cyl}>
          <meshStandardMaterial color="#2a62c9" />
        </mesh>
      </group>
      <Smd items={[[-6, 2, 90, 'r'], [-6, -2, 90, 'r']]} />
    </TwigBase>
  );
}

export function GroveBuzzerModel() {
  const fx = useEffects();
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const s = fx.buzzer ? 1 + ((clock.elapsedTime * 2) % 1) * 1.8 : 0.001;
    ring.current.scale.setScalar(s);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = fx.buzzer ? 0.6 * (1 - ((clock.elapsedTime * 2) % 1)) : 0;
  });
  return (
    <TwigBase name="Buzzer">
      <group position={[0, 1.6, 2.5]}>
        <mesh position={[0, 4.75, 0]} scale={[6, 9.5, 6]} geometry={GEO.cyl} material={MAT.blackPlastic} castShadow />
        <mesh position={[0, 9.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1, 20]} />
          <meshBasicMaterial color="#000" />
        </mesh>
        <mesh ref={ring} position={[0, 10, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[6.5, 7.2, 40]} />
          <meshBasicMaterial color="#f08c24" transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <Smd items={[[-7, 2, 90, 'r'], [7, 2, 90, 'c']]} />
    </TwigBase>
  );
}

export function LdrModel({ id }: { id: string }) {
  const tex = useMemo(
    () =>
      silkTexture('ldrface', 6, 6, (ctx, mm) => {
        ctx.fillStyle = '#b8571f';
        ctx.beginPath();
        ctx.arc(mm(3), mm(3), mm(2.9), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f0d9a0';
        ctx.lineWidth = mm(0.35);
        ctx.beginPath();
        let x = 1.2;
        ctx.moveTo(mm(x), mm(1));
        for (let i = 0; i < 5; i++) {
          ctx.lineTo(mm(x), mm(5));
          x += 0.4;
          ctx.lineTo(mm(x), mm(5));
          ctx.lineTo(mm(x), mm(1));
          x += 0.4;
          ctx.lineTo(mm(x), mm(1));
        }
        ctx.stroke();
      }, 60),
    [],
  );
  const fx = useEffects();
  const cut = (id === 'ldr_in' ? fx.beam_in : fx.beam_out) === 'coupe';
  return (
    <TwigBase name={id === 'ldr_in' ? 'LDR entrée' : 'LDR sortie'}>
      <group position={[0, 1.6, 3]}>
        <mesh position={[0, 3, 0]} scale={[0.25, 6, 0.25]} geometry={GEO.cyl} material={MAT.tin} />
        <mesh position={[-1.5, 3, 0]} scale={[0.2, 6, 0.2]} geometry={GEO.cyl} material={MAT.tin} />
        <mesh position={[-0.75, 6.4, 0]} scale={[3, 1.6, 3]} geometry={GEO.cyl}>
          <meshStandardMaterial color="#d9cfa8" roughness={0.4} emissive="#ff3b2f" emissiveIntensity={cut ? 0 : 0.35} />
        </mesh>
        <mesh position={[-0.75, 7.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.9, 24]} />
          <meshStandardMaterial map={tex} roughness={0.3} />
        </mesh>
      </group>
      <Smd items={[[6, 2, 90, 'r'], [-6, -2, 0, 'r']]} />
    </TwigBase>
  );
}

// ------------------------------------------------------------------ Ultrason Grove
export function UltrasonicModel() {
  const tex = useMemo(
    () =>
      silkTexture('us', US.w, US.d, (ctx, mm) => {
        text(ctx, mm, 'Ultrasonic Ranger', US.w / 2, 3, 1.4, { color: 'rgba(255,255,255,0.9)', weight: 700 });
        text(ctx, mm, 'SIG NC VCC GND', US.w / 2, US.d - 6, 0.85, { color: 'rgba(255,255,255,0.75)' });
      }),
    [],
  );
  const fx = useEffects();
  const waves = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!waves.current) return;
    waves.current.visible = !!fx.pmrCar;
    waves.current.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.9 + i / 3) % 1;
      c.position.z = -10 - t * 40;
      c.scale.setScalar(1 + t * 1.4);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - t);
    });
  });
  return (
    <group>
      <SoftShadow w={US.w} d={US.d} />
      <Pcb w={US.w} d={US.d} color="#1e5aa8" texture={tex} holes={[[-US.w / 2 + 2.5, 0, 1.2], [US.w / 2 - 2.5, 0, 1.2]]} />
      {[-13.5, 13.5].map((x) => (
        <group key={x} position={[x, 1.6, -1]}>
          <mesh position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 12, 8]} geometry={GEO.cyl} material={MAT.steel} castShadow />
          <mesh position={[0, 6, -6.02]} rotation={[0, 0, 0]}>
            <circleGeometry args={[7, 28]} />
            <meshStandardMaterial color="#2b2d31" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Crystal position={[0, 1.6, -3]} len={7} />
      <Chip w={4.9} d={3.9} t={1.4} position={[0, 1.6, 3.5]} legs={4} />
      <GroveSocket position={[0, 1.6, US.d / 2 - 2.5]} />
      <group ref={waves} position={[0, 7.6, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <torusGeometry args={[9, 0.35, 6, 40, Math.PI]} />
            <meshBasicMaterial color="#5bd6ff" transparent opacity={0.4} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ Servomoteur
export function ServoModel({ id }: { id: string }) {
  const horn = useRef<THREE.Group>(null);
  useFrame(() => {
    if (horn.current) horn.current.rotation.y = THREE.MathUtils.degToRad(runtime.servo[id] ?? 0);
  });
  const tex = useMemo(
    () =>
      silkTexture('servolabel', 12.2, 14, (ctx, mm) => {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(0, 0, mm(12.2), mm(14));
        text(ctx, mm, 'MICRO', 6.1, 4, 1.8, { color: '#1b3a8a', weight: 800 });
        text(ctx, mm, 'SERVO', 6.1, 7, 1.8, { color: '#1b3a8a', weight: 800 });
        text(ctx, mm, '9g', 6.1, 10.5, 2, { color: '#1b3a8a', weight: 800 });
      }, 30),
    [],
  );
  const body = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#2f6fd6', roughness: 0.35, transmission: 0.25, thickness: 2, transparent: true, opacity: 0.92 }), []);
  return (
    <group>
      <SoftShadow w={SERVO.w} d={SERVO.d} />
      <mesh position={[0, 11.25, 0]} scale={[SERVO.w, 22.5, SERVO.d]} geometry={GEO.box} material={body} castShadow />
      {/* pattes de fixation */}
      <mesh position={[0, 16.2, 0]} scale={[32.2, 2.5, SERVO.d]} geometry={GEO.box} material={body} />
      {[-14.2, 14.2].map((x) => (
        <mesh key={x} position={[x, 16.2, 0]} rotation={[0, 0, 0]} scale={[1, 2.6, 1]} geometry={GEO.cyl} material={MAT.hole} />
      ))}
      <mesh position={[0, 11, SERVO.d / 2 + 0.01]}>
        <planeGeometry args={[12.2, 14]} />
        <meshStandardMaterial map={tex} />
      </mesh>
      {/* carter d'engrenages et axe de sortie */}
      <mesh position={[5.4, 23.5, 0]} scale={[6, 2, 6]} geometry={GEO.cyl} material={body} />
      <mesh position={[-0.6, 23, 0]} scale={[3.5, 1, 3.5]} geometry={GEO.cyl} material={body} />
      <group ref={horn} position={[5.4, 25.2, 0]}>
        <mesh scale={[2.6, 1.6, 2.6]} geometry={GEO.cyl} material={MAT.whitePlastic} />
        <mesh position={[-8, 0.2, 0]} scale={[16, 1.4, 3.6]} geometry={GEO.box} material={MAT.whitePlastic} castShadow />
        <mesh position={[-15.5, 0.2, 0]} scale={[1.8, 1.4, 1.8]} geometry={GEO.cyl} material={MAT.whitePlastic} />
        {[-4, -7, -10, -13].map((x) => (
          <mesh key={x} position={[x, 0.95, 0]} scale={[0.45, 0.05, 0.45]} geometry={GEO.cyl} material={MAT.hole} />
        ))}
      </group>
      {/* gaine des 3 fils */}
      <mesh position={[-SERVO.w / 2 - 0.3, 4.5, 0]} scale={[0.6, 2.2, 4.4]} geometry={GEO.box} material={body} />
    </group>
  );
}

// ------------------------------------------------------------------ Laser
export function LaserModel() {
  return (
    <group>
      <SoftShadow w={LASER.len} d={8} />
      <group position={[0, 3, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh scale={[LASER.dia / 2, LASER.len, LASER.dia / 2]} geometry={GEO.cyl} material={MAT.brass} castShadow />
        <mesh position={[0, -LASER.len / 2 + 2, 0]} scale={[LASER.dia / 2 + 0.15, 1.2, LASER.dia / 2 + 0.15]} geometry={GEO.cyl} material={MAT.brass} />
        <mesh position={[0, -LASER.len / 2 - 0.4, 0]} scale={[2.2, 0.8, 2.2]} geometry={GEO.cyl} material={MAT.blackPlastic} />
        <mesh position={[0, LASER.len / 2 + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]}>
          <circleGeometry args={[1.6, 20]} />
          <meshStandardMaterial color="#ff2a2a" emissive="#ff2020" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>
      {/* petite cale de maintien */}
      <mesh position={[0, 0.6, 0]} scale={[8, 1.2, 7]} geometry={GEO.box} material={MAT.darkPlastic} />
    </group>
  );
}

// ------------------------------------------------------------------ Chargeur USB
export function ChargerModel() {
  const tex = useMemo(
    () =>
      silkTexture('charger', 40, 42, (ctx, mm) => {
        text(ctx, mm, 'USB', 20, 10, 3, { color: '#777', weight: 700 });
        text(ctx, mm, '5V ⎓ 2A', 20, 30, 3, { color: '#777', weight: 700 });
        text(ctx, mm, 'modèle non précisé', 20, 35, 1.8, { color: '#999' });
      }, 10),
    [],
  );
  return (
    <group>
      <SoftShadow w={40} d={26} />
      <mesh position={[0, 21, 0]} castShadow>
        <boxGeometry args={[40, 42, 26]} />
        <meshStandardMaterial color="#f3f3f1" roughness={0.35} />
      </mesh>
      <mesh position={[0, 21, 13.02]}>
        <planeGeometry args={[40, 42]} />
        <meshStandardMaterial map={tex} transparent />
      </mesh>
      {/* prise USB-A sur la face avant */}
      <mesh position={[0, 30, 12.6]} scale={[12.5, 5, 1]} geometry={GEO.box} material={MAT.hole} />
      <mesh position={[0, 30.6, 12.7]} scale={[11, 1.6, 1]} geometry={GEO.box} material={MAT.whitePlastic} />
      {/* fiches secteur à l'arrière */}
      {[-9.5, 9.5].map((x) => (
        <mesh key={x} position={[x, 21, -13 - 9]} rotation={[Math.PI / 2, 0, 0]} scale={[2, 19, 2]} geometry={GEO.cyl} material={MAT.steel} />
      ))}
    </group>
  );
}

/** Source USB non documentée : simple repère translucide. */
export function UsbSourceModel() {
  return (
    <group>
      <mesh position={[-4, 3, 0]}>
        <boxGeometry args={[14, 8, 16]} />
        <meshStandardMaterial color="#9aa4b2" transparent opacity={0.25} roughness={0.6} />
      </mesh>
      <mesh position={[-4, 3, 0]}>
        <boxGeometry args={[14.2, 8.2, 16.2]} />
        <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.4} />
      </mesh>
    </group>
  );
}
