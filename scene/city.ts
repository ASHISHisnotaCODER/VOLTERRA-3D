import * as T from 'three';
import {
  Kit,
  steel,
  silver,
  white,
  slate,
  dark,
  black,
  lime,
  red,
  amber,
  copper,
  Pos,
} from './kit';
export class City extends Kit {
  building(
    g: T.Group,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    c = white,
  ) {
    this.box(g, x, h / 2, z, w, h, d, c, 0.028);
    for (let i = 0.28; i < h - 0.1; i += 0.33) {
      this.box(g, x, i, z, w + 0.02, 0.19, d + 0.02, dark);
      for (let j = -w / 2 + 0.09; j < w / 2 - 0.06; j += 0.17)
        this.box(
          g,
          x + j,
          i,
          z + d / 2 + 0.012,
          0.103,
          0.127,
          0.014,
          Math.sin(i * 19 + j * 31) > 0.6 ? 0xffde97 : steel,
        );
      for (let j = -d / 2 + 0.09; j < d / 2 - 0.06; j += 0.18)
        this.box(
          g,
          x + w / 2 + 0.014,
          i,
          z + j,
          0.014,
          0.13,
          0.11,
          Math.sin(j * 15 + i * 23) > 0.53 ? 0xf2ffd2 : slate,
        );
    }
    this.box(g, x, h + 0.025, z, w + 0.06, 0.06, d + 0.06, silver);
    this.box(g, x, h + 0.07, z, w - 0.14, 0.04, d - 0.14, steel);
    this.box(g, x - 0.12, h + 0.16, z, w * 0.43, 0.17, d * 0.42, silver);
    this.cyl(g, x - 0.12, h + 0.26, z, 0.115, 0.034, slate);
    for (const sign of [-1, 1]) {
      this.box(
        g,
        x + sign * (w / 2 - 0.032),
        h + 0.105,
        z,
        0.056,
        0.17,
        d,
        steel,
      );
      this.box(
        g,
        x,
        h + 0.105,
        z + sign * (d / 2 - 0.032),
        w,
        0.17,
        0.049,
        steel,
      );
    }
    this.box(g, x + w * 0.29, h + 0.12, z, 0.09, 0.07, d * 0.71, dark);
    for (let i = 0; i < 4; i++)
      this.box(
        g,
        x + w * 0.29,
        h + 0.17,
        z + (i - 1.5) * 0.1,
        0.125,
        0.045,
        0.03,
        silver,
      );
    if (h > 2.41) {
      this.cyl(g, x + 0.28, h + 0.55, z + 0.28, 0.015, 1, silver);
      this.cyl(g, x + 0.28, h + 1.03, z + 0.28, 0.031, 0.063, red);
    }
  }
  tower(g: T.Group, x: number, z: number, h = 3.6) {
    const p = this.group(g, x, 0, z);
    p.scale.setScalar(h / 4);
    for (let i = 0; i < 6; i++) {
      const w = 0.51 - i * 0.065,
        k = w - 0.065,
        y = i * 0.6;
      for (let side = 0; side < 4; side++) {
        const face = this.group(p, 0, 0, 0, (side * Math.PI) / 2);
        this.bar(face, [w, y, w], [k, y + 0.6, k], 0.035, silver);
        this.bar(face, [-w, y, w], [k, y + 0.6, k], 0.019, steel);
        this.bar(face, [w, y, w], [-k, y + 0.6, k], 0.019, silver);
        this.bar(face, [-w, y, w], [w, y, w], 0.024, steel);
        if (!i) this.box(face, w, 0.1, w, 0.23, 0.2, 0.23, silver);
      }
    }
    for (const d of [-1, 1])
      for (const y of [2.55, 3.25]) {
        this.bar(p, [0, y, 0], [d * 1.13, y, 0], 0.045, silver);
        this.bar(p, [d * 0.16, y + 0.3, 0], [d * 1.13, y, 0], 0.028, silver);
        this.cyl(p, d * 1.05, y - 0.14, 0, 0.056, 0.29, dark);
        for (let i = 0; i < 3; i++)
          this.cyl(p, d * 1.05, y - 0.085 * i, 0, 0.081, 0.038, steel);
      }
    this.bar(p, [-0.16, 3.6, 0], [0, 4, 0], 0.032, silver);
    this.bar(p, [0.16, 3.6, 0], [0, 4, 0], 0.032, silver);
  }
  transformer(g: T.Group, x: number, z: number, cut = false) {
    const a = this.group(g, x, 0, z);
    this.box(a, 0, 0.1, 0, 1.94, 0.2, 1.28, dark);
    if (!cut) {
      this.box(a, 0, 0.77, 0, 1.62, 1.16, 1.03, steel, 0.06);
      for (let i = -7; i < 8; i++)
        this.box(a, i * 0.1, 0.76, 0.56, 0.042, 1, 0.25, silver);
      for (const k of [-1, 1])
        for (let i = -4; i < 5; i++)
          this.box(a, 0.83 * k, 0.75, i * 0.1, 0.23, 1, 0.046, silver);
    } else {
      for (const k of [-1, 0, 1]) {
        this.cyl(a, k * 0.52, 0.76, 0, 0.139, 1.16, slate);
        for (let i = 0; i < 11; i++)
          this.ring(a, k * 0.52, 0.28 + i * 0.09, 0, 0.174, 0.043, copper);
      }
    }
    this.box(a, 0, 1.36, 0, 1.86, 0.1, 1.2, silver);
    this.cyl(a, 0, 1.64, -0.48, 0.16, 1.45, white).rotation.z = Math.PI / 2;
    for (const k of [-1, 0, 1]) this.bushing(a, k * 0.53, 0.24, 1.4, 0.62);
    this.box(a, 0, 1, 0.704, 0.34, 0.23, 0.025, amber);
    for (const i of [-1, 1]) {
      this.bar(a, [i * 0.71, 1.64, -0.48], [i * 0.71, 1, -0.48], 0.05, slate);
      this.box(a, i * 0.68, 0.2, 0.64, 0.09, 0.19, 0.12, black);
      this.cyl(a, i * 0.54, 1.45, -0.12, 0.064, 0.09, steel);
      if (!cut) {
        const x = i * 0.45;
        this.cyl(a, x, 0.63, 0.75, 0.272, 0.113, slate).rotation.x =
          Math.PI / 2;
        this.ring(a, x, 0.63, 0.818, 0.258, 0.023, silver).rotation.x = 0;
        for (let j = 0; j < 5; j++)
          this.box(a, x, 0.63, 0.821, 0.04, 0.46, 0.023, steel).rotation.z =
            j * 0.628;
        this.cyl(a, x, 0.63, 0.85, 0.07, 0.055, black).rotation.x = Math.PI / 2;
      }
    }
    for (let i = -2; i <= 2; i++)
      this.box(a, 1.013, 0.8 + i * 0.145, 0.15, 0.036, 0.038, 0.61, amber);
  }
  bushing(g: T.Group, x: number, z: number, y: number, h: number) {
    this.cyl(g, x, y + h / 2, z, 0.055, h, slate);
    for (let i = 1; i < 7; i++)
      this.cyl(g, x, y + (i * h) / 8, z, 0.102, 0.046, dark);
    this.cyl(g, x, y + h, z, 0.047, 0.17, copper);
  }
  turbine(g: T.Group, x: number, z: number, h: number) {
    const a = this.group(g, x, 0, z, 0.26);
    this.cyl(a, 0, h / 2, 0, 0.12, h, white, 0.065);
    this.cyl(a, 0, 0.08, 0, 0.25, 0.16, steel);
    this.box(a, 0, h, 0, 0.32, 0.3, 0.64, white, 0.09);
    const blades = this.group(a, 0, h, 0.36);
    blades.rotation.z = x * 0.66;
    this.rotors.push(blades);
    this.cyl(blades, 0, 0, 0.07, 0.166, 0.24, white, 0.07).rotation.x =
      Math.PI / 2;
    for (const r of [0, 2.094, 4.188]) {
      const blade = this.group(blades);
      blade.rotation.z = r;
      this.cyl(blade, 0, 0.82, 0, 0.119, 1.6, white, 0.012).scale.z = 0.36;
    }
  }
  car(g: T.Group, x: number, z: number, c: number) {
    this.box(g, x, 0.195, z, 0.67, 0.245, 1.4, c, 0.09);
    this.box(g, x, 0.365, z - 0.04, 0.59, 0.25, 0.82, black, 0.11);
    this.box(g, x, 0.478, z - 0.06, 0.55, 0.075, 0.49, c, 0.04);
    for (const s of [-1, 1]) {
      this.box(g, x + 0.215 * s, 0.22, z + 0.71, 0.17, 0.045, 0.02, 0xf2ffd2);
      for (const t of [-1, 1])
        this.cyl(
          g,
          x + s * 0.31,
          0.14,
          z + t * 0.425,
          0.139,
          0.1,
          dark,
        ).rotation.z = Math.PI / 2;
    }
  }
  city() {
    const node = (name: string, x: number, z: number, w: number, d: number) => {
      const g = this.asset(this.root, name, x, z);
      g.rotation.y = -0.6;
      this.base(g, w, d);
      this.anchors.set(
        name,
        new T.Vector3(
          name === 'Thermal Plant' ? x - 3.23 : x,
          -0.16,
          name === 'Thermal Plant' ? z + 0.22 : z + d * 0.4 + w * 0.24,
        ),
      );
      return g;
    };
    const wind = node('Wind Farm', -10, -3.5, 5.2, 3.55);
    this.turbine(wind, -1.75, 0.45, 3.1);
    this.turbine(wind, 0.26, -0.94, 3.65);
    this.turbine(wind, 1.75, 0.89, 2.78);
    const sun = node('Solar Farm', -10, 4.72, 5.86, 3.96);
    for (let j = -1; j < 2; j++)
      for (let i = -2; i <= 2; i++) {
        const rack = this.group(sun, i * 1.057, 0.52, j * 1.16);
        this.cyl(rack, 0, -0.26, 0, 0.042, 0.55, silver);
        const panel = this.group(rack);
        panel.rotation.x = 0.45;
        this.box(panel, 0, 0, 0, 1.02, 0.067, 1.1, silver);
        this.box(panel, 0, 0.04, 0, 0.987, 0.025, 1.064, 0x172938);
        for (let k = -2; k <= 2; k++) {
          this.box(panel, 0, 0.056, k * 0.19, 1, 0.008, 0.015, steel);
          this.box(panel, k * 0.18, 0.056, 0, 0.01, 0.008, 1.06, steel);
        }
      }
    const plant = node('Thermal Plant', -0.55, -8.15, 6.2, 3.65);
    this.building(plant, 1.55, -0.08, 2.45, 2.21, 1.49);
    for (const s of [-1, 1]) {
      const x = 1.52 + s * 0.57;
      this.cyl(plant, x, 2.64, -0.67, 0.277, 3.02, silver, 0.165);
      for (let i = 0; i < 3; i++)
        this.cyl(
          plant,
          x,
          4.04 - i * 0.44,
          -0.67,
          0.176 + i * 0.017,
          0.212,
          0xd14e45,
        );
      this.cyl(plant, x, 4.16, -0.67, 0.145, 0.025, dark);
      const a = this.group(plant, -1.42, 0, s * 0.84);
      const pts = [
        [0.825, 0.18],
        [0.67, 0.6],
        [0.537, 1.3],
        [0.49, 1.9],
        [0.52, 2.27],
        [0.573, 2.53],
        [0.515, 2.53],
        [0.426, 2.17],
        [0.42, 1.9],
      ];
      this.shape(
        a,
        new T.LatheGeometry(
          pts.map((i) => new T.Vector2(...i)),
          32,
        ),
        silver,
        0,
        0,
        0,
      );
      this.cyl(a, 0, 2, 0, 0.44, 0.02, dark);
      this.cyl(a, 0, 0.11, 0, 0.785, 0.22, black);
      for (let k = 0; k < 22; k++) {
        const strut = this.group(a, 0, 0, 0, (k * Math.PI) / 11);
        this.bar(strut, [0.8, 0, 0], [0.74, 0.31, 0.124], 0.021, silver);
      }
      this.ring(a, 0, 0.28, 0, 0.77, 0.025, steel);
      this.ring(plant, x, 3.62, -0.67, 0.23, 0.044, dark);
      this.ring(plant, x, 2.68, -0.67, 0.25, 0.04, steel);
      for (let k = 0; k < 10; k++)
        this.box(plant, x, 1.94 + k * 0.21, -0.44, 0.16, 0.025, 0.04, slate);
      this.ring(a, 0, 2.53, 0, 0.55, 0.046, white);
    }
    for (let i = 0; i < 5; i++)
      this.box(plant, 0.59 + i * 0.45, 0.6, 1.13, 0.32, 1.18, 0.37, steel);
    for (let j = 0; j < 3; j++) {
      const x = 0.76 + j * 0.54;
      this.bar(plant, [x, 1.23, 1.45], [x, 1.88, 1.45], 0.056, steel);
      this.bar(plant, [x, 1.88, 1.45], [x, 1.88, 0.42], 0.053, amber);
    }
    const city = node('Residential', 10, -3.76, 5.14, 4.04);
    [2.72, 4.35, 3.57, 1.31, 2.3, 1.65].forEach((h, i) =>
      this.building(
        city,
        ((i % 3) - 1) * 1.34,
        i < 3 ? -0.72 : 0.86,
        1.03,
        1.12,
        h,
        i % 2 ? white : steel,
      ),
    );
    const fac = node('Industrial', 10.28, 4.63, 5.16, 3.78);
    this.building(fac, 0.95, -0.66, 2.56, 1.74, 1.8);
    this.building(fac, 0.57, 0.76, 3.31, 1.16, 0.85);
    for (let i = 0; i < 3; i++) {
      this.box(
        fac,
        -0.54 + i * 1.09,
        1.02,
        0.79,
        0.93,
        0.23,
        1.17,
        silver,
      ).rotation.z = 0.21;
      this.box(fac, -0.54 + i * 1.09, 0.33, 1.36, 0.66, 0.64, 0.05, steel);
      this.cyl(fac, -1.61, 1, -1.03 + i * 0.98, 0.415, 1.91, silver);
      this.cyl(fac, -1.61, 2, -1.03 + i * 0.98, 0.42, 0.22, white, 0.08);
      this.cyl(fac, -1.61, 1.49, -1.03 + i * 0.98, 0.427, 0.09, slate);
      this.bar(
        fac,
        [-1.61, 2.13, -1.03 + i * 0.98],
        [-1.61, 2.34, -1.03 + i * 0.98],
        0.066,
        slate,
      );
      this.bar(
        fac,
        [-1.61, 2.34, -1.03 + i * 0.98],
        [0.15, 2.34, -1.03 + i * 0.98],
        0.053,
        copper,
      );
      this.bar(
        fac,
        [0.15, 2.34, -1.03 + i * 0.98],
        [0.15, 0.25, -1.03 + i * 0.98],
        0.053,
        copper,
      );
      for (const h of [0.22, 0.85, 1.75])
        this.cyl(fac, -1.61, h, -1.03 + i * 0.98, 0.421, 0.028, slate);
    }
    const store = node('Battery Storage', -3.46, 8.35, 4.45, 3.18);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.23;
      this.box(store, x, 0.72, 0, 1.03, 1.37, 2.46, silver, 0.05);
      this.box(store, x, 0.69, 1.24, 0.85, 1.16, 0.034, dark);
      this.box(store, x, 0.89, 1.27, 0.58, 0.067, 0.044, lime);
      for (let j = 0; j < 6; j++)
        this.box(store, x, 0.34 + j * 0.07, 1.27, 0.62, 0.03, 0.023, steel);
      for (let j = 0; j < 6; j++)
        this.box(store, x, 1.483, -0.54, 0.53, 0.015, 0.024, steel).rotation.y =
          (j * Math.PI) / 6;
      this.box(store, x, 1.419, 0.63, 0.75, 0.049, 0.65, steel);
      this.cyl(store, x, 1.43, -0.54, 0.31, 0.05, slate);
      this.cyl(store, x, 1.46, -0.54, 0.21, 0.02, black);
      for (let j = 0; j < 14; j++)
        this.box(store, x + 0.52, 0.7, j * 0.15 - 1, 0.05, 1.16, 0.065, steel);
    }
    const ev = node('EV Charging', 3.68, 8.35, 4.7, 3.24);
    for (const i of [-1, 0, 1]) {
      this.box(ev, i * 1.34, 0.7, -0.93, 0.56, 1.36, 0.43, white, 0.07);
      this.box(ev, i * 1.34, 0.97, -0.705, 0.42, 0.57, 0.04, black);
      this.box(ev, i * 1.34, 1.11, -0.677, 0.29, 0.12, 0.02, lime);
      this.wire(
        ev,
        [i * 1.34 + 0.24, 0.96, -0.76],
        [i * 1.34 + 0.38, 0.37, 0.27],
        0.65,
        black,
        0.044,
      );
      this.car(ev, i * 1.34, 0.6, i === 0 ? 0x7c9180 : white);
      this.box(ev, i * 1.34 - 0.65, 0.026, 0.31, 0.03, 0.012, 2.36, silver);
    }
    const sub = node('Substation', 0, 0.35, 6.44, 4.6);
    this.transformer(sub, -1.52, 0.89);
    this.transformer(sub, 0.69, 0.89);
    for (let i = 0; i < 6; i++) {
      const x = i * 0.84 - 2.29;
      this.cyl(sub, x, 0.62, -0.85, 0.057, 1.19, silver);
      this.bushing(sub, x, -0.85, 1.18, 0.7);
      this.box(sub, x, 0.91, -0.85, 0.32, 0.54, 0.38, steel);
      this.wire(sub, [x, 1.91, -0.85], [i * 0.6 - 1.9, 2, 1.12], 0.43);
    }
    for (const x of [-2.55, 2.41]) this.tower(sub, x, -1.53, 3.7);
    for (const x of [-1.05, 0, 1.05])
      this.wire(
        sub,
        [-2.55 + x, 2.76, -1.53],
        [2.41 + x, 2.76, -1.53],
        0.79,
        dark,
        0.024,
      );
    for (let i = 0; i < 4; i++)
      this.box(sub, 2.5, 0.61, 0.21 + i * 0.42, 0.62, 1.22, 0.29, steel);
    const links: [T.Group, number[][]][] = [
      [
        wind,
        [
          [-10, -3.5],
          [-5.84, -0.65],
          [-3.11, -2.52],
          [0, -0.34],
        ],
      ],
      [
        sun,
        [
          [-10, 4.72],
          [-6, 2],
          [-4.8, 2.82],
          [0, 0.35],
        ],
      ],
      [
        plant,
        [
          [-0.55, -8.15],
          [3.6, -5.31],
          [-0.7, -2.37],
          [0.3, 0],
        ],
      ],
      [
        city,
        [
          [0, 0.06],
          [6.1, -4.12],
          [7.32, -3.29],
          [10, -5.12],
        ],
      ],
      [
        fac,
        [
          [0, 0.35],
          [5.64, 4.21],
          [7.24, 3.12],
          [10.28, 4.63],
        ],
      ],
      [
        store,
        [
          [-3.46, 8.35],
          [-5.84, 7.21],
          [-0.1, 3.28],
          [-1.9, 2.05],
          [0, 0.35],
        ],
      ],
      [
        ev,
        [
          [0, 0.35],
          [3.77, 2.93],
          [1.19, 4.69],
          [5.35, 7.55],
          [3.68, 8.35],
        ],
      ],
    ];
    links.forEach(([g, pts]) =>
      this.path(
        this.root,
        pts.map(([x, z]) => [x, -0.36, z]),
        g.name,
      ),
    );
    [sub, sun, plant, city, ev, store, fac].forEach((g) => this.batch(g));
  }
}
