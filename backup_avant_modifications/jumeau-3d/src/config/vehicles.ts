// Gabarits des véhicules légers (m). L'avant est orienté vers +z dans le repère du véhicule.

export type CarKind = 'citadine' | 'berline' | 'break' | 'suv';

export interface CarDims {
  len: number;
  wid: number;
  bodyH: number;
  bodyY: number;
  cabW: number;
  cabH: number;
  cabL: number;
  cabZ: number;
}

export const CAR_DIMS: Record<CarKind, CarDims> = {
  citadine: { len: 3.9, wid: 1.74, bodyH: 0.66, bodyY: 0.62, cabW: 1.56, cabH: 0.62, cabL: 2.2, cabZ: -0.1 },
  berline: { len: 4.4, wid: 1.8, bodyH: 0.62, bodyY: 0.6, cabW: 1.6, cabH: 0.56, cabL: 2.3, cabZ: -0.18 },
  break: { len: 4.6, wid: 1.82, bodyH: 0.62, bodyY: 0.6, cabW: 1.6, cabH: 0.58, cabL: 2.9, cabZ: -0.45 },
  suv: { len: 4.5, wid: 1.88, bodyH: 0.78, bodyY: 0.72, cabW: 1.7, cabH: 0.62, cabL: 2.5, cabZ: -0.2 },
};

export const CAR_KINDS: CarKind[] = ['citadine', 'berline', 'break', 'suv'];

export const CAR_COLORS = ['#d6d8d9', '#2a2d31', '#878e94', '#36465a', '#6a2f2e', '#b9bdc0', '#4b5748', '#e4e2dc', '#5a5f66', '#7b6a55'];
