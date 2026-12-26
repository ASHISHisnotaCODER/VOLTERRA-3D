import { useId, useState, ReactNode } from 'react';
import { useSim, stamp, fmt, sim, Sample } from '../models/store';
import { Params } from '../models/physics';
import { ChevronDown, X } from 'lucide-react';
export function Btn({
  name,
  children,
  click,
  active = false,
  cls = '',
}: {
  name: string;
  children: ReactNode;
  click: () => void;
  active?: boolean;
  cls?: string;
}) {
  return (
    <button
      title={name}
      aria-label={name}
      className={'icon ' + cls + (active ? ' active' : '')}
      onClick={click}
    >
      {children}
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="panel modal"
      >
        <div className="row">
          <h2>{title}</h2>
          <Btn name="Close" click={close}>
            <X />
          </Btn>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Select({
  value,
  options,
  change,
  label = 'Choose option',
}: {
  value: string;
  options: string[];
  change: (s: string) => void;
  label?: string;
}) {
  return (
    <span className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <ChevronDown size={13} />
    </span>
  );
}
export type Field = [keyof Params, string, number, number, string?, number?];
export function Range({
  name,
  value,
  min,
  max,
  unit = '',
  step = 1,
  change,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  step?: number;
  change: (v: number) => void;
}) {
  return (
    <label className="range">
      <span className="row">
        {name}
        <b>
          {Number(value.toFixed(3))} {unit}
        </b>
      </span>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => change(+e.target.value)}
        style={{
          background:
            'linear-gradient(90deg,var(--mint) ' +
            ((value - min) * 100) / (max - min) +
            '%,#383d3e 0)',
        }}
      />
    </label>
  );
}
export function Fields({ list }: { list: Field[] }) {
  const p = useSim((s) => s.p);
  return list.map(([key, name, min, max, unit, step]) => (
    <Range
      key={key}
      {...{ name, min, max, unit, step }}
      value={Number(p[key])}
      change={(v) => sim().set({ [key]: v })}
    />
  ));
}
export function Values({
  data,
}: {
  data: Record<string, string | number | undefined>;
}) {
  return (
    <div className="values">
      {Object.entries(data).map(([k, v]) => (
        <div className="row" key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}
export const mint = '#bcfa45',
  blue = '#86bdff',
  gold = '#ffb942',
  purple = '#a689ff';
export function Plot({
  data,
  colors = [mint, blue],
  x,
  unit = '',
  bars = false,
  mini = false,
  precision = 1,
  labels = [],
}: {
  data: number[][];
  colors?: string[];
  x?: (i: number) => string;
  unit?: string;
  bars?: boolean;
  mini?: boolean;
  precision?: number;
  labels?: string[];
}) {
  const id = useId(),
    [focus, set] = useState(-1);
  const values = data.flat(),
    hi = Math.max(...values),
    lo = bars ? Math.min(...values, 0) : Math.min(...values);
  const pad = Math.max((hi - lo) * 0.13, 10 ** -precision);
  const bottom = bars ? lo : lo - pad,
    top = hi + pad,
    n = data[0].length;
  const y = (val: number) => 100 - (100 * (val - bottom)) / (top - bottom),
    xx = (i: number) => (i * 400) / (n - 1);
  const f = Math.min(focus, n - 1);
  return (
    <div className={mini ? 'mini' : 'plot'}>
      {!mini && (
        <div className="yaxis">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i}>
              {fmt(top - ((top - bottom) * i) / 4, precision)}
            </span>
          ))}
        </div>
      )}
      <div
        className="lines"
        onPointerLeave={() => set(-1)}
        onPointerMove={(e) => {
          if (!mini) {
            const r = e.currentTarget.getBoundingClientRect();
            set(Math.round(((n - 1) * (e.clientX - r.left)) / r.width));
          }
        }}
      >
        <svg viewBox="0 0 400 100" preserveAspectRatio="none">
          {data.map((a, k) => {
            const pts = a
                .map((v, i) => xx(i).toFixed(2) + ',' + y(v).toFixed(2))
                .join(' '),
              c = colors[k],
              grad = id + k;
            return (
              <g key={k}>
                <defs>
                  <linearGradient id={grad} x1="0" x2="0" y1="0" y2="1">
                    <stop stopColor={c} stopOpacity={bars ? 1 : 0.34} />
                    <stop
                      offset="1"
                      stopColor={c}
                      stopOpacity={bars ? 0.34 : 0}
                    />
                  </linearGradient>
                </defs>
                {bars ? (
                  a.map((v, i) => (
                    <rect
                      key={i}
                      fill={'url(#' + grad + ')'}
                      x={((i + 0.17) * 400) / n}
                      y={y(v).toFixed(3)}
                      rx="2"
                      width={260 / n}
                      height={Math.max(0, 100 - y(v)).toFixed(3)}
                    />
                  ))
                ) : (
                  <>
                    <polygon
                      points={'0,100 ' + pts + ' 400,100'}
                      fill={'url(#' + grad + ')'}
                    />
                    <polyline
                      points={pts}
                      stroke={c}
                      strokeLinejoin="round"
                      fill="none"
                      strokeWidth={mini ? 1.45 : 1.8}
                      vectorEffect="non-scaling-stroke"
                    />
                  </>
                )}
              </g>
            );
          })}
        </svg>
        {!mini && (
          <>
            <div className="xaxis">
              {[0, 1, 2, 3, 4].map((i) => {
                const idx = Math.round((i * (n - 1)) / 4);
                return <span key={i}>{x ? x(idx) : idx}</span>;
              })}
            </div>
            {f >= 0 && (
              <div
                className="tooltip"
                style={{ left: (f / (n - 1)) * 80 + '%' }}
              >
                {x?.(f)}
                {data.map((a, i) => (
                  <div key={i} style={{ color: colors[i] }}>
                    {labels[i]} {fmt(a[f], precision + 1)} {unit}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
const charts = {
  'Power Balance': [
    ['gen', 'demand'],
    ['Generation', 'Demand'],
    [mint, blue],
    'MW',
    0,
  ],
  'Grid Frequency': [['freq'], ['Frequency'], [gold], 'Hz', 2],
  'Energy Consumption': [['demand'], ['Consumption'], [mint], 'MWh', 2],
  'Bus Voltage': [['volts'], ['Voltage'], [blue], 'kV', 2],
  'Renewable Output': [['ren'], ['Renewables'], [mint], 'MW', 1],
  'Transmission Losses': [['loss'], ['Losses'], [purple], 'MW', 2],
  'System Efficiency': [['efficiency'], ['Efficiency'], [mint], '%', 2],
} as const;
export function Trend({ index }: { index: number }) {
  const h = useSim((s) => s.history),
    [span, set] = useState('15 min'),
    [name, choose] = useState(Object.keys(charts)[index]);
  const [keys, names, colors, unit, precision] =
    charts[name as keyof typeof charts];
  const bars = name === 'Energy Consumption';
  const seconds = parseInt(span) * 60,
    n = bars ? 30 : 151,
    points = Array.from(
      { length: n },
      (_, i) => h[h.length - 1 - seconds + Math.floor((i * seconds) / (n - 1))],
    );
  const data = keys.map((k) =>
    bars
      ? points.map((_, i) =>
          h
            .slice(
              h.length - 1 - seconds + (i * seconds) / n,
              h.length - 1 - seconds + ((i + 1) * seconds) / n,
            )
            .reduce((a, b) => a + b.demand / 3600, 0),
        )
      : points.map((p) => p[k as keyof Sample]),
  );
  return (
    <section className="panel trend">
      <div className="row">
        <Select
          label="Chart metric"
          options={Object.keys(charts)}
          value={name}
          change={choose}
        />
        <Select
          label="Time interval"
          options={['1 min', '5 min', '15 min']}
          value={span}
          change={set}
        />
      </div>
      <div className="legend">
        {names.map((a, i) => (
          <span key={i}>
            <i style={{ background: colors[i] }} />
            {a} ({unit})
          </span>
        ))}
      </div>
      <Plot
        data={data}
        labels={[...names]}
        colors={[...colors]}
        x={(i) => stamp(points[i].t).slice(0, span === '1 min' ? 8 : 5)}
        {...{ precision, unit, bars }}
      />
    </section>
  );
}
