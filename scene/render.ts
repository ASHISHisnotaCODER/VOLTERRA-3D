import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Labs } from './labs';
import { sim } from '../models/store';
import { grid, motor, vehicle } from '../models/physics';
export type Options = {
  mode: string;
  cut: boolean;
  explode: boolean;
  quality: string;
  motion: boolean;
  top: boolean;
  demo: boolean;
  labels: boolean;
  selected: string;
};
export function mount(
  canvas: HTMLCanvasElement,
  o: Options,
  get: () => Options,
  choose: (v: string) => void,
  labels: (names: string[]) => void,
) {
  const web = new T.WebGLRenderer({
    canvas,
    antialias: o.quality !== 'Low',
    preserveDrawingBuffer: true,
  });
  const gl = web.getContext() as WebGL2RenderingContext,
    ext = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    !!ext &&
    /swiftshader|llvmpipe|software/i.test(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    );
  const simple = o.quality === 'Low' || (o.quality === 'Adaptive' && software);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-16, 16, 9, -9, 0.1, 196);
  const lab = new Labs(),
    city = o.mode === 'city',
    yard = o.mode === 'yard',
    ev = o.mode === 'ev';
  if (city) lab.city();
  else if (yard) lab.yard(o.cut);
  else if (ev) lab.vehicle(o.cut);
  else lab.machine(o.cut, o.explode, o.mode === 'tx');
  if (simple) {
    const built = new Map<T.Material, T.Material>();
    lab.root.traverse((obj) => {
      if (
        obj instanceof T.Mesh &&
        obj.material instanceof T.MeshStandardMaterial
      ) {
        const mat = obj.material;
        if (!built.has(mat))
          built.set(
            mat,
            new T.MeshLambertMaterial({
              color: mat.color,
              transparent: mat.transparent,
              opacity: mat.opacity,
              depthWrite: mat.depthWrite,
            }),
          );
        obj.material = built.get(mat);
        obj.receiveShadow = false;
      }
    });
  }
  scene.add(lab.root);
  const names = [...lab.anchors.keys()];
  labels(names);
  const plate = document.createElement('canvas');
  plate.width = plate.height = 1024;
  const ctx = plate.getContext('2d')!;
  ctx.fillStyle = '#15191a';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1024; i += 64) {
    ctx.fillStyle = i % 256 ? '#242829' : '#2c3131';
    ctx.fillRect(i, 0, 2, 1024);
    ctx.fillRect(0, i, 1024, 2);
    for (let j = 0; j < 1024; j += 64) {
      ctx.fillStyle = '#606754';
      ctx.fillRect(i, j, 3, 3);
      if (i % 256 === 0 && j % 256 === 0) {
        ctx.fillRect(i - 8, j, 18, 2);
        ctx.fillRect(i, j - 8, 2, 18);
      }
    }
  }
  if (city) {
    for (let index = 0; index < 19; index++) {
      const u = (index * 133) % 925,
        v = (index * 239) % 948;
      ctx.strokeStyle = '#2b3130';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(u, v, 48 + (index % 7) * 8, 31 + (index % 4) * 13);
      ctx.fillStyle = '#1b2021';
      ctx.fillRect(u + 5, v + 5, 38 + (index % 7) * 8, 21 + (index % 4) * 13);
      ctx.fillStyle = '#3d4542';
      ctx.fillRect(u, v, 3, 3);
    }
    for (const x of [135, 736]) {
      ctx.fillStyle = '#191e1d';
      ctx.fillRect(x, 0, 27, 1024);
      ctx.fillRect(0, x, 1024, 27);
      for (const i of [0, 27]) {
        ctx.fillStyle = '#333a39';
        ctx.fillRect(x + i, 0, 1, 1024);
        ctx.fillRect(0, x + i, 1024, 1);
      }
      for (let i = 0; i < 1024; i += 24) {
        ctx.fillStyle = '#3a4141';
        ctx.fillRect(x + 13, i, 1, 11);
        ctx.fillRect(i, x + 13, 11, 1);
      }
    }
  }
  const tex = new T.CanvasTexture(plate);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = 4;
  const ground = new T.Mesh(
    new T.PlaneGeometry(200, 200),
    simple
      ? new T.MeshLambertMaterial({ map: tex })
      : new T.MeshStandardMaterial({ map: tex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.rotation.z = -0.6;
  ground.position.y = city || yard ? -0.51 : -1.21;
  ground.receiveShadow = true;
  scene.add(ground);
  const sun = new T.DirectionalLight(0xfffaff, 2.25);
  sun.position.set(-12, 23, 6);
  scene.add(sun);
  web.shadowMap.enabled = o.quality !== 'Low';
  web.shadowMap.type = simple ? T.BasicShadowMap : T.PCFShadowMap;
  web.shadowMap.autoUpdate = false;
  web.shadowMap.needsUpdate = true;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(
    o.quality === 'Ultra' ? 4096 : o.quality === 'Adaptive' ? 1024 : 2048,
  );
  Object.assign(sun.shadow.camera, {
    left: -17,
    right: 17,
    top: 17,
    bottom: -17,
    near: 0.5,
    far: 66,
  });
  sun.shadow.normalBias = 0.021;
  sun.shadow.bias = -0.00013;
  sun.shadow.radius = 3;
  const sky = new T.HemisphereLight(0xf1f3f1, 0x829087, 1.42);
  scene.add(sky);
  const rim = new T.DirectionalLight(0xd6e0e3, 1.12);
  rim.position.set(5, 7, -10);
  scene.add(rim);
  const light = new T.PointLight(0xb4fe26, 16, 6);
  light.position.set(0, 1, 2);
  scene.add(light);
  const controls = new OrbitControls(cam, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minZoom = 0.55;
  controls.maxZoom = 4.8;
  controls.zoomSpeed = 0.89;
  const aim = new T.Vector3(0, city ? 0.39 : yard ? 1 : 1.62, 0);
  let zoom = 1,
    top = o.top,
    intro = software || !o.motion || sessionStorage.getItem('fly') ? 1 : 0;
  sessionStorage.setItem('fly', '1');
  function home() {
    controls.target.copy(aim);
    cam.position
      .copy(aim)
      .add(new T.Vector3(0, top ? 40 : city ? 23 : 20, top ? 0.01 : 32));
    zoom = cam.zoom = 1;
    cam.updateProjectionMatrix();
    controls.update();
  }
  home();
  let w = 1,
    h = 1;
  let ratio = simple
    ? 1
    : { Low: 1, Medium: 1.25, High: 1.65, Ultra: 2 }[o.quality] || 1.15;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const dock =
      canvas.closest('.dashboard') &&
      !canvas.closest('.expanded') &&
      window.innerWidth > 960
        ? Math.min(360, Math.max(260, window.innerWidth * 0.21)) + 32
        : 0;
    const span = Math.max(
      city ? (30 * w) / Math.max(1, w - dock) : yard ? 22 : ev ? 16 : 18,
      ((city ? 19.6 : yard ? 13 : 12) * w) / h,
    );
    cam.left = (-span / 2) * (1 + dock / w);
    cam.right = (span / 2) * (1 - dock / w);
    cam.top = ((span / 2) * h) / w;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    web.setPixelRatio(ratio);
    web.setSize(w, h, false);
  }
  const obs = new ResizeObserver(resize);
  obs.observe(canvas);
  resize();
  let down = [0, 0],
    hover = '',
    frame = 0,
    last = 0,
    t0 = performance.now(),
    frames = 0;
  const ray = new T.Raycaster();
  const hit = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / w - 1,
        1 - ((e.clientY - rect.top) * 2) / h,
      ),
      cam,
    );
    for (const hit of ray.intersectObjects(lab.root.children, true)) {
      let obj: T.Object3D | null = hit.object;
      while (obj) {
        if (obj.userData.asset) return obj.name;
        obj = obj.parent;
      }
    }
    return '';
  };
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
    intro = 1;
  };
  canvas.onpointermove = (e) => {
    if (!e.buttons) {
      hover = hit(e);
      canvas.style.cursor = hover ? 'pointer' : 'grab';
    }
  };
  canvas.onpointerleave = () => (hover = '');
  canvas.onpointerup = (e) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5)
      choose(hit(e));
  };
  controls.addEventListener('start', () => {
    zoom = cam.zoom;
  });
  canvas.onwheel = () => {
    zoom = cam.zoom;
  };
  const hl = new T.BoxHelper(lab.root, 0x32fbd4);
  scene.add(hl);
  hl.visible = false;
  let fence: WebGLSync | null = null;
  let prevTime = sim().p.t,
    flow = prevTime;
  const point = new T.Vector3();
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    if (
      now - last < (simple ? 110 : o.quality === 'High' ? 16 : 22) ||
      !w ||
      !h
    )
      return;
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (++frames === 10 && o.quality === 'Adaptive' && now - t0 > 600) {
      ratio = 1;
      resize();
    }
    const opts = get(),
      p = sim().p,
      g = grid(p);
    if (!sim().running || Math.abs(flow - p.t) > 2 * sim().rate) flow = p.t;
    else flow = Math.min(p.t, flow + dt * sim().rate);
    const delta = Math.max(0, flow - prevTime);
    prevTime = flow;
    if (top !== opts.top) {
      top = opts.top;
      home();
    }
    if (intro < 1) {
      intro = Math.min(1, intro + Math.max(dt, (now - t0) / 1100));
      const k = (1 - intro) ** 3;
      cam.position.x = -19 * k;
      cam.position.y = aim.y + (city ? 23 : 20) - 10 * k;
      cam.zoom = 1 + k * 0.85;
      cam.updateProjectionMatrix();
    } else if (Math.abs(cam.zoom - zoom) > 0.001) {
      cam.zoom += (zoom - cam.zoom) * 0.18;
      cam.updateProjectionMatrix();
    }
    controls.autoRotate = opts.demo && opts.motion && sim().running;
    controls.autoRotateSpeed = 1.6;
    controls.update(dt);
    if (lab.breakerArm)
      lab.breakerArm.rotation.x +=
        ((p.breaker ? 0 : -1.3) - lab.breakerArm.rotation.x) * 0.2;
    if (lab.isolatorArm)
      lab.isolatorArm.rotation.x +=
        ((p.isolator ? 0 : -1.3) - lab.isolatorArm.rotation.x) * 0.2;
    if (lab.field) {
      lab.field.visible =
        p.machine !== 'DC motor' && p.machine !== 'Brushless DC';
      if (opts.motion) lab.field.rotation.z -= delta * motor(p).ns * 0.002;
    }
    if (opts.motion)
      for (const obj of lab.rotors)
        obj.rotation.z -=
          delta *
          (city
            ? g.wind
              ? p.wind * 0.105
              : 0
            : ev
              ? p.speed * 0.08
              : motor(p).rpm * 0.002);
    lab.glides.forEach(({ object, line, beads, id }) => {
      const reverse =
        id === 'motor'
          ? vehicle(p).regen > 0
          : id === 'Battery Storage' && g.batt < 0;
      object.visible = ev
        ? id === 'charging'
          ? !!vehicle(p).time
          : !p.charge && !!(p.gas || p.brake)
        : !!g.volts &&
          !!(
            {
              'Wind Farm': g.wind,
              'Solar Farm': g.solar,
              'Thermal Plant': g.thermal,
              'Battery Storage': g.batt,
              Residential: p.housing,
              Industrial: p.industry,
              'EV Charging': p.evLoad,
            }[id] ?? 1
          );
      if (object.visible)
        beads.forEach((bead, i) => {
          const a = (i / beads.length + (opts.motion ? flow * 0.19 : 0)) % 1;
          bead.position.copy(line.getPoint(reverse ? 1 - a : a));
          bead.position.y += 0.07;
          bead.scale.set(0.87, 0.87, 2.6);
          bead.lookAt(
            line
              .getPoint(Math.min(1, (reverse ? 1 - a : a) + 0.02))
              .add(new T.Vector3(0, 0.07, 0)),
          );
        });
    });
    light.color.set(p.fault ? 0xff2116 : 0xb4fe26);
    light.intensity = p.fault ? 48 : g.volts ? 13 : 0;
    sun.intensity = city ? 2.25 * (0.14 + 0.86 * g.day) : 2.25;
    const target =
      hover ||
      opts.selected ||
      (p.fault ? (yard ? 'Breaker' : 'Substation') : '');
    const obj = target ? lab.root.getObjectByName(target) : null;
    hl.visible = !!obj;
    if (obj) {
      hl.setFromObject(obj);
      hl.material.color.set(p.fault ? 0xff5252 : 0xceff5f);
    }
    web.render(scene, cam);
    if (frames % 10 === 0)
      canvas.dataset.measuredFps = ((frames * 1000) / (now - t0)).toFixed(1);
    if (software) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
    const layer = canvas.nextElementSibling;
    const used: { x: number; y: number; r: number }[] = [];
    if (layer && opts.labels)
      names.forEach((name, i) => {
        const el = layer.children[i] as HTMLElement;
        if (!el) return;
        point.copy(lab.anchors.get(name)!).project(cam);
        const x = ((point.x + 1) * w) / 2,
          baseY = ((1 - point.y) * h) / 2;
        let y = baseY;
        const r = el.offsetWidth / 2 + 2;
        if (!city) {
          for (const dy of [0, -24, 24, -48, 48, -72, 72]) {
            y = baseY + dy;
            if (
              y > 15 &&
              y < h - 50 &&
              !used.some(
                (a) => Math.abs(a.y - y) < 23 && Math.abs(a.x - x) < a.r + r,
              )
            )
              break;
          }
          used.push({ x, y, r });
        }
        // Keep the full city label inside the view while its anchor is visible.
        const labelX = city ? Math.max(r, Math.min(x, w - r)) : x;
        el.style.transform =
          'translate(' + labelX + 'px,' + y + 'px) translate(-50%,0)';
        el.style.visibility =
          x < 28 || x > w - 28 || y < 0 || y > h - 23 ? 'hidden' : 'visible';
      });
  }
  frame = requestAnimationFrame(loop);
  return {
    action: (key: string) => {
      const id = 'volterra-camera-' + o.mode;
      if (key === 'home') home();
      if (key === 'plus' || key === 'minus')
        zoom = Math.min(
          4,
          Math.max(0.58, zoom * (key === 'plus' ? 1.23 : 1 / 1.23)),
        );
      if (key === 'save')
        localStorage.setItem(
          id,
          JSON.stringify([
            cam.position.toArray(),
            controls.target.toArray(),
            cam.zoom,
          ]),
        );
      if (key === 'recall' && localStorage.getItem(id)) {
        const [pos, t, z] = JSON.parse(localStorage.getItem(id)!);
        cam.position.fromArray(pos);
        controls.target.fromArray(t);
        zoom = z;
      }
      if (key === 'capture') {
        web.render(scene, cam);
        const a = document.createElement('a');
        a.download = 'Volterra.png';
        a.href = canvas.toDataURL();
        a.click();
      }
    },
    dispose: () => {
      if (fence) gl.deleteSync(fence);
      cancelAnimationFrame(frame);
      obs.disconnect();
      controls.dispose();
      scene.traverse((m) => {
        if (m instanceof T.Mesh || m instanceof T.Line) {
          m.geometry.dispose();
          m.material.dispose();
          if (m instanceof T.InstancedMesh) m.dispose();
        }
      });
      sun.shadow.dispose();
      tex.dispose();
      web.dispose();
    },
  };
}
