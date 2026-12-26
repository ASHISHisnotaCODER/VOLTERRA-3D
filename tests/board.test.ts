import { test } from 'node:test';
import assert from 'node:assert/strict';
import { names, pin, preset, route } from '../models/board';
import { solve } from '../models/circuit';
import shapes from '../scene/packages/meshes.json';

test('All six experiments solve and keep orthogonal wires attached after rotation', () => {
  for (let i = 0; i < names.length; i++) {
    const { parts, wires } = preset(i);
    const result = solve(parts, wires);
    assert.equal(!!result.transient, i >= 4);
    for (let n = 0; n < 4; n++) {
      for (const w of wires) {
        const path = route(w, parts);
        const [a, b] = w.map((id) =>
          pin(
            parts.find((p) => p.key === id >> 1)!,
            id % 2,
          ),
        );
        assert.deepEqual(path[0], a);
        assert.deepEqual(path.at(-1), b);
        for (let j = 1; j < path.length; j++)
          assert.ok(
            path[j][0] === path[j - 1][0] || path[j][1] === path[j - 1][1],
          );
      }
      for (const p of parts) p.turn = (p.turn + 1) % 4;
    }
  }
});
test('The inline ammeter reads 12 mA and responds to component edits', () => {
  const { parts, wires } = preset(0);
  for (const resistance of [1000, 2000, 4700]) {
    parts[1].value = resistance;
    const m = solve(parts, wires).rows.find((row) => row.type === 'Ammeter')!;
    assert.ok(Math.abs(m.i - 12 / resistance) < 1e-10);
  }
});
test('KiCad package geometry has valid indexed triangles', () => {
  assert.deepEqual(Object.keys(shapes).sort(), [
    'Capacitor',
    'Diode',
    'Resistor',
    'Switch',
  ]);
  for (const groups of Object.values(shapes)) {
    for (const [xyz, indices] of Object.values(groups)) {
      assert.ok(
        xyz.length >= 9 && xyz.length % 3 === 0 && xyz.every(Number.isFinite),
      );
      assert.ok(
        indices.length > 0 &&
          indices.length % 3 === 0 &&
          indices.every(
            (i) => Number.isInteger(i) && i >= 0 && i < xyz.length / 3,
          ),
      );
    }
  }
});
