import { memo, useEffect, useState, useRef, useMemo } from 'react';
import {
  Undo2,
  Redo2,
  RotateCw,
  Trash2,
  RefreshCcw,
  MousePointer2,
  CircuitBoard,
  Box,
  Scan,
  Plus,
  Minus,
  Activity,
  Maximize2,
  Check,
  TriangleAlert,
  SlidersHorizontal,
  Hand,
  Magnet,
  Orbit,
  Layers3,
} from 'lucide-react';
import { Kind, defaults, kinds, solve } from '../models/circuit';
import {
  Board,
  Placed,
  preset,
  reference,
  reading,
  value,
  displayName,
  units,
  pin,
  Point,
  route,
  names,
  W,
  H,
  descriptions,
} from '../models/board';
import { Btn, Select, Modal, Plot } from './shared';
import { Glyph, SymbolPath } from './Symbols';
import { useSim } from '../models/store';
const posters: Record<Kind, string> = {
  Capacitor: '/hardware/Capacitor.png',
  Inductor: '/hardware/Inductor.png',
  Resistor: '/hardware/Resistor.png',
  Diode: '/hardware/Diode.png',
  Ammeter: '/hardware/Ammeter.png',
  Switch: '/hardware/Switch.png',
  Voltmeter: '/hardware/Voltmeter.png',
  Ground: '/hardware/Ground.png',
  Source: '/hardware/Source.png',
};
const boardCenter: Point = [400, 280];
type ViewProps = {
  board: Board;
  chosen: number;
  whole?: boolean;
  meters: Record<number, string>;
  pick: (n: number) => void;
};
function Hardware({ board, chosen, whole = false, meters, pick }: ViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [fallback, set] = useState(false);
  const view = useRef<ReturnType<
    typeof import('../scene/hardware').createHardwareView
  > | null>(null);
  const item = board.parts.find((p) => p.key === chosen);
  const modelKey = JSON.stringify(
    whole ? [board, chosen] : [chosen, item?.type, item?.value, meters[chosen]],
  );
  useEffect(() => {
    let off = false,
      cleanup: (() => void) | undefined;
    const node = canvas.current;
    if (
      !node?.getContext('webgl2', {
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      })
    ) {
      set(true);
      return;
    }
    import('../scene/hardware')
      .then(({ createHardwareView }) => {
        if (off) return;
        view.current ??= createHardwareView(node);
        cleanup = view.current.update(board, chosen, whole, meters, pick);
        node.dataset.rendered = whole ? 'board' : item?.type;
      })
      .catch(() => set(true));
    return () => {
      off = true;
      cleanup?.();
    };
  }, [modelKey, whole, pick]);
  useEffect(
    () => () => {
      view.current?.dispose();
      view.current = null;
    },
    [],
  );
  if (fallback && whole)
    return (
      <svg
        className="boardmap"
        viewBox="-40 -40 880 640"
        aria-label="Board layout with static part renders"
      >
        <defs>
          <pattern
            id="pads"
            width="25.4"
            height="25.4"
            patternUnits="userSpaceOnUse"
          >
            <circle
              r="3.6"
              cx="12.7"
              cy="12.7"
              fill="#0d1817"
              stroke="#748679"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        <rect x="-20" y="-20" width="840" height="600" rx="12" fill="#123831" />
        <rect width="800" height="560" fill="url(#pads)" />
        {board.wires.map((w, i) => (
          <polyline
            key={i}
            points={route(w, board.parts)
              .map((p) => p.join(','))
              .join(' ')}
            stroke="var(--mint)"
            strokeWidth="3"
            fill="none"
          />
        ))}
        {board.parts.map((p) => (
          <g
            key={p.key}
            transform={`translate(${p.x},${p.y})`}
            role="button"
            aria-label={'Select ' + reference(p, board.parts)}
            onClick={() => pick(p.key)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') pick(p.key);
            }}
          >
            <image
              transform={`rotate(${p.type === 'Ground' ? 0 : p.turn * 90})`}
              x="-91"
              y="-51"
              width="182"
              height="102"
              href={posters[p.type]}
            />
            <text
              textAnchor="middle"
              y={p.turn % 2 && p.type !== 'Ground' ? 95 : 63}
              fill={chosen === p.key ? 'var(--mint)' : 'white'}
            >
              {reference(p, board.parts)} {meters[p.key] || reading(p)}
            </text>
          </g>
        ))}
      </svg>
    );
  if (fallback)
    return (
      <div className="hardware-missing">
        {item ? (
          <img
            alt={item.type + ' representative package'}
            src={posters[item.type]}
          />
        ) : null}
      </div>
    );
  return (
    <canvas
      aria-label={
        whole ? 'Orbit assembled circuit board' : 'Rotate selected part'
      }
      ref={canvas}
    />
  );
}
const snap = (n: number) => Math.round(n / 10) * 10;
const limit = (n: number, max: number) => Math.max(80, Math.min(max - 80, n));
function Lab() {
  const [board, setBoard] = useState<Board>(() => preset(0)),
    [chosen, pick] = useState(1),
    [terminal, start] = useState<number | null>(null);
  const { exp, parts, wires } = board;
  const [history, past] = useState<Board[]>([]),
    [future, later] = useState<Board[]>([]),
    [mode, view] = useState(false),
    [zoom, scale] = useState(1),
    [center, pan] = useState<Point>(boardCenter);
  const [tool, setTool] = useState('select'),
    [cursor, move] = useState<Point>(boardCenter),
    [expand, show] = useState(false),
    [snapTo, magnet] = useState(true);
  const svg = useRef<SVGSVGElement>(null),
    next = useRef(10);
  const drag = useRef<{
    key: number;
    from: Point;
    before: Board;
    pan: Point;
  } | null>(null);
  const selected = parts.find((p) => p.key === chosen);
  const running = useSim((s) => s.running);
  function commit(after: Board, before = board) {
    past((h) => [...h.slice(-39), before]);
    later([]);
    setBoard(after);
    start(null);
  }
  function undo(reverse = false) {
    const src = reverse ? future : history;
    if (!src.length) return;
    const target = src[src.length - 1];
    (reverse ? later : past)(src.slice(0, -1));
    (reverse ? past : later)((h) => [...h, board]);
    setBoard(target);
    start(null);
    if (!target.parts.some((p) => p.key === chosen))
      pick(target.parts[0]?.key ?? -1);
  }
  function resetView() {
    pan(boardCenter);
    scale(1);
  }
  function replace(id: number) {
    commit(preset(id));
    pick(1);
    resetView();
    view(false);
    setTool('select');
  }
  function add(type: Kind, where?: Point) {
    const key = next.current++;
    let [x, y] = where || center;
    if (!where) {
      const free = (a: number, b: number) =>
        parts.every((p) => Math.hypot(p.x - a, p.y - b) > 135);
      if (!free(x, y))
        outer: for (let v = 120; v <= 460; v += 100)
          for (let u = 100; u <= 700; u += 100)
            if (free(u, v)) {
              x = u;
              y = v;
              break outer;
            }
    }
    const part = {
      x: limit(snap(x), W),
      y: limit(snap(y), H),
      type,
      key,
      turn: ['Source', 'Ammeter', 'Voltmeter', 'Ground'].includes(type) ? 1 : 0,
      value: defaults[kinds.indexOf(type)],
    };
    commit({ ...board, parts: [...parts, part] });
    pick(key);
    view(false);
    setTool('select');
  }
  function edit(patch: Partial<Placed>) {
    commit({
      ...board,
      parts: parts.map((p) => (p === selected ? { ...p, ...patch } : p)),
    });
  }
  function remove() {
    commit({
      exp,
      parts: parts.filter((p) => p.key !== chosen),
      wires: wires.filter((w) => w.every((v) => Math.floor(v / 2) !== chosen)),
    });
    pick(parts.find((p) => p.key !== chosen)?.key ?? -1);
  }
  function connect(t: number, at: Point) {
    if (terminal === null) {
      start(t);
      move(at);
      return;
    }
    if (
      Math.floor(terminal / 2) !== Math.floor(t / 2) &&
      !wires.some((w) => w.includes(t) && w.includes(terminal))
    )
      commit({ exp, parts, wires: [...wires, [terminal, t]] });
    start(null);
  }
  function point(e: { clientX: number; clientY: number }): Point {
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return [q.x, q.y];
  }
  function begin(e: React.PointerEvent, key: number) {
    if (terminal !== null) {
      start(null);
      return;
    }
    if (e.button !== 0) return;
    e.stopPropagation();
    if (key >= 0) pick(key);
    if (tool === 'hand' || key === -1) key = -1;
    drag.current = { key, from: point(e), before: board, pan: center };
    svg.current!.setPointerCapture(e.pointerId);
  }
  function shift(e: React.PointerEvent) {
    const d = drag.current;
    if (terminal !== null) move(point(e));
    if (!d) return;
    const [x, y] = point(e),
      dx = x - d.from[0],
      dy = y - d.from[1];
    if (d.key === -1) {
      pan([
        Math.max(0, Math.min(W, center[0] - dx)),
        Math.max(0, Math.min(H, center[1] - dy)),
      ]);
      return;
    }
    const coord = (a: number) => (snapTo ? snap(a) : a);
    setBoard({
      ...d.before,
      parts: d.before.parts.map((p) =>
        p.key !== d.key
          ? p
          : {
              ...p,
              x: limit(coord(p.x + dx), W),
              y: limit(coord(p.y + dy), H),
            },
      ),
    });
  }
  function end() {
    const d = drag.current;
    drag.current = null;
    if (d && d.key !== -1 && d.before !== board) commit(board, d.before);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.target as HTMLElement).matches('input,textarea,select')) return;
      if (e.key === 'Escape') {
        start(null);
        show(false);
        setTool('select');
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        undo(e.shiftKey);
      }
      if (selected && e.key === 'Delete') remove();
      if (
        selected &&
        e.key.toLowerCase() === 'r' &&
        !e.metaKey &&
        !e.ctrlKey &&
        selected.type !== 'Ground'
      )
        edit({ turn: (selected.turn + 1) % 4 });
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const { result, error, meters } = useMemo(() => {
    const meters: Record<number, string> = {};
    try {
      const result = solve(parts, wires);
      for (const p of result.rows)
        if (p.type === 'Ammeter' || p.type === 'Voltmeter')
          meters[p.key] =
            p.type === 'Ammeter' ? value(p.i, 'A') : value(p.v, 'V');
      return { result, meters, error: '' };
    } catch (e) {
      return { meters, result: undefined, error: (e as Error).message };
    }
  }, [board]);
  const ins = result?.rows.find((r) => r.key === chosen),
    source = result?.rows.find((r) => r.type === 'Source');
  const props = { board, chosen, meters, pick };
  const activePart =
    terminal !== null && parts.find((p) => p.key === Math.floor(terminal / 2));
  const term = activePart ? pin(activePart, terminal! % 2) : null;
  const transient = result?.transient;
  const box = [
    center[0] - W / 2 / zoom,
    center[1] - H / 2 / zoom,
    W / zoom,
    H / zoom,
  ].join(' ');
  return (
    <div className="eda">
      <section className="library glass">
        <h3>
          <Layers3 />
          Components
        </h3>
        <div className="partlist">
          {kinds.map((k) => (
            <button
              className="palette"
              key={k}
              title={'Add ' + k}
              aria-label={'Add ' + k}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', k)}
              onClick={() => add(k)}
            >
              <Glyph kind={k} />
              <span>{displayName(k)}</span>
              <Plus size={14} />
            </button>
          ))}
        </div>
        <small>
          <MousePointer2 size={14} /> Drag or click to add
        </small>
      </section>
      <section className="bench glass">
        <div className="benchhead">
          <Select
            label="Experiment"
            value={names[exp]}
            options={names}
            change={(s) => replace(names.indexOf(s))}
          />
          <div className="segment">
            {['Schematic', '3D Board'].map((s, i) => (
              <button
                key={s}
                className={mode === !!i ? 'selected' : ''}
                onClick={() => {
                  start(null);
                  view(!!i);
                }}
              >
                {i ? <Box /> : <CircuitBoard />}
                {s}
              </button>
            ))}
          </div>
          <div className="buttons">
            <Btn name="Reset experiment" click={() => replace(exp)}>
              <RefreshCcw />
            </Btn>
            <Btn
              name="Clear board"
              click={() => {
                commit({ exp, parts: [], wires: [] });
                pick(-1);
                view(false);
              }}
            >
              <Trash2 />
            </Btn>
          </div>
        </div>
        <div
          className={
            'draft ' +
            (mode ? 'physical' : '') +
            (terminal !== null ? ' wiring' : '')
          }
        >
          {mode ? (
            <Hardware {...props} whole />
          ) : (
            <>
              <div className="toolstrip">
                <Btn
                  name="Select and move"
                  active={tool === 'select'}
                  click={() => setTool('select')}
                >
                  <MousePointer2 />
                </Btn>
                <Btn
                  name="Pan board"
                  active={tool === 'hand'}
                  click={() => setTool('hand')}
                >
                  <Hand />
                </Btn>
                <Btn
                  name="Snap to grid"
                  active={snapTo}
                  click={() => magnet(!snapTo)}
                >
                  <Magnet />
                </Btn>
                <em />
                <button
                  title="Undo"
                  aria-label="Undo"
                  disabled={!history.length}
                  onClick={() => undo()}
                >
                  <Undo2 />
                </button>
                <button
                  title="Redo"
                  aria-label="Redo"
                  disabled={!future.length}
                  onClick={() => undo(true)}
                >
                  <Redo2 />
                </button>
              </div>
              <svg
                className="drawing"
                viewBox={box}
                ref={svg}
                role="group"
                aria-label="Schematic workspace"
                style={{
                  cursor:
                    tool === 'hand'
                      ? 'grab'
                      : terminal !== null
                        ? 'crosshair'
                        : 'default',
                }}
                onPointerDown={(e) => begin(e, -1)}
                onPointerMove={shift}
                onPointerUp={end}
                onPointerCancel={end}
                onWheel={(e) =>
                  scale((z) =>
                    Math.max(
                      0.5,
                      Math.min(2.5, z * (e.deltaY > 0 ? 0.92 : 1.08)),
                    ),
                  )
                }
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const k = e.dataTransfer.getData('text/plain') as Kind;
                  if (kinds.includes(k)) add(k, point(e));
                }}
              >
                <defs>
                  <pattern
                    id="draftGrid"
                    width="20"
                    height="20"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle
                      r="1.1"
                      cx="10"
                      cy="10"
                      fill="#8e9b94"
                      opacity=".34"
                    />
                  </pattern>
                  <pattern
                    id="cross"
                    width="100"
                    height="100"
                    patternUnits="userSpaceOnUse"
                  >
                    <path d="M6 10H14M10 6V14" stroke="#83917b" opacity=".38" />
                  </pattern>
                </defs>
                <rect
                  x={-2000}
                  y={-2000}
                  width={5000}
                  height={5000}
                  fill="url(#draftGrid)"
                />
                <rect
                  x={-2000}
                  y={-2000}
                  width={5000}
                  height={5000}
                  fill="url(#cross)"
                />
                {wires.map((w, i) => {
                  const points = route(w, parts)
                    .map((a) => a.join(','))
                    .join(' ');
                  const r =
                    result?.rows.find((r) => r.key === Math.floor(w[0] / 2)) ||
                    result?.rows.find((r) => r.key === Math.floor(w[1] / 2));
                  const reverse =
                    r &&
                    (w[0] >> 1 === r.key ? 1 : -1) *
                      (w.find((n) => n >> 1 === r.key)! % 2 ? 1 : -1) *
                      r.i <
                      0;
                  const live = r && Math.abs(r.i) > 1e-9;
                  return (
                    <g
                      key={i}
                      className={'conductor ' + (result ? 'valid' : 'invalid')}
                      onClick={() =>
                        commit({
                          exp,
                          parts,
                          wires: wires.filter((_, j) => i !== j),
                        })
                      }
                    >
                      <title>Click to disconnect wire</title>
                      <polyline points={points} className="hit" />
                      <polyline points={points} className="trace" />
                      {running && live && (
                        <polyline
                          points={points}
                          className="charge"
                          style={{
                            animationDirection: reverse ? 'reverse' : 'normal',
                          }}
                        />
                      )}
                    </g>
                  );
                })}
                {term && (
                  <path
                    d={'M' + term + ' H' + cursor[0] + ' V' + cursor[1]}
                    stroke="var(--mint)"
                    fill="none"
                    strokeWidth="2"
                    strokeDasharray="7 5"
                    pointerEvents="none"
                  />
                )}
                {parts.map((p) => {
                  const { key, type, turn, x, y } = p,
                    vertical = turn % 2 === 1,
                    ground = type === 'Ground',
                    chosenPart = key === chosen;
                  const vx = ground ? 0 : vertical ? (x < W / 2 ? -42 : 42) : 0;
                  return (
                    <g
                      className={'part-symbol ' + (chosenPart ? 'focus' : '')}
                      key={key}
                      transform={'translate(' + x + ' ' + y + ')'}
                    >
                      <g
                        className="grip"
                        role="button"
                        aria-label={'Select ' + reference(p, parts)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') pick(key);
                        }}
                        onPointerDown={(e) => begin(e, key)}
                      >
                        <title>
                          {displayName(type)} · {reading(p)}
                        </title>
                        <rect
                          x={ground ? -34 : vertical ? -36 : -56}
                          y={ground ? 3 : vertical ? -54 : -31}
                          width={ground ? 68 : vertical ? 72 : 112}
                          height={ground ? 52 : vertical ? 108 : 62}
                          fill="transparent"
                          rx="5"
                        />
                        <g
                          transform={ground ? '' : 'rotate(' + turn * 90 + ')'}
                        >
                          <SymbolPath kind={type} closed={!!p.value} />
                        </g>
                        {meters[key] !== undefined ||
                        ['Ammeter', 'Voltmeter'].includes(type) ? (
                          <text textAnchor="middle" y={8} fontSize={23}>
                            {type[0]}
                          </text>
                        ) : null}
                        <g
                          transform={
                            'translate(' +
                            vx +
                            ' ' +
                            (ground ? 78 : vertical ? -4 : -50) +
                            ')'
                          }
                          textAnchor={
                            vx === 0 ? 'middle' : vx > 0 ? 'start' : 'end'
                          }
                        >
                          <text className="partname">
                            {reference(p, parts)}
                          </text>
                          {!ground && (
                            <text className="partvalue" y={vertical ? 24 : 106}>
                              {meters[key] || reading(p)}
                            </text>
                          )}
                        </g>
                      </g>
                      {(ground ? [0] : [0, 1]).map((b) => {
                        const [px, py] = pin(p, b),
                          id = 2 * key + b;
                        return (
                          <g
                            key={id}
                            role="button"
                            tabIndex={0}
                            aria-label={
                              reference(p, parts) +
                              ' terminal ' +
                              (b ? 'B' : 'A')
                            }
                            transform={
                              'translate(' + (px - x) + ' ' + (py - y) + ')'
                            }
                            className={
                              'terminal ' + (terminal === id ? 'linking' : '')
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') connect(id, [px, py]);
                            }}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => connect(id, [px, py])}
                          >
                            <circle r={15} fill="transparent" />
                            <circle
                              className={
                                wires.some((w) => w.includes(id))
                                  ? 'joined'
                                  : 'openpin'
                              }
                              r={5.2}
                            />
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
              <div className="zoomstrip">
                <Btn
                  name="Zoom out"
                  click={() => scale((z) => Math.max(0.5, z - 0.2))}
                >
                  <Minus />
                </Btn>
                <button onClick={resetView}>{Math.round(zoom * 100)}%</button>
                <Btn
                  name="Zoom in"
                  click={() => scale((z) => Math.min(2.5, z + 0.2))}
                >
                  <Plus />
                </Btn>
                <em />
                <Btn name="Fit circuit" click={resetView}>
                  <Scan />
                </Btn>
              </div>
            </>
          )}
          <small className="hint">
            <span className="static-label">
              Fixed view · Enable WebGL 2 to orbit
            </span>
            <span>
              {mode
                ? 'Drag to orbit · Scroll to zoom'
                : terminal !== null
                  ? 'Choose the second terminal · Esc cancels'
                  : 'Click two terminals to wire'}
            </span>
          </small>
        </div>
        <div className="results">
          <div className="row">
            <h3>
              <Activity />
              DC operating point
            </h3>
            <small className={result ? 'good' : 'bad'}>
              {result ? <Check /> : <TriangleAlert />}
              {result ? 'Solved' : 'Check circuit'}
            </small>
          </div>
          {error ? (
            <p>{error}</p>
          ) : (
            <div className="readings">
              {Object.entries({
                Supply: source ? value(source.v, 'V') : '—',
                Current: source ? value(-source.i, 'A') : '—',
                Power: source ? value(-source.power, 'W') : '—',
                'Equivalent R': result?.resistance
                  ? value(result.resistance, 'Ω')
                  : '—',
              }).map(([name, v]) => (
                <div key={name}>
                  <small>{name}</small>
                  <b>{v}</b>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <aside className="inspector glass scroll">
        <h3>
          <SlidersHorizontal />
          Inspector
        </h3>
        {selected ? (
          <>
            <div className="parttitle">
              <div>
                <strong>{displayName(selected.type)}</strong>
                <small>{descriptions[selected.type]}</small>
              </div>
              <b>{reference(selected, parts)}</b>
            </div>
            <div className="preview">
              <Hardware {...props} />
              <button
                aria-label="Inspect 3D package"
                title="Inspect 3D package"
                onClick={() => show(true)}
              >
                <Maximize2 size={15} />
              </button>
              <small>
                <Orbit size={14} /> 360°
              </small>
            </div>
            {units[selected.type] && (
              <label className="partfield">
                {
                  {
                    Source: 'Voltage',
                    Resistor: 'Resistance',
                    Inductor: 'Inductance',
                    Capacitor: 'Capacitance',
                  }[
                    selected.type as
                      'Source' | 'Resistor' | 'Inductor' | 'Capacitor'
                  ]
                }
                <div>
                  <input
                    type="number"
                    step="any"
                    aria-label="Component value"
                    value={selected.value}
                    onChange={(e) => edit({ value: +e.target.value })}
                  />
                  <b>{units[selected.type]}</b>
                </div>
              </label>
            )}
            {selected.type === 'Switch' && (
              <button
                className="primary"
                onClick={() => edit({ value: selected.value ? 0 : 1 })}
              >
                {selected.value ? 'Open' : 'Close'} switch
              </button>
            )}
            <div className="modify">
              {selected.type !== 'Ground' && (
                <button onClick={() => edit({ turn: (selected.turn + 1) % 4 })}>
                  <RotateCw />
                  Rotate
                </button>
              )}
              <button onClick={remove}>
                <Trash2 />
                Remove
              </button>
            </div>
            {ins && (
              <section className="measurements">
                <strong>Measurements</strong>
                {Object.entries({
                  Voltage: value(ins.v, 'V'),
                  Current: value(ins.i, 'A'),
                  Power: value(ins.power, 'W'),
                  Nodes: [ins.a, ins.b]
                    .map((i) => (i < 0 ? 'GND' : 'N' + i))
                    .join(' → '),
                }).map(([k, v]) => (
                  <div className="row" key={k}>
                    {k}
                    <b>{v}</b>
                  </div>
                ))}
              </section>
            )}
          </>
        ) : (
          <p>
            Choose a component to review its package and electrical parameters.
          </p>
        )}
        {transient && (
          <section className="curve">
            <strong>Step response · {transient.unit}</strong>
            <Plot
              data={[transient.series]}
              precision={4}
              x={(i) => value((i * transient.tau) / 20, 's')}
            />
          </section>
        )}
        {result && (
          <details className="net">
            <summary>Node voltages</summary>
            {result.voltages.map((v, i) => (
              <div key={i} className="row">
                N{i}
                <b>{value(v, 'V')}</b>
              </div>
            ))}
            <div className="row">
              GND<b>0 V</b>
            </div>
          </details>
        )}
      </aside>
      {expand && selected && (
        <Modal
          title={
            displayName(selected.type) + ' · ' + reference(selected, parts)
          }
          close={() => show(false)}
        >
          <div className="preview big">
            <Hardware {...props} />
          </div>
          <p>
            {descriptions[selected.type]} · Drag to orbit with WebGL 2 enabled.
            Package geometry is illustrative and independent of electrical
            ratings.
          </p>
          <small>
            {['Resistor', 'Diode', 'Capacitor', 'Switch'].includes(
              selected.type,
            ) ? (
              <>
                Adapted from{' '}
                <a
                  target="_blank"
                  rel="noreferrer"
                  href="https://gitlab.com/kicad/libraries/kicad-packages3D"
                >
                  KiCad StepUp STEP geometry
                </a>
                , 2017–2018 ·{' '}
                <a
                  href="https://creativecommons.org/licenses/by-sa/4.0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY-SA 4.0
                </a>{' '}
                · Tessellated and recolored.
              </>
            ) : (
              'Original illustrative instrument or component model.'
            )}
          </small>
        </Modal>
      )}
    </div>
  );
}
export default memo(Lab);
