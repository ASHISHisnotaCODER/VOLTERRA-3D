// Through-hole geometry attribution and CC BY-SA 4.0 terms in packages/.
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import shapes from './packages/meshes.json';
import { Board, Placed, route, reference, value } from '../models/board';
type XYZ = [number, number, number];
const metals: Record<string, [number, number, number]> = {
  metal: [0xc4cbd0, 0.8, 0.25],
  enamel: [0xe7bd85, 0.05, 0.32],
  mark: [0xcdd5d8, 0.32, 0.4],
  epoxy: [0x202327, 0.02, 0.36],
  rubber: [0x393d40, 0.05, 0.61],
  sleeve: [0x104975, 0.12, 0.23],
};
function add(
  g: T.Object3D,
  geo: T.BufferGeometry,
  c: number,
  x = 0,
  y = 0,
  z = 0,
  m = 0.1,
  r = 0.33,
) {
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r }),
  );
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
function rod(
  g: T.Group,
  rad: number,
  h: number,
  c: number,
  x = 0,
  y = 0,
  z = 0,
  m = 0.35,
) {
  return add(g, new T.CylinderGeometry(rad, rad, h, 48), c, x, y, z, m);
}
function print(
  g: T.Group,
  text: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  c = '#ebf0e7',
  bg = '',
) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 96px monospace';
  ctx.fillStyle = c;
  ctx.fillText(text, 256, 67, 492);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const label = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ transparent: true, map, depthWrite: false }),
  );
  label.position.set(x, y, z);
  label.rotation.x = -Math.PI / 2;
  g.add(label);
}
const codes = [
  0x181717, 0x813b21, 0xce3526, 0xe96e18, 0xedd638, 0x257143, 0x2265ac,
  0x8d3d91, 0x818181, 0xeeeeee,
];
function hardware(part: Placed, meter: string) {
  const g = new T.Group(),
    k = part.type;
  if (k in shapes) {
    for (const [name, [coords, indices]] of Object.entries(
      shapes[k as keyof typeof shapes],
    )) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const [c, m, r] = metals[name];
      add(g, geo, c, 0, 0, 0, m, r);
    }
    if (k === 'Resistor') {
      const exponent = Math.floor(Math.log10(part.value || 1)) - 1;
      const digits = Math.round(part.value / 10 ** exponent);
      if (
        part.value > 0 &&
        digits < 100 &&
        exponent >= -2 &&
        exponent <= 9 &&
        Math.abs(digits * 10 ** exponent - part.value) < 1e-7
      ) {
        const bands = [
          codes[Math.floor(digits / 10)],
          codes[digits % 10],
          codes[exponent] ?? (exponent === -1 ? 0xd9a43c : 0xbcc3cc),
          0xdbad58,
        ];
        bands.forEach((c, i) => {
          rod(
            g,
            i === 0 || i === 3 ? 1.265 : 1.14,
            0.34,
            c,
            [-2.02, -1.02, 0.04, 2.02][i],
            1.25,
            0,
            i === 3 ? 0.72 : 0,
          ).rotation.z = Math.PI / 2;
        });
      }
    }
    if (k === 'Diode') g.rotation.y = Math.PI;
    if (k === 'Capacitor') {
      for (const s of [-1, 1])
        add(
          g,
          new T.BoxGeometry(4.7, 0.04, 0.09),
          0x4c555b,
          0,
          7.84,
        ).rotation.y = (s * Math.PI) / 4;
    }
  } else if (k === 'Inductor') {
    add(g, new T.TorusGeometry(3.65, 1.51, 22, 64), 0x273e41).rotation.x =
      Math.PI / 2;
    const points: T.Vector3[] = [];
    for (let j = 0; j <= 520; j++) {
      const a = (Math.PI * 2 * j) / 520,
        b = a * 28,
        r = 3.65 + 1.78 * Math.cos(b);
      points.push(
        new T.Vector3(Math.cos(a) * r, Math.sin(b) * 1.78, Math.sin(a) * r),
      );
    }
    add(
      g,
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 550, 0.219, 9),
      0xe58335,
      0,
      0,
      0,
      0.72,
      0.24,
    );
    for (const s of [-1, 1]) rod(g, 0.21, 4, 0xb6bdc2, s * 5.08, -2, 0, 0.72);
    g.position.y = 2;
  } else if (k === 'Ground') {
    rod(g, 0.61, 6, 0xb9a680, 0, 0, 0, 0.8);
    for (const [y, r, h, c] of [
      [0, 2.2, 0.52, 0x9d782e],
      [0.58, 2.55, 0.72, 0x325538],
      [1.15, 2, 0.57, 0xffc844],
      [2.2, 2.1, 1.7, 0x456b33],
      [3.11, 1.63, 0.16, 0x252624],
      [3.23, 1.22, 0.11, 0xc5b581],
    ])
      rod(g, r, h, c, 0, y);
    add(g, new T.BoxGeometry(2.22, 0.1, 0.28), 0x4c4743, 0, 3.28);
  } else {
    const source = k === 'Source',
      w = 14,
      d = 8;
    add(g, new RoundedBoxGeometry(w, 4, d, 3, 0.48), 0x3a4146, 0, 2);
    add(
      g,
      new RoundedBoxGeometry(w - 0.41, 0.55, d - 0.41, 2, 0.25),
      0xb4bcc1,
      0,
      4,
    );
    add(
      g,
      new RoundedBoxGeometry(w - 0.88, 0.18, d - 0.88, 2, 0.08),
      0x1b2224,
      0,
      4.3,
    );
    print(
      g,
      source ? value(part.value, 'V') : meter,
      8.2,
      3,
      -1.76,
      4.41,
      -0.82,
      source ? '#caff68' : '#91eaff',
      '#080e0f',
    );
    print(
      g,
      source ? 'DC OUTPUT' : k === 'Ammeter' ? 'CURRENT' : 'VOLTAGE',
      5.55,
      1.14,
      -0.2,
      4.41,
      2.29,
    );
    for (let i = 0; i < 10; i++)
      add(
        g,
        new T.BoxGeometry(0.44, 2.4, 0.07),
        0x101418,
        -5.4 + i * 0.8,
        2,
        4,
      );
    for (const s of [-1, 1]) {
      rod(g, 1, 0.24, 0x909191, s * 5.08, 4.5, 2);
      rod(g, 0.84, 0.47, s < 0 ? 0xbd2d1a : 0x121519, s * 5.08, 4.78, 2);
      rod(g, 0.38, 0.032, 0x070707, s * 5.08, 5.023, 2);
    }
    rod(g, 1.25, 1.1, 0xb5bdc2, 4.62, 4.94, -1.4, 0.8);
    rod(g, 1.08, 0.15, 0x3d4348, 4.62, 5.53, -1.4);
    add(g, new T.BoxGeometry(0.14, 0.024, 0.83), 0xefefde, 4.62, 5.62, -1.94);
  }
  return g;
}
// Printed prototyping surface. Coordinates are illustrative, not a fabrication footprint.
function surface(main: T.Group, board: Board) {
  const plate = document.createElement('canvas');
  plate.width = 2016;
  plate.height = 1416;
  const c = plate.getContext('2d')!;
  c.scale(24, 24);
  c.fillStyle = '#123931';
  c.fillRect(0, 0, 84, 59);
  c.strokeStyle = '#a8cab76e';
  c.lineWidth = 0.09;
  c.strokeRect(1, 1, 82, 57);
  const hole = (x: number, y: number, r: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  };
  for (let n = 0; n < 29; n++) {
    const x = 42 + (n - 14) * 2.54;
    for (let j = 0; j < 19; j++) {
      const y = 29.5 + (j - 9) * 2.54;
      hole(x, y, 0.35, '#88988983');
      hole(x, y, 0.22, '#061a17');
    }
    c.textAlign = 'center';
    c.font = '0.82px monospace';
    c.fillStyle = '#adc1b0';
    c.fillText(String(n + 1), x, 5.2);
  }
  c.font = 'bold 1.42px monospace';
  c.fillStyle = '#dae4d5';
  c.fillText('V O L T E R R A   /   E E', 16.5, 3.4);
  c.fillText('REV. 03', 73, 3.4);
  c.font = '1.1px monospace';
  c.fillText('CIRCUIT LAB    •    PROTOTYPE', 16, 56.6);
  c.fillText('2.54 mm', 73, 56.6);
  for (const p of board.parts) {
    c.save();
    c.translate(2 + p.x / 10, 1.5 + p.y / 10);
    c.rotate((p.turn * Math.PI) / 2);
    const meter = ['Source', 'Voltmeter', 'Ammeter'].includes(p.type);
    const [w, h] = meter
      ? [14.8, 8.8]
      : p.type === 'Ground'
        ? [5.5, 5.5]
        : ['Inductor', 'Capacitor', 'Switch'].includes(p.type)
          ? [10, 10]
          : [8, 3.8];
    c.fillStyle = '#102922';
    c.shadowBlur = 29;
    c.shadowColor = 'black';
    c.shadowOffsetY = 21;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.shadowColor = 'transparent';
    c.lineWidth = 0.12;
    c.strokeStyle = '#cde2d3';
    c.strokeRect(-w / 2, -h / 2, w, h);
    c.restore();
  }
  const map = new T.CanvasTexture(plate);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const top = new T.Mesh(
    new T.PlaneGeometry(83.55, 58.55),
    new T.MeshBasicMaterial({ map }),
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.008;
  main.add(top);
}
// Keep the GPU context and reflection map for the lifetime of the canvas.
export function createHardwareView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  // Reflection cards give the leads and enamel recognizable highlights without external textures.
  const strip = document.createElement('canvas');
  strip.width = 256;
  strip.height = 128;
  const ctx = strip.getContext('2d')!;
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = '#363941';
  ctx.fillRect(0, 0, 512, 256);
  for (const [x, y, w, h] of [
    [0, 26, 510, 38],
    [110, 100, 34, 110],
    [330, 67, 105, 80],
    [185, 192, 220, 21],
  ]) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);
  }
  const env = new T.CanvasTexture(strip);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  let lastPosition: T.Vector3 | undefined,
    lastZoom = 1;
  function update(
    board: Board,
    chosen: number,
    whole: boolean,
    meters: Record<number, string>,
    choose: (key: number) => void,
  ) {
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 500);
    const main = new T.Group();
    scene.add(main);
    scene.environment = env;
    scene.environmentIntensity = 1.2;
    scene.add(new T.HemisphereLight(0xf6fcff, 0x998e82, 1.35));
    for (const [x, y, z, c, s] of [
      [-4, 10, 4, 0xfff7e6, 1.5],
      [3, 6, -8, 0xeaeeff, 2.2],
      [5, 1, 2, 0xe8ffbf, 0.55],
    ]) {
      const light = new T.DirectionalLight(c, s);
      light.position.set(x, y, z);
      scene.add(light);
    }
    const coords = (x: number, y: number): XYZ => [
      (x - 400) / 10,
      0.095,
      (y - 280) / 10,
    ];
    if (whole) {
      add(
        main,
        new RoundedBoxGeometry(84, 1.48, 59, 2, 0.68),
        0x082f25,
        0,
        -0.76,
        0,
        0.2,
        0.49,
      );
      surface(main, board);
      for (const x of [-39, 39])
        for (const z of [-26, 26]) {
          rod(main, 1.11, 0.12, 0xbaa775, x, 0, z);
          rod(main, 0.72, 0.14, 0x0c1616, x, 0, z);
        }
      for (const link of board.wires) {
        const pins = route(link, board.parts);
        for (let i = 1; i < pins.length; i++) {
          const a = new T.Vector3(...coords(...pins[i - 1])),
            b = new T.Vector3(...coords(...pins[i]));
          const mid = a.clone().lerp(b, 0.5);
          const path = rod(
            main,
            0.122,
            a.distanceTo(b),
            0xb8f046,
            mid.x,
            mid.y,
            mid.z,
            0.12,
          );
          path.quaternion.setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            b.clone().sub(a).normalize(),
          );
        }
      }
    }
    for (const p of board.parts) {
      if (!whole && p.key !== chosen) continue;
      const model = hardware(p, meters[p.key] || '—'),
        obj = new T.Group();
      obj.add(model);
      main.add(obj);
      obj.userData.part = p.key;
      if (whole) {
        obj.position.set(...coords(p.x, p.y));
        obj.rotation.y = (-p.turn * Math.PI) / 2;
        if (p.type === 'Ground') {
          obj.rotation.y = 0;
          rod(obj, 1.4, 0.075, 0xe5c074);
        } else
          for (const s of [-1, 1]) {
            const gap =
              ({ Capacitor: 1.75, Switch: 3.15 } as Record<string, number>)[
                p.type
              ] || 5.08;
            const meter = ['Ammeter', 'Voltmeter', 'Source'].includes(p.type);
            rod(obj, 0.6, 0.082, 0xe5c074, gap * s, 0, meter ? 2 : 0);
            add(
              obj,
              new T.BoxGeometry(6 - gap, 0.08, 0.245),
              0xb8f046,
              (s * (gap + 6)) / 2,
              0,
              0,
            );
            if (meter) {
              const x = s * gap,
                col = s < 0 ? 0xa9291c : 0x191b1c;
              rod(obj, 0.48, 1.16, col, x, 5.36, 2);
              const lead = [
                [x, 5.65, 2],
                [x, 6.8, 2.4],
                [x * 1.4, 5.8, 4.7],
                [s * 8, 2, 3.4],
                [s * 8, 0, 0],
              ].map((a) => new T.Vector3(...a));
              add(
                obj,
                new T.TubeGeometry(new T.CatmullRomCurve3(lead), 35, 0.18, 10),
                col,
              );
              rod(obj, 0.68, 0.12, 0xd9af5e, s * 8, 0.04, 0);
              add(
                obj,
                new T.BoxGeometry(2, 0.1, 0.23),
                0xb8f046,
                s * 7,
                0.04,
                0,
              );
            }
            if (meter || p.type === 'Switch')
              add(
                obj,
                new T.BoxGeometry(0.26, 0.09, 2.25),
                0xb8f046,
                gap * s,
                0,
                1,
              );
          }
        print(
          main,
          reference(p, board.parts),
          7.3,
          2.35,
          obj.position.x + (p.turn % 2 && p.type !== 'Ground' ? 7.9 : 0),
          0.14,
          obj.position.z + (p.turn % 2 && p.type !== 'Ground' ? 0 : 6.6),
          p.key === chosen ? '#c1ff43' : '#f7fbff',
        );
      }
    }
    const bounds = new T.Box3().setFromObject(main);
    const size = bounds.getSize(new T.Vector3());
    main.position.copy(bounds.getCenter(new T.Vector3())).negate();
    const controls = new OrbitControls(camera, canvas);
    camera.position.set(...((whole ? [15, 85, 63] : [13, 21, 36]) as XYZ));
    if (lastPosition) {
      camera.position.copy(lastPosition);
      camera.zoom = lastZoom;
    }
    controls.enablePan = false;
    controls.minZoom = 0.58;
    controls.maxZoom = whole ? 4 : 2;
    if (whole) controls.maxPolarAngle = 1.45;
    controls.update();
    const draw = () => renderer.render(scene, camera);
    let lastWidth = 0,
      lastHeight = 0;
    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h || (lastWidth === w && lastHeight === h)) return;
      lastWidth = w;
      lastHeight = h;
      const ratio = w / h,
        span = whole
          ? Math.max(97, ratio * 66)
          : Math.max(
              size.x * 1.34,
              ratio *
                Math.max(size.z * 0.67 + size.y * 0.95, size.x * 0.68) *
                1.17,
            );
      Object.assign(camera, {
        left: -span / 2,
        right: span / 2,
        top: span / (2 * ratio),
        bottom: -span / (2 * ratio),
      });
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(whole ? 1.15 : 1.6);
      renderer.setSize(w, h, false);
      draw();
    }
    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    controls.addEventListener('change', draw);
    resize();
    let start = [0, 0];
    canvas.onpointerdown = (e) => (start = [e.clientX, e.clientY]);
    canvas.onpointerup = (e) => {
      if (!whole || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6)
        return;
      const box = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - box.left) / box.width) * 2 - 1,
          1 - ((e.clientY - box.top) / box.height) * 2,
        ),
        camera,
      );
      let node: T.Object3D | null =
        ray.intersectObject(main)[0]?.object || null;
      while (node) {
        if (node.userData.part !== undefined) {
          choose(node.userData.part);
          return;
        }
        node = node.parent;
      }
    };
    return () => {
      obs.disconnect();
      lastPosition = camera.position.clone();
      lastZoom = camera.zoom;
      controls.dispose();
      canvas.onpointerup = canvas.onpointerdown = null;
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.renderLists.dispose();
    };
  }
  return {
    update,
    dispose() {
      env.dispose();
      renderer.resetState();
      renderer.dispose();
    },
  };
}
