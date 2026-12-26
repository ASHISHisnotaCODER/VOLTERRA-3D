import { create } from 'zustand';
import {
  grid,
  advance,
  initial,
  Params,
  Reading,
  faults,
  motor,
} from './physics';
export const scenarios: Record<string, Partial<Params>> = {
  'Normal operation': {},
  'Peak demand': { industry: 89, housing: 65 },
  'Generator failure': { thermal: 0 },
  'Transmission outage': { outage: true },
  'Grid overload': { loading: 155 },
  'Cloud cover': { irr: 180, wind: 5 },
  'Load shedding': { industry: 38, housing: 39 },
  'Islanded microgrid': { island: true, auto: true },
  'Solar surplus': { area: 300000, auto: true, thermal: 52 },
};
export const stamp = (t: number) =>
  new Date(12 * 3600000 + t * 1000).toISOString().slice(11, 19);
export type EventRow = {
  name: string;
  id: string;
  time: number;
  severity: string;
  ack: boolean;
  closed: boolean;
};
export const rules = (p: Params) => {
  const g = grid(p);
  return [
    [p.fault, 'CB-01', 'Critical'],
    [p.outage ? 'Line outage' : '', 'TL-01', 'Critical'],
    [g.load > 100 ? 'Transformer overload limit' : '', 'TR-01', 'Warning'],
    [g.heat > 95 ? 'Overtemperature' : '', 'TR-01', 'Critical'],
    [
      g.volts && Math.abs(g.volts - 33) > 3.3 ? 'Abnormal voltage' : '',
      'PT-01',
      'Warning',
    ],
    [g.line > 100 ? 'Line overload' : '', 'TL-01', 'Warning'],
    [
      g.freq && Math.abs(g.freq - 50) > 0.5 ? 'Frequency deviation' : '',
      'GEN-01',
      'Warning',
    ],
    [g.exchange > 25 ? 'High grid import' : '', 'BUS-01', 'Warning'],
  ].filter((a) => a[0]);
};
function events(p: Params, old: EventRow[], note = '') {
  const active = rules(p);
  const fresh = active
    .filter(([name]) => !old.some((e) => e.name === name && !e.closed))
    .map(([name, id, severity]) => ({
      name,
      id,
      severity,
      ack: false,
      time: p.t,
      closed: false,
    }));
  const log = note
    ? [
        {
          name: note,
          id: 'SYS',
          severity: 'Info',
          ack: true,
          time: p.t,
          closed: true,
        },
      ]
    : [];
  return [
    ...fresh,
    ...log,
    ...old.map((e) =>
      e.closed || active.some(([name]) => name === e.name)
        ? e
        : { ...e, closed: true },
    ),
  ].slice(0, 300);
}
const sample = (p: Params) => ({ ...grid(p), rpm: motor(p).rpm });
const seed = (p: Params) =>
  Array.from({ length: 901 }, (_, i) =>
    sample({
      ...p,
      t: p.t + i - 900,
      energy: p.energy + ((i - 900) * grid(p).demand) / 3600,
    }),
  );
export type Sample = Reading & { rpm: number };
interface Engine {
  p: Params;
  history: Sample[];
  log: EventRow[];
  running: boolean;
  rate: number;
  notice: string;
  set: (patch: Partial<Params>, note?: string) => void;
  tick: (dt: number) => void;
  reset: (p?: Partial<Params>, note?: string) => void;
  operate: (key: 'breaker' | 'isolator') => void;
  trip: (fault: string) => void;
}
export const useSim = create<Engine>((set, get) => ({
  p: initial,
  history: seed(initial),
  log: events(initial, [], 'Simulation online'),
  running: true,
  rate: 1,
  notice: '',
  set: (patch, note) =>
    set((s) => {
      const p = { ...s.p, ...patch };
      return {
        p,
        history: [...s.history.slice(0, -1), sample(p)],
        log: events(p, s.log, note),
        notice: '',
      };
    }),
  tick: (dt) =>
    set((s) => {
      if (!s.running) return s;
      let p = s.p,
        left = dt * s.rate;
      const h: Sample[] = [];
      while (left > 1e-6) {
        const step = Math.min(left, 0.25);
        const next = advance(p, step);
        if (Math.floor(p.t) !== Math.floor(next.t)) h.push(sample(next));
        p = next;
        left -= step;
      }
      return {
        p,
        history: h.length ? [...s.history, ...h].slice(-901) : s.history,
        log: events(p, s.log),
      };
    }),
  reset: (patch = {}, note = 'Simulation reset') => {
    const p = { ...initial, ...patch };
    set({
      p,
      history: seed(p),
      log: events(p, [], note),
      notice: '',
      running: true,
      rate: 1,
    });
  },
  operate: (key) => {
    const { p } = get();
    if (key === 'isolator' && p.breaker)
      return set({
        notice:
          'Interlocked • The virtual isolator cannot switch under load. Open the simulated breaker first.',
      });
    if (key === 'breaker' && !p.breaker && (p.fault || !p.isolator || p.outage))
      return set({
        notice:
          'Interlocked • Clear the simulated fault or outage and close the isolator before reclosing.',
      });
    get().set({ [key]: !p[key] }, key + ' ' + (p[key] ? 'opened' : 'closed'));
  },
  trip: (fault) => {
    if (!get().p.breaker || get().p.outage)
      return set({
        notice:
          'Feeder offline • Restore the virtual circuit to inject another fault.',
      });
    if (faults[fault])
      get().set(
        { fault, breaker: false },
        faults[fault][0] + ' relay operated • breaker tripped',
      );
  },
}));
export const sim = useSim.getState;
export const control = useSim.setState;
export const fmt = (v: number, n = 1) =>
  Number.isFinite(v) ? v.toFixed(n) : '—';
