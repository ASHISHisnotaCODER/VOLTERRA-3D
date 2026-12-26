import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const steel = 0x818787,
  silver = 0xb3b8b6,
  white = 0xe0e3de,
  slate = 0x41484a,
  dark = 0x272b2c,
  black = 0x101414,
  lime = 0xbdfb38,
  blue = 0x1c92fa,
  red = 0xef503f,
  amber = 0xffb547,
  copper = 0xcd713d;
export type Pos = [number, number, number];
export const axis = new T.Vector3(0, 1, 0);
export class Kit {
  root = new T.Group();
  anchors = new Map<string, T.Vector3>();
  rotors: T.Group[] = [];
  glides: {
    line: T.Curve<T.Vector3>;
    beads: T.Mesh[];
    object: T.Group;
    id: string;
  }[] = [];
  materials = new Map<number, T.Material>();
  cube = new T.BoxGeometry();
  tube = new T.CylinderGeometry(1, 1, 1, 12);
  group(parent: T.Object3D, x = 0, y = 0, z = 0, turn = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent.add(g);
    return g;
  }
  mat(color: number) {
    if (!this.materials.has(color))
      this.materials.set(
        color,
        [lime, blue, amber, 0xf2ffd2, 0xffde97, red].includes(color)
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({
              color,
              roughness: 0.48,
              metalness: 0.32,
            }),
      );
    return this.materials.get(color)!;
  }
  shape(
    g: T.Object3D,
    geo: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
  ) {
    const m = new T.Mesh(geo, this.mat(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  box(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    r = 0,
  ) {
    const m = this.shape(
      g,
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : this.cube,
      c,
      x,
      y,
      z,
    );
    if (!r) m.scale.set(w, h, d);
    return m;
  }
  cyl(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    rt = r,
  ) {
    const m = this.shape(
      g,
      r === rt ? this.tube : new T.CylinderGeometry(rt, r, h, 24),
      c,
      x,
      y,
      z,
    );
    if (r === rt) m.scale.set(r, h, r);
    return m;
  }
  bar(g: T.Object3D, a: Pos, b: Pos, r: number, c: number) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      mid = start.clone().lerp(end, 0.5);
    const m = this.cyl(g, mid.x, mid.y, mid.z, r, end.distanceTo(start), c);
    m.quaternion.setFromUnitVectors(axis, end.sub(start).normalize());
    return m;
  }
  ring(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    c: number,
  ) {
    const m = this.shape(g, new T.TorusGeometry(r, d, 6, 36), c, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  wire(g: T.Object3D, a: Pos, b: Pos, sag = 0.42, c = slate, r = 0.018) {
    const mid = new T.Vector3(...a).lerp(new T.Vector3(...b), 0.5);
    mid.y -= sag;
    return this.shape(
      g,
      new T.TubeGeometry(
        new T.QuadraticBezierCurve3(
          new T.Vector3(...a),
          mid,
          new T.Vector3(...b),
        ),
        16,
        r,
        5,
      ),
      c,
      0,
      0,
      0,
    );
  }
  path(g: T.Object3D, coords: Pos[], id: string) {
    const holder = this.group(g);
    const line = new T.CurvePath<T.Vector3>();
    const pts = coords.map((v) => new T.Vector3(...v));
    let prev = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i],
        end = i === pts.length - 1 ? a : a.clone().lerp(pts[i - 1], 0.12);
      line.add(new T.LineCurve3(prev, end));
      prev = end;
      if (i < pts.length - 1) {
        prev = a.clone().lerp(pts[i + 1], 0.12);
        line.add(new T.QuadraticBezierCurve3(end, a, prev));
      }
    }
    for (const [size, c] of [
      [0.105, 0x425b19],
      [0.053, lime],
      [0.027, 0xf2ffd2],
    ]) {
      const tube = this.shape(
        holder,
        new T.TubeGeometry(line, 60, size, 7),
        c,
        0,
        size === 0.105 ? -0.075 : size === 0.053 ? 0 : 0.04,
        0,
      );
      tube.castShadow = false;
    }
    for (const size of [0.18, 0.33, 0.54]) {
      const m = new T.Mesh(
        new T.TubeGeometry(line, 50, size, 6),
        new T.MeshBasicMaterial({
          color: lime,
          transparent: true,
          opacity: 0.05,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      holder.add(m);
    }
    const beads = Array.from(
      { length: Math.max(1, Math.floor(line.getLength() / 2.2)) },
      () =>
        this.shape(
          holder,
          new T.SphereGeometry(0.095, 8, 6),
          0xf2ffd2,
          0,
          0,
          0,
        ),
    );
    this.glides.push({ line, object: holder, beads, id });
  }
  asset(g: T.Object3D, name: string, x: number, z: number, y = 0) {
    const item = this.group(g, x, y, z);
    item.name = name;
    item.userData.asset = name;
    return item;
  }
  anchor(g: T.Object3D, x = 0, y = 0, z = 0) {
    this.anchors.set(g.name, g.localToWorld(new T.Vector3(x, y, z)));
  }
  // Batch repeated primitives within each equipment group while keeping hit tests.
  batch(g: T.Group) {
    const items = new Map<string, T.Mesh[]>();
    g.traverse((m) => {
      if (
        m instanceof T.Mesh &&
        (m.geometry === this.cube || m.geometry === this.tube)
      ) {
        const key = m.material.uuid + m.geometry.uuid;
        if (!items.has(key)) items.set(key, []);
        items.get(key)!.push(m);
      }
    });
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert();
    items.forEach((list) => {
      if (list.length < 3) return;
      const inst = new T.InstancedMesh(
        list[0].geometry,
        list[0].material,
        list.length,
      );
      list.forEach((m, i) => {
        inst.setMatrixAt(
          i,
          new T.Matrix4().multiplyMatrices(inv, m.matrixWorld),
        );
        m.removeFromParent();
      });
      inst.castShadow = inst.receiveShadow = true;
      g.add(inst);
    });
  }
  base(g: T.Object3D, w: number, d: number) {
    for (const sign of [-1, 1]) {
      this.box(
        g,
        sign * (w / 2 - 0.125),
        0.02,
        0,
        0.032,
        0.017,
        d - 0.35,
        steel,
      );
      this.box(
        g,
        0,
        0.02,
        sign * (d / 2 - 0.125),
        w - 0.35,
        0.017,
        0.032,
        steel,
      );
      for (let i = 0; i < 5; i++)
        this.box(
          g,
          sign * (w / 2 - 0.4),
          0.033,
          i * 0.17 - 0.33,
          0.26,
          0.012,
          0.071,
          0xe6c04c,
        ).rotation.y = 0.48;
    }
    this.box(g, 0, -0.34, 0, w + 0.14, 0.32, d + 0.14, black, 0.1);
    this.box(g, 0, -0.19, 0, w + 0.04, 0.06, d + 0.04, steel, 0.03);
    this.box(g, 0, -0.095, 0, w, 0.19, d, slate, 0.065);
    this.box(g, 0, 0.002, 0, w - 0.21, 0.016, d - 0.21, 0x343a3a);
    for (const s of [-1, 1]) {
      this.box(g, 0, -0.12, (s * d) / 2, w * 0.18, 0.027, 0.03, lime);
      this.box(g, (s * w) / 2, -0.12, 0, 0.03, 0.027, d * 0.15, lime);
      for (const t of [-1, 1])
        this.box(
          g,
          s * (w / 2 - 0.17),
          0.022,
          t * (d / 2 - 0.17),
          0.11,
          0.02,
          0.11,
          lime,
        );
    }
  }
}
