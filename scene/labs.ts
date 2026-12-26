import { ExtrudeGeometry, Shape } from 'three';
import { City } from './city';
import {
  steel,
  silver,
  white,
  slate,
  dark,
  black,
  lime,
  red,
  copper,
} from './kit';
export class Labs extends City {
  field?: ReturnType<City['group']>;
  breakerArm?: ReturnType<City['group']>;
  isolatorArm?: ReturnType<City['group']>;
  yard(cut: boolean) {
    const floor = this.group(this.root, 0, 0, 0, -0.47);
    this.base(floor, 16, 11);
    const part = (name: string, x: number, z: number, h = 1.5) => {
      const g = this.asset(floor, name, x, z);
      this.anchor(g, 0, h, 0);
      return g;
    };
    const input = part('Incoming feeder', -5.8, -3.37, 4.1);
    for (const x of [-1.45, 1.45]) this.tower(input, x, 0, 3.8);
    this.box(input, 0, 3.21, 0, 3.24, 0.12, 0.22, silver);
    const output = part('Outgoing feeder', 5.94, 2.32, 3.84);
    this.tower(output, 0, 0, 3.9);
    const tx = part('Transformer', 1.51, 0.39, 3.9);
    tx.scale.setScalar(1.8);
    this.transformer(tx, 0, 0, cut);
    const room = part('Control room', 5.1, -3.34, 2.13);
    this.building(room, 0, 0, 4.12, 2.33, 1.89);
    const bank = part('Capacitor bank', 0.17, 3.65, 1.84);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++) {
        this.box(bank, (i - 2) * 0.54, 0.7, j * 0.7, 0.45, 1.38, 0.62, silver);
        this.bushing(bank, (i - 2) * 0.54, j * 0.7, 1.39, 0.29);
      }
    const bus = part('Busbars', 0, -3.55, 2.86);
    for (const z of [-0.5, 0, 0.5]) {
      this.box(bus, -0.7, 2.42, z, 6.71, 0.085, 0.1, copper);
      for (const x of [-3.85, 2.54]) {
        this.cyl(bus, x, 0.7, z, 0.054, 1.44, steel);
        this.bushing(bus, x, z, 1.39, 1);
      }
      this.wire(
        floor,
        [-5.8 + z * 1.7, 3.22, -3.37],
        [-3.85, 2.42, -3.55 + z],
        0.42,
      );
      this.wire(
        floor,
        [2.54, 2.42, -3.55 + z],
        [1.51 + z * 1.9, 3.65, 0.81],
        0.86,
      );
      this.wire(
        floor,
        [1.51 + z * 1.9, 3.65, 0.81],
        [5.95 + z * 1.72, 2.88, 2.32],
        0.76,
      );
    }
    [
      'Arresters',
      'Isolator',
      'Current CT',
      'Potential PT',
      'Breaker',
      'Insulators',
    ].forEach((name, i) => {
      const a = part(
        name,
        -5.85 + (i % 3) * 2.37,
        Math.floor(i / 3) * 3.59 - 0.56,
        2.42,
      );
      const arm = this.group(a, 0, 1.91, 0);
      if (i === 4) this.breakerArm = arm;
      if (i === 1) this.isolatorArm = arm;
      for (const x of [-0.56, 0, 0.56]) {
        this.cyl(a, x, 0.54, 0, 0.058, 1.03, silver);
        this.box(a, x, 0.08, 0, 0.46, 0.16, 0.58, steel);
        this.bushing(a, x, 0, 1, 0.87);
        if (i === 4 || i === 1) {
          this.box(arm, x, 0, 0.39, 0.097, 0.088, 0.81, copper);
          this.bushing(a, x, 0.82, 1, 0.88);
        }
        if (i === 2 || i === 3) this.cyl(a, x, 1.81, 0, 0.203, 0.46, silver);
      }
      this.box(a, 0, 0.92, 0, 1.89, 0.15, 0.36, steel);
      if (i === 4) this.box(a, 0, 0.59, 0, 1.65, 0.67, 0.54, white);
    });
    const earth = part('Earth grid', -5.82, 4.76, 0.5);
    for (const d of [0, 0.24])
      this.box(earth, 5.82, 0.045, d, 14.48, 0.05, 0.05, copper);
    this.path(
      floor,
      [
        [-5.8, 0.06, -3.37],
        [-3.47, 0.06, -3.37],
        [-3.47, 0.06, 3.5],
        [1.5, 0.06, 3.5],
        [1.5, 0.06, 0.4],
        [6, 0.06, 0.4],
        [6, 0.06, 2.32],
      ],
      'feeder',
    );
  }
  vehicle(cut: boolean) {
    const floor = this.group(this.root, 0, 0.1, 0, -0.54);
    this.base(floor, 12.2, 5.7);
    const part = (
      name: string,
      x: number,
      z: number,
      w: number,
      d: number,
      c: number,
      h = 0.62,
    ) => {
      const g = this.asset(floor, name, x, z, 1);
      this.box(g, 0, 0, 0, w, h, d, c, 0.079);
      this.anchor(g, 0, 0.65, 0);
      return g;
    };
    for (const x of [-3.6, 3.6]) {
      this.bar(floor, [x, 1, -2], [x, 1, 2], 0.14, steel);
      for (const z of [-1.94, 1.94]) {
        const wheel = this.group(floor, x, 1, z);
        this.rotors.push(wheel);
        this.cyl(wheel, 0, 0, 0, 1, 0.67, black).rotation.x = Math.PI / 2;
        this.cyl(wheel, 0, 0, 0, 0.72, 0.69, steel).rotation.x = Math.PI / 2;
        for (const offset of [-0.19, 0, 0.19])
          this.ring(wheel, 0, 0, offset, 0.974, 0.04, dark).rotation.x = 0;
        this.ring(
          wheel,
          0,
          0,
          Math.sign(z) * 0.341,
          0.691,
          0.042,
          silver,
        ).rotation.x = 0;
        this.cyl(wheel, 0, 0, 0, 0.194, 0.785, dark).rotation.x = Math.PI / 2;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          this.cyl(
            wheel,
            0.124 * Math.cos(a),
            0.124 * Math.sin(a),
            Math.sign(z) * 0.395,
            0.028,
            0.063,
            white,
          ).rotation.x = Math.PI / 2;
        }
        for (let i = 0; i < 6; i++)
          this.box(wheel, 0, 0, 0, 0.081, 1.39, 0.71, silver).rotation.z =
            i * 0.524;
      }
    }
    for (const z of [-1.49, 1.49])
      this.box(floor, 0, 0.78, z, 10, 0.23, 0.21, steel);
    const pack = part('Battery pack', 0, 0, 4.85, 2.95, dark);
    for (let row = 0; row < 8; row++) {
      const z = (row - 3.5) * 0.344;
      for (let col = 0; col < 14; col++) {
        const x = (col - 6.5) * 0.33;
        this.cyl(pack, x, 0.31, z, 0.151, 0.456, row % 2 ? 0x375661 : 0x47767d);
        this.cyl(pack, x, 0.551, z, 0.124, 0.03, silver);
        this.cyl(pack, x, 0.57, z, 0.06, 0.027, slate);
      }
      this.box(pack, 0, 0.593, z, 4.41, 0.027, 0.064, copper);
    }
    for (const d of [-1, 1]) {
      this.box(pack, 2.37 * d, 0.424, 0, 0.08, 0.33, 2.91, silver);
      this.box(pack, 0, 0.424, d * 1.434, 4.8, 0.33, 0.08, silver);
      this.wire(
        floor,
        [d * 2.33, 1.52, -1.26],
        [d * 3.73, 1.51, -0.88],
        -0.29,
        0xf38c19,
        0.056,
      );
      this.wire(
        floor,
        [d * 2.33, 1.52, 1.24],
        [d * 3.73, 1.31, 0.63],
        -0.32,
        0x3e87c1,
        0.047,
      );
    }
    part('BMS', 0, -1.54, 1, 0.29, white);
    const drive = this.asset(floor, 'Traction motor', -3.67, 0.09, 1);
    this.anchor(drive, 0, 0.75, 0);
    this.cyl(drive, 0, 0, 0, 0.62, 1.45, steel).rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++)
      this.cyl(
        drive,
        0,
        0,
        (i - 5.5) * 0.105,
        0.681,
        0.042,
        silver,
      ).rotation.x = Math.PI / 2;
    for (const d of [-1, 1]) {
      this.cyl(drive, 0, 0, d * 0.73, 0.57, 0.095, slate).rotation.x =
        Math.PI / 2;
      this.ring(drive, 0, 0, d * 0.788, 0.408, 0.046, copper).rotation.x = 0;
    }
    part('Inverter', -3.67, -1.08, 1.13, 0.62, steel);
    part('Transmission', -4.81, 0.15, 0.73, 1.02, silver);
    part('Charging port', 5.19, 0.22, 0.43, 0.56, lime);
    part('Onboard charger', 4.25, 0.85, 1.06, 0.99, silver);
    part('DC converter', 4.27, -0.71, 1.12, 0.91, slate);
    part('Cooling', 2.88, 0.15, 0.53, 2, 0x2666ad);
    this.path(
      floor,
      [
        [0, 1.56, 0],
        [-3.67, 1.68, 0],
      ],
      'motor',
    );
    this.path(
      floor,
      [
        [5.19, 1.45, 0],
        [0, 1.56, 0],
      ],
      'charging',
    );
    if (!cut) {
      const outline = new Shape();
      outline.moveTo(-5.46, 0.73);
      outline.quadraticCurveTo(-5.65, 1.62, -5.16, 1.82);
      outline.bezierCurveTo(-3.5, 2.12, -3.15, 2, -2.81, 2.31);
      outline.bezierCurveTo(-1.34, 3.53, -0.49, 3.55, 1.5, 3.45);
      outline.bezierCurveTo(2.79, 3.38, 3.41, 2.5, 5.11, 2.18);
      outline.quadraticCurveTo(5.58, 1.6, 5.42, 0.73);
      for (const cx of [3.6, -3.6]) {
        outline.lineTo(cx + 1.14, 0.73);
        outline.bezierCurveTo(
          cx + 1.14,
          2.65,
          cx - 1.14,
          2.65,
          cx - 1.14,
          0.73,
        );
      }
      outline.closePath();
      const shell = this.shape(
        floor,
        new ExtrudeGeometry(outline, {
          depth: 3.37,
          bevelThickness: 0.14,
          bevelSize: 0.09,
          bevelSegments: 4,
          curveSegments: 18,
        }),
        silver,
        0,
        0,
        -1.685,
      );
      shell.material = shell.material.clone();
      shell.material.transparent = true;
      shell.material.opacity = 0.19;
      shell.material.depthWrite = false;
      for (const d of [-1, 1]) {
        const z = 1.826 * d;
        this.bar(floor, [-2.92, 2.24, z], [4.08, 2.22, z], 0.027, steel);
        this.bar(floor, [0.38, 2.24, z], [0.65, 3.46, z], 0.052, steel);
        this.box(
          floor,
          -5.32,
          1.62,
          d * 1.48,
          0.32,
          0.153,
          0.623,
          white,
          0.067,
        );
        this.box(floor, 5.28, 1.85, d * 1.43, 0.29, 0.14, 0.71, red, 0.057);
        this.box(floor, -1.86, 2.32, d * 1.916, 0.49, 0.19, 0.36, steel, 0.09);
      }
    }
  }
  machine(cut: boolean, expanded: boolean, tx: boolean) {
    const floor = this.group(this.root, 0, 0.5, 0, -0.68);
    if (tx) {
      this.transformer(floor, 0, 0, cut);
      floor.scale.setScalar(4);
      floor.position.y = -2;
      return;
    }
    const shift = expanded ? 2.7 : 0;
    const part = (name: string, z: number, h: number) => {
      const g = this.asset(floor, name, 0, z, 1.55);
      this.anchor(g, 0, h, 0);
      return g;
    };
    const stator = part('Stator', -shift, 2.76);
    for (let i = 0; i < 30; i++) {
      if (cut && i > 20) continue;
      const r = this.group(stator);
      r.rotation.z = (i * Math.PI) / 15;
      this.box(r, 0, 2.06, 0, 0.47, 0.46, 4.71, steel);
      this.box(r, 0, 2.41, 0, 0.11, 0.32, 4.44, silver);
      this.box(r, 0, 1.77, 0, 0.21, 0.17, 4.36, slate);
    }
    if (!cut)
      for (const side of [-1, 1]) {
        this.ring(stator, 0, 0, side * 2.29, 2.067, 0.175, slate).rotation.x =
          0;
        for (let i = 0; i < 12; i++) {
          const t = (i * Math.PI) / 6;
          this.cyl(
            stator,
            2.09 * Math.cos(t),
            2.09 * Math.sin(t),
            side * 2.47,
            0.087,
            0.161,
            silver,
          ).rotation.x = Math.PI / 2;
        }
      }
    if (!cut) {
      this.box(stator, 0, 2.6, -0.51, 1.71, 0.642, 1.49, slate, 0.08);
      this.box(stator, 0, 2.96, -0.51, 1.81, 0.106, 1.56, steel, 0.038);
      for (const d of [-1, 1])
        for (const t of [-1, 1])
          this.cyl(
            stator,
            d * 0.726,
            3.031,
            t * 0.61 - 0.51,
            0.058,
            0.06,
            silver,
          );
      for (const z of [-0.92, -0.41])
        this.cyl(stator, 0.964, 2.68, z, 0.157, 0.297, silver).rotation.z =
          Math.PI / 2;
    }
    const coils = part('Windings', 0, 2.14);
    for (let i = 0; i < (cut ? 14 : 20); i++) {
      const r = this.group(coils);
      r.rotation.z = (i * Math.PI) / 10;
      for (let q = -1; q <= 1; q++) {
        this.bar(
          r,
          [q * 0.127, 1.55, -2.41],
          [q * 0.127, 1.55, 2.41],
          0.078,
          copper,
        );
        for (const side of [-1, 1])
          this.wire(
            r,
            [q * 0.127, 1.55, side * 2.41],
            [q * 0.127 + 0.89, 1.275, side * 2.41],
            -0.11,
            copper,
            0.063,
          );
      }
    }
    const rotor = part('Rotor', shift + 1, 1.29);
    this.rotors.push(rotor);
    this.cyl(rotor, 0, 0, 0, 1.15, 4.72, steel).rotation.x = Math.PI / 2;
    for (let i = 0; i < 24; i++) {
      const r = this.group(rotor);
      r.rotation.z = (i * Math.PI) / 12;
      this.box(r, 0, 1.14, 0, 0.16, 0.08, 4.45, dark);
    }
    this.field = this.group(floor, 0, 1.55, shift + 3.97);
    for (let i = 0; i < 2; i++) {
      const mark = this.group(this.field);
      mark.rotation.z = i * Math.PI;
      const c = i ? red : lime;
      this.bar(mark, [1.65, 0, 0], [1.65, -0.56, 0], 0.061, c);
      this.cyl(mark, 1.65, -0.69, 0, 0.151, 0.38, c, 0.005).rotation.z =
        Math.PI;
    }
    const shaft = part('Shaft', shift + 3.16, 0);
    this.cyl(shaft, 0, 0, -1, 0.36, 6.82, silver).rotation.x = Math.PI / 2;
    const bearing = part('Bearing', shift + 3.56, -1.16);
    this.ring(bearing, 0, 0, 0, 0.56, 0.19, slate).rotation.x = 0;
    for (const radius of [0.42, 0.68])
      this.ring(bearing, 0, 0, 0.142, radius, 0.057, silver).rotation.x = 0;
    for (let i = 0; i < 10; i++)
      this.cyl(
        bearing,
        0.55 * Math.sin(0.628 * i),
        0.55 * Math.cos(0.628 * i),
        0.194,
        0.071,
        0.087,
        steel,
      ).rotation.x = Math.PI / 2;
    this.box(shaft, 0, 0.342, 1.53, 0.151, 0.091, 1.4, slate, 0.02);
    const fan = part('Cooling fan', -shift - 2.98, 1.91);
    this.rotors.push(fan);
    for (let i = 0; i < 5; i++)
      this.box(fan, 0, 0, 0, 0.34, 3.6, 0.31, dark).rotation.z = i * 0.628;
    this.box(floor, 0, -1.23, -shift, 5.72, 0.44, 4.87, slate, 0.1);
  }
}
