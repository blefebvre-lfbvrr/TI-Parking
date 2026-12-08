// Arduino Mega 2560 R3 : 101,6 x 53,34 mm. Positions des éléments d'après le
// gabarit de la carte (coordonnées Arduino en mm, converties par mx / mz).
import { useMemo } from 'react';
import { megaPins, MEGA, MEGA_LAYOUT, PITCH } from '../data/pins';
import { Pcb, FemaleHeaders, MalePins, QFP, Chip, Smd, SmdLed, ElCap, Crystal, Button, UsbB, BarrelJack, SoftShadow } from './parts';
import { silkTexture, text, rect, traces, FONT } from './silk';

const { mx, mz } = MEGA_LAYOUT;
const HOLES: [number, number, number][] = [
  [mx(13.97), mz(2.54), 1.6],
  [mx(15.24), mz(50.8), 1.6],
  [mx(66.04), mz(7.62), 1.6],
  [mx(66.04), mz(35.56), 1.6],
  [mx(90.17), mz(50.8), 1.6],
  [mx(97.2), mz(2.3), 1.4],
];

export function megaSilk() {
  return silkTexture('mega', MEGA.w, MEGA.d, (ctx, mm) => {
    traces(ctx, mm, MEGA.w, MEGA.d, 7, 'rgba(120,230,235,0.16)', 70);
    const W = 'rgba(255,255,255,0.93)';
    // Étiquettes des broches à partir des mêmes données que les connecteurs
    for (const p of megaPins) {
      if (p.kind !== 'female') continue;
      const xc = p.pos[0] + MEGA.w / 2;
      const yc = p.pos[2] + MEGA.d / 2;
      if (p.group === 'DIGITAL 22-53') {
        const odd = Math.abs(p.pos[0] - mx(96.52)) < 0.1;
        text(ctx, mm, p.label, odd ? xc + 2.75 : xc - 2.75, yc, 1.05, { color: W });
      } else if (yc < 10) {
        text(ctx, mm, p.label, xc, yc + 2.5 + p.label.length * 0.33, 0.95, { rot: 90, color: W });
      } else {
        text(ctx, mm, p.label, xc, yc - 2.5 - p.label.length * 0.33, 0.95, { rot: 90, color: W });
      }
      rect(ctx, mm, xc - PITCH / 2, yc - PITCH / 2, PITCH, PITCH, 'rgba(255,255,255,0.55)', 0.12);
    }
    text(ctx, mm, 'DIGITAL', mx(32) + MEGA.w / 2, 9.8, 1.5, { color: W, weight: 700 });
    text(ctx, mm, 'PWM ~', mx(55) + MEGA.w / 2, 9.8, 1.4, { color: W, weight: 700 });
    text(ctx, mm, 'COMMUNICATION', mx(76.4) + MEGA.w / 2, 9.8, 1.4, { color: W, weight: 700 });
    text(ctx, mm, 'POWER', mx(37) + MEGA.w / 2, 43.4, 1.5, { color: W, weight: 700 });
    text(ctx, mm, 'ANALOG IN', mx(71) + MEGA.w / 2, 43.4, 1.5, { color: W, weight: 700 });
    // Logo et nom de la carte
    ctx.save();
    ctx.strokeStyle = W;
    ctx.lineWidth = mm(0.7);
    ctx.beginPath();
    ctx.ellipse(mm(26.5), mm(25), mm(2.4), mm(1.7), 0, 0, Math.PI * 2);
    ctx.ellipse(mm(31.3), mm(25), mm(2.4), mm(1.7), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    text(ctx, mm, '−  +', 28.9, 25, 1.4, { color: W, weight: 800 });
    text(ctx, mm, 'ARDUINO', 29, 30, 3, { color: W, weight: 800 });
    text(ctx, mm, 'MEGA', 79, 22.5, 5, { color: W, weight: 800, font: FONT });
    text(ctx, mm, '2560', 79, 28.8, 4.2, { color: W, weight: 700 });
    text(ctx, mm, 'MADE IN ITALY · REV3', 79, 33.4, 1.1, { color: 'rgba(255,255,255,0.7)' });
    text(ctx, mm, 'RESET', 6, 9, 1.2, { color: W });
    text(ctx, mm, 'ON', 83, 38, 1, { color: W });
    text(ctx, mm, 'L', 23, 9.5, 1, { color: W });
    text(ctx, mm, 'TX', 23, 12.3, 1, { color: W });
    text(ctx, mm, 'RX', 23, 15, 1, { color: W });
    text(ctx, mm, 'ICSP', 88.5, 21.5, 1.1, { color: W });
    text(ctx, mm, 'ICSP', 18.4, 4.5, 1.1, { color: W });
    rect(ctx, mm, 84.5, 23.5, 7.8, 5.6);
  });
}

export function ArduinoMega() {
  const tex = useMemo(() => megaSilk(), []);
  const headerPos = useMemo(() => megaPins.filter((p) => p.kind === 'female').map((p) => [p.pos[0], 0, p.pos[2]] as [number, number, number]), []);
  const icsp = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) out.push([mx(87.2 + c * PITCH), 0, mz(29.4 - r * PITCH)]);
    return out;
  }, []);
  const icsp2 = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) out.push([mx(15.9 + r * PITCH), 0, mz(47.5 - c * PITCH)]);
    return out;
  }, []);
  return (
    <group>
      <SoftShadow w={MEGA.w} d={MEGA.d} />
      <Pcb w={MEGA.w} d={MEGA.d} color="#0b7f88" texture={tex} holes={HOLES} radius={1.5} />
      <FemaleHeaders positions={headerPos} />
      <MalePins positions={icsp} length={6} />
      <MalePins positions={icsp2} length={6} />
      <group position={[0, 1.6, 0]}>
        <QFP size={14} pins={100} position={[mx(56), 0, mz(26)]} rot={45} label="ATMEGA2560" sub="16AU · 1652" />
        <Chip w={5} d={5} t={0.9} position={[mx(26), 0, mz(36.5)]} label="16U2" sub="MU" />
        <Crystal position={[mx(40.5), 0, mz(33)]} rot={90} len={9} />
        <Crystal position={[mx(18.5), 0, mz(29)]} len={9} />
        <Button position={[mx(6), 0, mz(48.2)]} w={6} d={3.6} />
        <SmdLed position={[mx(26.3), 0.3, mz(43.8)]} color="#ffb020" on />
        <SmdLed position={[mx(26.3), 0.3, mz(41)]} color="#ffb020" />
        <SmdLed position={[mx(26.3), 0.3, mz(38.3)]} color="#ffb020" />
        <SmdLed position={[mx(86.4), 0.3, mz(15.5)]} color="#34e06a" on />
        <Chip w={6.5} d={7} t={1.6} position={[mx(13.5), 0, mz(4)]} label="1117" sub="5.0" legs={3} />
        <Chip w={3} d={1.6} t={1} position={[mx(30), 0, mz(4.5)]} legs={3} />
        <Chip w={4.9} d={3.9} t={1.4} position={[mx(32), 0, mz(13)]} label="LM358" legs={4} />
        <ElCap position={[mx(9), 0, mz(16)]} r={2.9} h={5} />
        <ElCap position={[mx(16), 0, mz(16)]} r={2.9} h={5} />
        <Smd
          items={[
            [mx(36), mz(40), 0, 'r'],
            [mx(36), mz(37.5), 0, 'r'],
            [mx(31), mz(36), 90, 'c'],
            [mx(47), mz(37), 45, 'c'],
            [mx(64), mz(16), 45, 'c'],
            [mx(66), mz(30), 45, 'c'],
            [mx(48), mz(16), 135, 'c'],
            [mx(71), mz(14), 0, 'r'],
            [mx(71), mz(11.5), 0, 'r'],
            [mx(29.4), mz(43.8), 0, 'r'],
            [mx(29.4), mz(41), 0, 'r'],
            [mx(29.4), mz(38.3), 0, 'r'],
            [mx(83.5), mz(15.5), 0, 'r'],
            [mx(24), mz(23), 90, 'l'],
            [mx(20.5), mz(10.5), 0, 'c'],
            [mx(23), mz(10.5), 0, 'c'],
            [mx(40), mz(24), 90, 'c'],
            [mx(42), mz(20), 0, 'r'],
          ]}
          y={0}
        />
      </group>
      <UsbB position={[mx(1.8), 1.6, mz(38.1)]} />
      <BarrelJack position={[mx(5), 1.6, mz(7.6)]} />
    </group>
  );
}
