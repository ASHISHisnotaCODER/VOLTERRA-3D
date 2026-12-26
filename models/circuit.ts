export const kinds = [
  'Source',
  'Resistor',
  'Capacitor',
  'Inductor',
  'Diode',
  'Switch',
  'Ground',
  'Voltmeter',
  'Ammeter',
] as const;
export type Kind = (typeof kinds)[number];
export type Part = {
  x: number;
  y: number;
  key: number;
  type: Kind;
  value: number;
};
export type Wire = [number, number];
export const defaults = [12, 1000, 100, 50, 0, 1, 0, 0, 0];
export function experiment(id: number) {
  const types: Kind[] = [
    'Source',
    'Resistor',
    id === 4 ? 'Capacitor' : id === 5 ? 'Inductor' : 'Resistor',
    'Ground',
  ];
  if (id === 0) types.splice(2, 1);
  if (id === 1) types.push('Resistor');
  const parts = types.map((type, key) => ({
    x: [50, 276, 504, 272, 490][key],
    y: [180, 70, 180, 330, 330][key],
    key,
    type,
    value: defaults[kinds.indexOf(type)],
  }));
  const wires: Wire[] =
    id === 0
      ? [
          [0, 2],
          [3, 4],
          [1, 4],
        ]
      : id === 3
        ? [
            [0, 2],
            [0, 4],
            [3, 6],
            [5, 6],
            [1, 6],
          ]
        : [
            [0, 2],
            [3, 4],
            [5, 6],
            [6, 1],
          ];
  if (id === 1) wires.push([8, 4], [9, 6]);
  return { parts, wires };
}
function gaussian(a: number[][]) {
  const n = a.length;
  for (let i = 0; i < n; i++) {
    let k = i;
    for (let j = i + 1; j < n; j++)
      if (Math.abs(a[j][i]) > Math.abs(a[k][i])) k = j;
    if (Math.abs(a[k][i]) < 1e-13)
      throw Error(
        'Floating node or conflicting source loop. Check ground and all terminal connections.',
      );
    [a[i], a[k]] = [a[k], a[i]];
    const v = a[i][i];
    for (let j = i; j <= n; j++) a[i][j] /= v;
    for (let j = 0; j < n; j++)
      if (i !== j) {
        const b = a[j][i];
        for (let t = i; t <= n; t++) a[j][t] -= b * a[i][t];
      }
  }
  return a.map((row) => row[n]);
}
export function solve(parts: Part[], wires: Wire[]) {
  const earth = parts.find((p) => p.type === 'Ground');
  if (!earth || !parts.some((p) => p.type === 'Source'))
    throw Error('Add a source and a ground.');
  if (
    parts.some(
      (p) =>
        !Number.isFinite(p.value) ||
        (['Resistor', 'Capacitor', 'Inductor'].includes(p.type) &&
          p.value <= 0),
    )
  )
    throw Error('Use positive R, L and C values.');
  const parent = new Map<number, number>();
  function find(a: number): number {
    const p = parent.get(a);
    return p === undefined ? a : find(p);
  }
  function join(a: number, b: number) {
    if (find(a) !== find(b)) parent.set(find(a), find(b));
  }
  wires.forEach(([a, b]) => join(a, b));
  parts
    .filter((p) => p.type === 'Ground')
    .forEach((p) => join(p.key * 2, earth.key * 2));
  const ref = find(earth.key * 2),
    branches = parts.filter((p) => p.type !== 'Ground');
  const nodes = [
    ...new Set(branches.flatMap((p) => [find(p.key * 2), find(p.key * 2 + 1)])),
  ].filter((n) => n !== ref);
  const index = (p: Part) => [
    nodes.indexOf(find(2 * p.key)),
    nodes.indexOf(find(2 * p.key + 1)),
  ];
  if (branches.some((p) => p.type === 'Source' && index(p)[0] === index(p)[1]))
    throw Error('Source terminals are shorted.');
  const ideal = branches.filter((p) =>
    ['Source', 'Inductor', 'Ammeter'].includes(p.type),
  );
  const n = nodes.length + ideal.length;
  let on = new Set<Part>();
  for (let pass = 0; pass < 20; pass++) {
    const matrix = Array.from(
      { length: n },
      () => Array(n + 1).fill(0) as number[],
    );
    const add = (i: number, j: number, x: number) => {
      if (i >= 0 && j >= 0) matrix[i][j] += x;
    };
    const conduct = (p: Part) =>
      p.type === 'Resistor'
        ? 1 / p.value
        : p.type === 'Switch'
          ? p.value
            ? 1e5
            : 0
          : p.type === 'Diode'
            ? on.has(p)
              ? 100
              : 1e-10
            : 0;
    for (const p of branches) {
      const [a, b] = index(p),
        j = ideal.indexOf(p);
      if (j >= 0) {
        const col = nodes.length + j;
        add(a, col, 1);
        add(b, col, -1);
        add(col, a, 1);
        add(col, b, -1);
        add(col, n, p.value * (p.type === 'Source' ? 1 : 0));
      } else {
        const g = conduct(p);
        add(a, a, g);
        add(a, b, -g);
        add(b, a, -g);
        add(b, b, g);
        if (on.has(p)) {
          add(a, n, g * 0.7);
          add(b, n, -g * 0.7);
        }
      }
    }
    const sol = gaussian(matrix);
    let changed = false;
    const rows = branches.map((p) => {
      const [a, b] = index(p),
        v = (sol[a] ?? 0) - (sol[b] ?? 0);
      const i = ideal.includes(p)
        ? sol[nodes.length + ideal.indexOf(p)]
        : conduct(p) * (v - (on.has(p) ? 0.7 : 0));
      if (p.type === 'Diode' && v > 0.7 !== on.has(p)) {
        changed = true;
        if (v > 0.7) on.add(p);
        else on.delete(p);
      }
      return { ...p, v, i, power: v * i, a, b };
    });
    if (!changed) {
      const src = rows.filter((p) => p.type === 'Source'),
        res = rows.find((p) => p.type === 'Resistor'),
        el = rows.find((p) => ['Inductor', 'Capacitor'].includes(p.type));
      let transient = null;
      if (
        rows.length === 3 &&
        res &&
        el &&
        new Set([res.a, res.b, el.a, el.b, src[0].a, src[0].b]).size === 3 &&
        [...nodes.keys(), -1].every(
          (i) => rows.filter((p) => p.a === i || p.b === i).length === 2,
        )
      ) {
        const cap = el.type === 'Capacitor',
          tau = cap
            ? res.value * el.value * 1e-6
            : (el.value * 0.001) / res.value;
        transient = {
          tau,
          unit: cap ? 'V' : 'A',
          series: Array.from(
            { length: 101 },
            (_, k) =>
              src[0].value *
              (cap ? 1 : 1 / res.value) *
              (1 - Math.exp(-k / 20)),
          ),
        };
      }
      return {
        rows,
        transient,
        voltages: sol.slice(0, nodes.length),
        resistance:
          src.length === 1 && src[0].i ? Math.abs(src[0].v / src[0].i) : null,
      };
    }
  }
  throw Error('Diode iteration did not converge.');
}
