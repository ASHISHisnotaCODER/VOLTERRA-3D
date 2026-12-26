export type Calculation = [
  string,
  string[],
  number[],
  string,
  string,
  (...args: number[]) => number,
  string,
];
export const formulas: Calculation[] = [
  [
    'Ohm’s law',
    ['Voltage (V)', 'Resistance (Ω)'],
    [24, 8],
    'V / R',
    'A',
    (v, r) => v / r,
    'Current increases proportionally with voltage at constant resistance.',
  ],
  [
    'Three-phase power',
    ['Line voltage (V)', 'Line current (A)', 'Power factor (pu)'],
    [400, 32, 0.88],
    '√3 × V × I × pf',
    'W',
    (v, i, p) => Math.sqrt(3) * v * i * p,
    'Active power delivered by a balanced sinusoidal supply.',
  ],
  [
    'Power factor',
    ['Active power (W)', 'Apparent power (VA)'],
    [800, 1000],
    'P / S',
    'pu',
    (p, s) => p / s,
    'A lower ratio means more current for the same useful power.',
  ],
  [
    'Transformer turns ratio',
    ['Primary voltage (V)', 'Secondary voltage (V)'],
    [132000, 33000],
    'V₁ / V₂',
    ': 1',
    (v, u) => v / u,
    'A ratio above one indicates a step-down transformer.',
  ],
  [
    'Synchronous speed',
    ['Frequency (Hz)', 'Poles'],
    [50, 4],
    '120 × f / P',
    'rpm',
    (f, p) => (120 * f) / p,
    'This is the rotating magnetic field speed.',
  ],
  [
    'Motor slip',
    ['Synchronous speed (rpm)', 'Rotor speed (rpm)'],
    [1500, 1440],
    '100 × (Ns − Nr) / Ns',
    '%',
    (s, r) => (100 * (s - r)) / s,
    'Negative slip indicates super-synchronous rotation.',
  ],
  [
    'Voltage drop',
    ['Current (A)', 'Loop resistance (Ω)'],
    [20, 0.22],
    'I × R',
    'V',
    (i, r) => i * r,
    'Resistive drop over the complete supply and return path.',
  ],
  [
    'Energy consumption',
    ['Power (kW)', 'Duration (h)'],
    [4, 6],
    'P × t',
    'kWh',
    (p, t) => p * t,
    'Energy drawn at a steady power level.',
  ],
  [
    'Battery capacity',
    ['Energy (Wh)', 'Nominal voltage (V)'],
    [7200, 48],
    'E / V',
    'Ah',
    (e, v) => e / v,
    'Ideal charge storage at nominal terminal voltage.',
  ],
  [
    'EV charging time',
    ['Energy required (kWh)', 'Power (kW)', 'Efficiency (pu)'],
    [45, 11, 0.94],
    'E / (P × η)',
    'h',
    (e, p, n) => e / (p * n),
    'Constant charging power. Real charging tapers near full charge.',
  ],
  [
    'Solar generation',
    ['Irradiance (W/m²)', 'Area (m²)', 'Efficiency (pu)'],
    [900, 15, 0.21],
    'G × A × η',
    'W',
    (g, a, e) => g * a * e,
    'Estimated incident energy converted to DC power.',
  ],
  [
    'Transmission loss',
    ['Line current (A)', 'Phase resistance (Ω)'],
    [100, 0.12],
    '3 × I² × R',
    'W',
    (i, r) => 3 * i * i * r,
    'Combined copper loss in the three conductors.',
  ],
  [
    'Short-circuit current',
    ['Line voltage (V)', 'Thevenin impedance (Ω)'],
    [132000, 11.2],
    'V / (√3 × Z)',
    'A',
    (v, z) => v / (Math.sqrt(3) * z),
    'Symmetrical three-phase fault estimate ignoring transient DC offset.',
  ],
];
export function calculate(id: number, fields: string[]) {
  const [, labels, , , , fn] = formulas[id],
    a = fields.map(Number);
  if (
    a.length !== labels.length ||
    a.some(
      (v, i) =>
        !Number.isFinite(v) ||
        v <= 0 ||
        (labels[i].includes('(pu)') && v > 1) ||
        (labels[i] === 'Poles' && v % 2 !== 0),
    )
  )
    return NaN;
  const val = fn(...a);
  return id === 2 && val > 1 ? NaN : val;
}
export const topologies = [
  'Half-wave rectifier',
  'Full-wave rectifier',
  'Bridge rectifier',
  'Buck converter',
  'Boost converter',
  'Buck-boost converter',
  'Single-phase inverter',
  'Three-phase inverter',
  'PWM controller',
];
export function converter(
  k: number,
  u: number,
  r: number,
  f: number,
  d: number,
  c: number,
  l: number,
) {
  const rect = k < 3,
    inv = k === 6 || k === 7,
    fs = f * 1000;
  const dc = [
    u / Math.PI,
    (2 * u) / Math.PI,
    (2 * u) / Math.PI,
    u * d,
    u / (1 - d),
    (-u * d) / (1 - d),
    0,
    0,
    u * d,
  ][k];
  const ripple = rect
    ? dc / (r * 50 * (k === 0 ? 1 : 2) * c * 1e-6)
    : k === 3
      ? (u * (1 - d) * d) / (l * 0.001 * 8 * c * 1e-6 * fs ** 2)
      : k < 6
        ? (Math.abs(dc) * d) / (r * c * 1e-6 * fs)
        : 0;
  const samples = Array.from({ length: 601 }, (_, i) => {
    const t = (i / 600) * (rect || inv ? 0.04 : 4 / fs),
      angle = t * 100 * Math.PI,
      phase = (t * fs) % 1;
    const input = rect ? u * Math.sin(angle) : u;
    const gate = (a: number) =>
      Number(phase < (inv ? 0.5 + 0.5 * d * Math.sin(a) : d));
    const pulse = rect ? Number(k > 0 || input > 0) : gate(angle);
    const triangle = phase < d ? phase / d : (1 - phase) / (1 - d);
    const out = rect
      ? k === 0
        ? Math.max(0, input)
        : Math.abs(input)
      : inv
        ? k === 6
          ? u * (2 * pulse - 1)
          : u * (pulse - gate(angle - (2 * Math.PI) / 3))
        : k === 8
          ? u * pulse
          : dc + ripple * (triangle - 0.5);
    return { input, pulse, out };
  });
  return { samples, dc, ripple, ms: rect || inv ? 40 : 4 / f };
}
export const mechanisms = [
  [
    'Overcurrent',
    'Current',
    'A',
    600,
    2000,
    'Magnitude above pickup starts an inverse-time element.',
  ],
  [
    'Earth fault',
    'Residual current',
    'A',
    60,
    160,
    'The vector sum of phase currents reveals an earth return path.',
  ],
  [
    'Differential',
    'Current difference',
    'A',
    120,
    300,
    'Unmatched currents on the protected zone boundaries indicate an internal fault.',
  ],
  [
    'Distance',
    'Apparent impedance',
    'Ω',
    20,
    8,
    'A low measured V/I places the disturbance inside the simulated reach.',
  ],
  [
    'Underfrequency',
    'Frequency',
    'Hz',
    49,
    47,
    'A frequency below pickup indicates inadequate generation.',
  ],
  [
    'Overvoltage',
    'Voltage',
    'kV',
    145,
    155,
    'Bus voltage above the threshold starts the timer.',
  ],
] as const;
export function relayTime(
  i: number,
  pickup: number,
  test: number,
  tms: number,
) {
  const multiple = i === 3 || i === 4 ? pickup / test : test / pickup;
  return multiple <= 1
    ? Infinity
    : i < 2
      ? (0.14 * tms) / (multiple ** 0.02 - 1)
      : tms;
}
