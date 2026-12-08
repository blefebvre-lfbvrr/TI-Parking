// Correspondance composant → modèle 3D.
import { ArduinoMega } from './ArduinoMega';
import { ShieldModel } from './GroveShield';
import { NodeMcuModel, BreadboardModel, ResistorModel, Rc522Model } from './Boards';
import {
  KeypadModel,
  LcdModel,
  GroveLedModel,
  GroveBuzzerModel,
  LdrModel,
  UltrasonicModel,
  ServoModel,
  LaserModel,
  ChargerModel,
  UsbSourceModel,
} from './Modules';
import { R1_SPAN, R2_SPAN } from '../data/components';

export function ComponentModel({ id }: { id: string }) {
  switch (id) {
    case 'mega':
      return <ArduinoMega />;
    case 'shield':
      return <ShieldModel />;
    case 'nodemcu':
      return <NodeMcuModel />;
    case 'breadboard':
      return <BreadboardModel />;
    case 'r1':
      return <ResistorModel span={R1_SPAN} bands={['marron', 'noir', 'rouge', 'or']} />;
    case 'r2':
      return <ResistorModel span={R2_SPAN} bands={['rouge', 'noir', 'rouge', 'or']} />;
    case 'rc522':
      return <Rc522Model />;
    case 'keypad':
      return <KeypadModel />;
    case 'lcd':
      return <LcdModel />;
    case 'led_v':
      return <GroveLedModel id="led_v" color="#22e05a" />;
    case 'led_r':
      return <GroveLedModel id="led_r" color="#ff2d2d" />;
    case 'buzzer':
      return <GroveBuzzerModel />;
    case 'ldr_in':
    case 'ldr_out':
      return <LdrModel id={id} />;
    case 'ultrason':
      return <UltrasonicModel />;
    case 'servo_in':
    case 'servo_out':
      return <ServoModel id={id} />;
    case 'laser_in':
    case 'laser_out':
      return <LaserModel />;
    case 'charger':
      return <ChargerModel />;
    case 'usb_node':
      return <UsbSourceModel />;
    default:
      return null;
  }
}
