// Grove Mega Shield : carte empilée sur la Mega. Les ports Grove et le bloc servo
// sont placés de façon SCHÉMATIQUE (emplacements réels non relevés).
import { useMemo } from 'react';
import { shieldPins, grovePorts, servoBlock, SHIELD, MEGA_LAYOUT, PITCH } from '../data/pins';
import { Pcb, FemaleHeaders, MalePins, GroveSocket } from './parts';
import { silkTexture, text, rect, traces } from './silk';

const { mx, mz } = MEGA_LAYOUT;

export function ShieldModel() {
  const tex = useMemo(
    () =>
      silkTexture('shield', SHIELD.w, SHIELD.d, (ctx, mm) => {
        traces(ctx, mm, SHIELD.w, SHIELD.d, 3, 'rgba(160,200,255,0.14)', 60);
        const W = 'rgba(255,255,255,0.92)';
        for (const port of grovePorts) {
          const xc = port.x + SHIELD.w / 2;
          const yc = port.z + SHIELD.d / 2;
          rect(ctx, mm, xc - 5.6, yc - 3, 11.2, 6);
          const above = port.z < 0;
          text(ctx, mm, port.label, xc, above ? yc + 5 : yc - 5, 1.35, { color: W, weight: 700 });
        }
        // bloc servo
        servoBlock.rows.forEach((row, r) => {
          const yc = servoBlock.z + r * PITCH + SHIELD.d / 2;
          text(ctx, mm, row, servoBlock.x + SHIELD.w / 2 - 2.8, yc, 1.1, { color: W, align: 'right' });
        });
        const bx = servoBlock.x + SHIELD.w / 2;
        text(ctx, mm, 'G', bx, servoBlock.z + SHIELD.d / 2 - 2.4, 0.9, { color: W });
        text(ctx, mm, 'V', bx + PITCH, servoBlock.z + SHIELD.d / 2 - 2.4, 0.9, { color: W });
        text(ctx, mm, 'S', bx + PITCH * 2, servoBlock.z + SHIELD.d / 2 - 2.4, 0.9, { color: W });
        text(ctx, mm, 'Grove - Mega Shield', 50.8, 26.2, 3.1, { color: W, weight: 800 });
        text(ctx, mm, 'disposition des ports : schématique', 50.8, 30.6, 1.3, { color: 'rgba(255,255,255,0.6)' });
      }),
    [],
  );
  const pass = useMemo(() => shieldPins.filter((p) => p.id.startsWith('T_')).map((p) => [p.pos[0], 0, p.pos[2]] as [number, number, number]), []);
  const servoPinsPos = useMemo(() => shieldPins.filter((p) => p.group === 'Bloc servo GND/VCC/PWM').map((p) => [p.pos[0], 0, p.pos[2]] as [number, number, number]), []);
  return (
    <group>
      {/* Broches mâles qui descendent dans la Mega */}
      <MalePins positions={pass} length={7} base={0} down />
      <Pcb w={SHIELD.w} d={SHIELD.d} color="#1d4f91" texture={tex} radius={1.5} holes={[[mx(15.24), mz(50.8), 1.6], [mx(66.04), mz(7.62), 1.6], [mx(90.17), mz(50.8), 1.6]]} />
      <FemaleHeaders positions={pass} />
      <MalePins positions={servoPinsPos} length={8.5} base={1.6} />
      {grovePorts.map((p) => (
        <GroveSocket key={p.id} position={[p.x, 1.6, p.z]} rot={p.rot} />
      ))}
    </group>
  );
}
