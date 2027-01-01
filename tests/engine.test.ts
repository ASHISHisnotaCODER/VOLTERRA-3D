import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  initial,
  grid,
  advance,
  motor,
  vehicle,
  faults,
} from '../models/physics';
import { sim, control, scenarios } from '../models/store';
import { calculate, formulas, relayTime, converter } from '../models/equations';
import { experiment, solve } from '../models/circuit';
function near(a: number, b: number, tol = 1e-7) {
  assert.ok(Math.abs(a - b) < tol, a + ' differs from ' + b);
}
test('AC source and receiving power balance in grid-connected presets', () => {
  for (const patch of Object.values(scenarios)) {
    const p = { ...initial, ...patch },
      g = grid(p);
    if (p.island) continue;
    near(g.thermal + g.ren + g.batt + g.exchange, g.demand + g.loss);
    near(g.loss, 3 * (g.amps / 1000) ** 2 * 3.2 * p.impedance);
    if (g.volts) {
      const v = g.volts * 4,
        z = p.impedance;
      near(
        p.voltage ** 2,
        (v + (z * (3.2 * g.demand + 6.8 * g.q)) / v) ** 2 +
          ((z * (6.8 * g.demand - 3.2 * g.q)) / v) ** 2,
      );
    }
  }
});
test('energy integral, discharge efficiency and bounds', () => {
  const g = grid(initial),
    p = advance(initial, 1);
  near(p.energy, g.demand / 3600);
  near((((initial.soc - p.soc) * initial.size) / 100) * 3600 * 0.94, g.batt);
  assert.equal(advance({ ...initial, soc: 0.002, storage: 20 }, 3600).soc, 0);
  assert.equal(advance({ ...initial, soc: 99, storage: -20 }, 3600).soc, 100);
  assert.equal(grid({ ...initial, soc: 0 }).batt, 0);
  assert.equal(grid({ ...initial, soc: 100, storage: -2 }).batt, 0);
});
test('regeneration, charger taper and upper bound', () => {
  const p = { ...initial, brake: 40 };
  assert.ok(vehicle(p).kw < 0);
  assert.ok(advance(p, 0.5).carSoc > p.carSoc);
  assert.ok(
    vehicle({ ...p, charge: 120, carSoc: 90 }).kw >
      vehicle({ ...p, charge: 120 }).kw,
  );
  assert.equal(advance({ ...p, charge: 200 }, 3600).carSoc, 100);
});
test('machine speeds and increased induction slip', () => {
  near(motor(initial).ns, 1500);
  near(motor({ ...initial, hz: 60, poles: 6 }).ns, 1200);
  assert.ok(motor({ ...initial, load: 80 }).rpm < motor(initial).rpm);
  near(motor({ ...initial, machine: 'Synchronous motor' }).rpm, 1500);
});
test('wind operating limits and PV darkness', () => {
  for (const wind of [0, 2, 25, 28]) near(grid({ ...initial, wind }).wind, 0);
  near(grid({ ...initial, day: true, t: 300 }).solar, 0);
});
test('breaker trips are latched and logged for every fault', () => {
  for (const f of Object.keys(faults)) {
    sim().reset();
    sim().trip(f);
    assert.equal(grid(sim().p).volts, 0);
    assert.ok(sim().log.some((e) => !e.closed && e.name === f));
    sim().operate('breaker');
    assert.equal(sim().p.breaker, false);
    sim().set({ fault: '' });
    sim().operate('breaker');
    assert.equal(sim().p.breaker, true);
    assert.ok(sim().log.some((e) => e.name === f && e.closed));
  }
});
test('switch interlocks, clock, pause and reset', () => {
  sim().reset();
  sim().operate('isolator');
  assert.ok(sim().notice);
  assert.equal(sim().p.isolator, true);
  sim().operate('breaker');
  sim().operate('isolator');
  sim().operate('breaker');
  assert.equal(sim().p.breaker, false);
  control({ rate: 5 });
  sim().tick(1);
  near(sim().p.t, 5);
  control({ running: false });
  sim().tick(10);
  near(sim().p.t, 5);
  sim().reset();
  assert.deepEqual(sim().p, initial);
  assert.equal(sim().rate, 1);
});
test('calculator input validation', () => {
  for (const [i, f] of formulas.entries())
    assert.ok(Number.isFinite(calculate(i, f[2].map(String))));
  assert.ok(isNaN(calculate(0, ['12', '0'])));
  assert.ok(isNaN(calculate(4, ['50', '3'])));
  assert.ok(isNaN(calculate(2, ['10', '5'])));
});
test('inverse-time protection and converter gains', () => {
  for (const el of [0, 1]) {
    const tms = 0.2;
    const expectedAt2x = (0.14 * tms) / (2 ** 0.02 - 1);
    near(relayTime(el, 500, 1000, tms), expectedAt2x);
    assert.ok(relayTime(el, 500, 1500, 0.1) < relayTime(el, 500, 600, 0.1));
    assert.equal(relayTime(el, 500, 500, 0.1), Infinity);
    assert.equal(relayTime(el, 500, 300, 0.1), Infinity);
  }

  for (const el of [2, 5]) {
    near(relayTime(el, 100, 150, 0.25), 0.25);
    assert.equal(relayTime(el, 100, 100, 0.25), Infinity);
    assert.equal(relayTime(el, 100, 80, 0.25), Infinity);
  }

  for (const el of [3, 4]) {
    near(relayTime(el, 50, 40, 0.3), 0.3);
    assert.equal(relayTime(el, 50, 50, 0.3), Infinity);
    assert.equal(relayTime(el, 50, 60, 0.3), Infinity);
  }

  const u = 100;
  const d = 0.25;
  const f = 2;
  near(converter(0, u, 10, f, d, 500, 2).dc, u / Math.PI);
  near(converter(1, u, 10, f, d, 500, 2).dc, (2 * u) / Math.PI);
  near(converter(2, u, 10, f, d, 500, 2).dc, (2 * u) / Math.PI);
  near(converter(3, u, 10, f, d, 500, 2).dc, u * d);
  near(converter(4, u, 10, f, d, 500, 2).dc, u / (1 - d));
  near(converter(5, u, 10, f, d, 500, 2).dc, (-u * d) / (1 - d));

  for (let k = 0; k <= 8; k++) {
    const res = converter(k, u, 10, f, d, 500, 2);
    assert.equal(res.samples.length, 601);
    for (const s of res.samples) {
      assert.ok(Number.isFinite(s.input));
      assert.ok(Number.isFinite(s.pulse));
      assert.ok(Number.isFinite(s.out));
    }
    assert.ok(res.ripple >= 0);
    const expectedMs = k < 3 || k === 6 || k === 7 ? 40 : 4 / f;
    near(res.ms, expectedMs);
    if (k === 6 || k === 7) {
      assert.ok(res.samples.some((s) => s.out < 0));
      assert.ok(res.samples.some((s) => s.out > 0));
    }
  }
});
test('MNA power balance, equivalent resistance and transient time constants', () => {
  for (let i = 0; i < 6; i++) {
    const { parts, wires } = experiment(i),
      result = solve(parts, wires);
    near(
      result.rows.reduce((a, r) => a + r.power, 0),
      0,
    );
    if (i < 4) near(result.resistance!, [1000, 1500, 2000, 500][i]);
    else near(result.transient!.tau, i === 4 ? 0.1 : 0.00005);
  }
  const { parts, wires } = experiment(0);
  assert.throws(() => solve(parts, []));
  assert.throws(() => solve(parts, [...wires, [0, 1]]));
});
test('12 V with two 1 kΩ resistors draws 6 mA in series and 24 mA in parallel', () => {
  // The solver returns amperes; a 1 nA absolute tolerance allows
  // floating-point roundoff without hiding milliamp-scale errors.
  const tolerance = 1e-9;
  for (const [id, total, branch] of [
    [2, 0.006, 0.006],
    [3, 0.024, 0.012],
  ]) {
    const { parts, wires } = experiment(id);
    const result = solve(parts, wires);
    const source = result.rows.filter((row) => row.type === 'Source');
    const resistors = result.rows.filter((row) => row.type === 'Resistor');

    assert.equal(source.length, 1);
    assert.equal(source[0].value, 12);
    assert.deepEqual(resistors.map((row) => row.value), [1000, 1000]);
    // Source current is negative because the source supplies the load.
    near(source[0].i, -total, tolerance);
    for (const resistor of resistors) near(resistor.i, branch, tolerance);
  }
});
test('SCADA overload rule asserts and clears automatically', () => {
  sim().reset({ loading: 155 });
  assert.ok(
    sim().log.some((e) => e.name === 'Transformer overload limit' && !e.closed),
  );
  sim().set({ loading: 70 });
  assert.ok(
    sim().log.some((e) => e.name === 'Transformer overload limit' && e.closed),
  );
});
