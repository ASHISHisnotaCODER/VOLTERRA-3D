import { experiment, Part, Wire, Kind } from './circuit';
export const names = [
  'Ohm’s law',
  'Kirchhoff’s laws',
  'Series resistors',
  'Parallel resistors',
  'RC charging',
  'RL response',
];
export const letters: Record<Kind, string> = {
  Source: 'V',
  Resistor: 'R',
  Capacitor: 'C',
  Inductor: 'L',
  Diode: 'D',
  Switch: 'SW',
  Ground: 'GND',
  Ammeter: 'AM',
  Voltmeter: 'VM',
};
export const units: Record<Kind, string> = {
  Source: 'V',
  Resistor: 'Ω',
  Capacitor: 'µF',
  Inductor: 'mH',
  Diode: '',
  Switch: '',
  Ground: '',
  Ammeter: '',
  Voltmeter: '',
};
export const descriptions: Record<Kind, string> = {
  Source: 'Regulated DC source',
  Resistor: 'Axial · DIN 0207',
  Capacitor: 'Radial · Ø8 mm',
  Inductor: 'Toroidal choke',
  Diode: 'Rectifier · DO-41',
  Switch: 'Tactile · 6 mm',
  Ground: 'Reference terminal',
  Ammeter: 'DC current meter',
  Voltmeter: 'DC voltage meter',
};
export const displayName = (kind: Kind) =>
  kind === 'Source' ? 'DC Source' : kind;
export type Placed = Part & { turn: number };
export type Board = { exp: number; parts: Placed[]; wires: Wire[] };
export type Point = [number, number];
export const reference = (p: Part, parts: Part[]) =>
  letters[p.type] +
  (p.type === 'Ground'
    ? ''
    : parts.filter((a) => a.type === p.type && a.key <= p.key).length);
export const sig = (n: number) => Number(n.toPrecision(5));
export function value(n: number, unit: string) {
  const a = Math.abs(n);
  if (a >= 1000000) return sig(n / 1000000) + ' M' + unit;
  if (a >= 1000) return sig(n / 1000) + ' k' + unit;
  if (a && a < 0.000001) return sig(n * 1e9) + ' n' + unit;
  if (a && a < 0.001) return sig(n * 1e6) + ' µ' + unit;
  if (a && a < 1) return sig(n * 1000) + ' m' + unit;
  return sig(n) + ' ' + unit;
}
export function reading(part: Part) {
  return part.type === 'Ground'
    ? ''
    : part.type === 'Switch'
      ? part.value
        ? 'Closed'
        : 'Open'
      : part.type === 'Diode'
        ? '0.7 V'
        : units[part.type]
          ? value(part.value, units[part.type])
          : part.type === 'Ammeter'
            ? 'A'
            : 'V';
}
export const W = 800,
  H = 560;
export function preset(id: number): Board {
  const { parts, wires } = experiment(id);
  const places =
    id === 0
      ? [
          [160, 270, 1],
          [400, 120, 0],
          [400, 430, 1],
        ]
      : id === 1
        ? [
            [140, 270, 1],
            [300, 120, 0],
            [460, 270, 1],
            [400, 420, 1],
            [660, 270, 1],
          ]
        : id === 3
          ? [
              [160, 270, 1],
              [400, 270, 1],
              [640, 270, 1],
              [400, 420, 1],
            ]
          : [
              [160, 270, 1],
              [400, 120, 0],
              [640, 270, 1],
              [400, 420, 1],
            ];
  if (id === 0) {
    // An ideal series meter measures the current without altering the resistance.
    parts.push({ key: 3, type: 'Ammeter', value: 0, x: 0, y: 0 });
    places.push([640, 270, 1]);
    wires.splice(1, 1, [3, 6], [7, 4]);
  }
  if (id === 3) wires.splice(1, 1, [2, 4]);
  return {
    exp: id,
    parts: parts.map((p, i) => ({
      ...p,
      x: places[i][0],
      y: places[i][1],
      turn: places[i][2],
    })),
    wires,
  };
}
export function pin(p: Placed, b: number): Point {
  const s = b ? 60 : -60;
  if (p.type === 'Ground') return [p.x, p.y];
  return [p.x + [s, 0, -s, 0][p.turn], p.y + [0, s, 0, -s][p.turn]];
}
export function route([a, b]: Wire, parts: Placed[]): Point[] {
  const p = parts.find((v) => v.key === Math.floor(a / 2))!,
    q = parts.find((v) => v.key === Math.floor(b / 2))!;
  const A = pin(p, a % 2),
    B = pin(q, b % 2);
  const [x, y] = A,
    [u, v] = B;
  if (
    y === v &&
    x !== u &&
    p.turn % 2 &&
    q.turn % 2 &&
    p.type !== 'Ground' &&
    q.type !== 'Ground'
  ) {
    const bridge = y + (a % 2 ? 90 : -90);
    return [A, [x, bridge], [u, bridge], B];
  }
  if (x === u || y === v) return [A, B];
  const horizontal = p.type === 'Ground' || p.turn % 2 === 0,
    other = q.type === 'Ground' || q.turn % 2 === 0;
  if (horizontal !== other) return [A, horizontal ? [u, y] : [x, v], B];
  if (horizontal) return [A, [(x + u) / 2, y], [(x + u) / 2, v], B];
  const mid =
    Math.abs(x - u) > 100 && Math.abs(y - v) < 100
      ? a % 2
        ? Math.max(v, y) + 80
        : Math.min(v, y) - 80
      : (v + y) / 2;
  return [A, [x, mid], [u, mid], B];
}
