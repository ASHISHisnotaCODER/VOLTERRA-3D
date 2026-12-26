export const clip = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
export const initial = {
  t: 0,
  thermal: 76,
  industry: 62,
  housing: 50,
  evLoad: 5,
  impedance: 1,
  pf: 0.94,
  cap: 8,
  voltage: 132,
  area: 128000,
  irr: 900,
  temp: 28,
  wind: 10.8,
  storage: 5,
  size: 80,
  soc: 72,
  limit: 20,
  auto: false,
  day: false,
  island: false,
  breaker: true,
  isolator: true,
  outage: false,
  fault: '',
  loading: 100,
  gas: 20,
  brake: 0,
  speed: 48,
  slope: 0,
  mode: 'Normal',
  cargo: 100,
  kwh: 75,
  ambient: 22,
  charge: 0,
  charger: 'DC',
  eff: 92,
  carSoc: 68,
  carTemp: 26,
  machine: 'Induction motor',
  supply: 400,
  hz: 50,
  poles: 4,
  load: 65,
  torque: 110,
  duty: 80,
  ratio: 8,
  reference: 1500,
  drive: false,
  relay: 'Overcurrent',
  pickup: 600,
  multiplier: 0.15,
  testI: 2000,
  energy: 0,
};
export type Params = typeof initial;
export const faults: Record<string, [string, number, string]> = {
  'Line to ground': ['51N', 3.4, 'Residual current exceeds earth pickup.'],
  'Line to line': [
    '50',
    5.9,
    'Two phase currents exceed instantaneous pickup.',
  ],
  'Double line to ground': [
    '50N',
    6.2,
    'High zero-sequence current indicates an earth return.',
  ],
  'Three phase': ['50', 6.8, 'All phases exceed high-set pickup.'],
  'Transformer overload': [
    '49',
    0.89,
    'Sustained load exceeds the thermal rating.',
  ],
  Undervoltage: ['27', 0.43, 'The monitored bus falls below 0.9 pu.'],
  Overvoltage: ['59', 0.52, 'The monitored bus exceeds 1.1 pu.'],
};
export function grid(p: Params) {
  const { t } = p;
  const cycle = (x: number) =>
    0.115 * Math.sin(x / 157) +
    0.056 * Math.cos(x / 58) +
    0.026 * Math.sin(x / 24) +
    0.021 * Math.cos(x / 11) +
    0.012 * Math.sin(x / 5);
  const day = p.day ? Math.max(0, Math.cos((t * Math.PI) / 300)) : 1;
  const solar =
    (p.irr * p.area * 0.215 * (1 - 0.004 * (p.temp - 25)) * day) / 1e6;
  const wind =
    p.wind < 3 || p.wind >= 25
      ? 0
      : 32 * Math.min(1, (p.wind ** 3 - 27) / (12 ** 3 - 27));
  const thermal = p.thermal * (1 + cycle(t - 42)),
    ren = solar + wind;
  const connected = p.breaker && p.isolator && !p.outage;
  const requested =
    (((p.industry + p.housing + p.evLoad) * p.loading) / 100) * (1 + cycle(t));
  const demand = connected ? requested : 0;
  const q = connected ? demand * Math.tan(Math.acos(p.pf)) - p.cap : 0;
  const s = Math.hypot(demand, q);
  const r = 3.2 * p.impedance,
    x = 6.8 * p.impedance;
  // Two-bus high voltage solution of the balanced series-impedance model.
  const a = p.voltage ** 2 - 2 * (r * demand + x * q),
    disc = a * a - 4 * (r * r + x * x) * s * s;
  const v = Math.sqrt(Math.max(1, (a + Math.sqrt(Math.max(0, disc))) / 2));
  const amps = (s * 1000) / (Math.sqrt(3) * v),
    loss = 3 * (amps / 1000) ** 2 * r;
  const batt = clip(
    p.auto ? demand + loss - ren - thermal : p.storage,
    p.soc >= 99.999 ? 0 : -p.limit,
    p.soc <= 0.001 ? 0 : p.limit,
  );
  const gen = thermal + ren + Math.max(0, batt),
    net = thermal + ren + batt - demand - loss;
  const balance = p.island ? net : 0;
  const freq = connected
    ? 50 +
      clip(
        balance * 0.045 +
          net * 0.0025 +
          0.016 * Math.sin(t / 43) +
          0.009 * Math.sin(t / 13),
        -4,
        4,
      )
    : 0;
  const load = (s / 150) * 100,
    line = (amps / 650) * 100,
    volts = connected ? v / 4 : 0;
  const heat = 26 + 55 * (load / 100) ** 1.7;
  const health = clip(
    100 -
      Math.max(0, load - 85) * 0.6 -
      Math.max(0, heat - 80) -
      Math.max(0, Math.abs(volts - 33) - 1) * 8 -
      (connected ? 0 : 45),
  );
  return {
    solar,
    wind,
    thermal,
    ren,
    batt,
    gen,
    demand,
    requested,
    loss,
    net,
    freq,
    q,
    s,
    powerFactor: s ? demand / s : 0,
    amps,
    line,
    volts,
    load,
    heat,
    health,
    share: gen ? (100 * ren) / gen : 0,
    exchange: p.island ? 0 : -net,
    efficiency: demand ? (100 * demand) / (demand + loss) : 0,
    co2: ren * 0.42,
    day,
    energy: p.energy,
    t,
  };
}
export type Reading = ReturnType<typeof grid>;
export function vehicle(p: Params) {
  const v = p.speed / 3.6,
    mass = 1750 + p.cargo;
  const force =
    p.charge || p.carSoc <= 0 || p.brake
      ? 0
      : Math.min(
          p.gas * ({ Eco: 29, Normal: 44, Sport: 65 }[p.mode] || 44),
          135000 / Math.max(1, v),
        );
  const drag = 0.39 * v * v + mass * 9.81 * (0.012 + p.slope / 100);
  const regen =
    p.carSoc >= 100 || p.charge
      ? 0
      : Math.min(75, (p.brake * 70 * v * 0.72) / 1000);
  const acc = (force - drag - p.brake * 70) / mass;
  const charging =
    p.carSoc >= 100
      ? 0
      : ((p.charge * p.eff) / 100) * Math.min(1, (105 - p.carSoc) / 25);
  const kw = p.charge
    ? -charging
    : (force * v) / 900 + 0.65 + Math.abs(p.ambient - 22) * 0.08 - regen;
  const volts = 330 + p.carSoc * 0.8,
    wh = Math.max(105, (kw * 1000) / Math.max(5, p.speed));
  const time = p.charge
    ? ((Math.max(0, 80 - p.carSoc) +
        25 * Math.log(Math.min(25, 105 - p.carSoc) / 5)) *
        p.kwh) /
      (p.charge * p.eff)
    : 0;
  return {
    acc,
    regen,
    kw,
    volts,
    amps: (kw * 1000) / volts,
    rpm: (((v * 9) / 0.32) * 30) / Math.PI,
    torque: ((force - p.brake * 70) * 0.32) / 9,
    wh,
    range:
      (p.carSoc * p.kwh * 10) / (p.charge || kw <= 0 || p.speed < 5 ? 180 : wh),
    time,
    cost: (p.kwh * (100 - p.carSoc) * 0.18) / p.eff,
  };
}
export const motors = [
  'Induction motor',
  'DC motor',
  'Synchronous motor',
  'Transformer',
  'Alternator',
  'PMSM',
  'Brushless DC',
];
export function motor(p: Params) {
  const type = motors.indexOf(p.machine),
    dc = type === 1 || type === 6;
  const f = p.drive ? (p.reference * p.poles) / 120 : p.hz,
    v = p.drive ? Math.min(p.supply, f * p.ratio) : p.supply;
  const ns = (120 * f) / p.poles,
    torque = (p.torque * p.load) / 100;
  const slip =
    type === 0 ? clip(((0.045 * torque) / 110) * ((8 * f) / v) ** 2, 0, 1) : 0;
  const rpm = dc
    ? Math.max(
        0,
        ((((p.supply * p.duty) / 100 - (0.12 * torque) / 0.94) / 0.94) * 30) /
          Math.PI,
      )
    : type === 3
      ? 0
      : ns * (1 - slip);
  const shaft =
    type === 3 ? (25 * p.load) / 100 : (torque * rpm * Math.PI) / 30000;
  const losses = 0.22 * (v / 400) ** 2 + 0.72 * (torque / 110) ** 2;
  const input = type === 4 ? shaft : shaft + losses,
    output = Math.max(0, input - losses);
  return {
    ns,
    rpm,
    slip: slip * 100,
    torque,
    input,
    output,
    efficiency: input ? (output / input) * 100 : 0,
    current:
      ((type === 4 ? output : input) * 1000) /
      (dc ? (p.supply * p.duty) / 100 : v * 1.732 * 0.89),
    v,
    f,
  };
}
export function advance(p: Params, dt: number) {
  const g = grid(p),
    e = vehicle(p);
  return {
    ...p,
    t: p.t + dt,
    energy: p.energy + (g.demand * dt) / 3600,
    soc: clip(
      p.soc - (g.batt * (g.batt > 0 ? 1 / 0.94 : 0.94) * dt) / (36 * p.size),
    ),
    speed: p.charge ? 0 : clip(p.speed + 3.6 * e.acc * dt, 0, 220),
    carSoc: clip(p.carSoc - (e.kw * dt) / (36 * p.kwh)),
    carTemp:
      p.carTemp +
      (dt * (e.amps ** 2 * 0.04 - 100 * (p.carTemp - p.ambient))) / 250000,
  };
}
// Equivalent source impedance inferred at nominal conditions for the four short circuits.
export function tripCurrent(p: Params) {
  const event = faults[p.fault];
  if (!event) return 0;
  const nominal = event[1];
  if (event[0] === '49' || event[0] === '27' || event[0] === '59')
    return nominal;
  const source = 132 / (Math.sqrt(3) * nominal) - Math.hypot(3.2, 6.8);
  return (
    p.voltage / (Math.sqrt(3) * (source + p.impedance * Math.hypot(3.2, 6.8)))
  );
}
