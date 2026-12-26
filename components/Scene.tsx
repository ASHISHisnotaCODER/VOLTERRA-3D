import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Building2,
  Camera,
  Car,
  ChevronDown,
  Factory,
  Focus,
  Fuel,
  Layers,
  Maximize,
  Minimize,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Tags,
  UtilityPole,
  Wind,
  Sun,
  Box,
  Map,
  ScanLine,
  Bookmark,
} from 'lucide-react';
import { useSim, control, sim, stamp } from '../models/store';
import { grid } from '../models/physics';
import type { Options, mount } from '../scene/render';
import { Btn, Select } from './shared';
export const cityIcons: Record<string, typeof Wind> = {
  'Wind Farm': Wind,
  'Solar Farm': Sun,
  'Thermal Plant': Fuel,
  Residential: Building2,
  Substation: UtilityPole,
  Industrial: Factory,
  'Battery Storage': BatteryCharging,
  'EV Charging': Car,
};
export const yardParts = [
  'Incoming feeder',
  'Outgoing feeder',
  'Transformer',
  'Control room',
  'Capacitor bank',
  'Busbars',
  'Arresters',
  'Isolator',
  'Current CT',
  'Potential PT',
  'Breaker',
  'Insulators',
  'Earth grid',
];
export function Playback() {
  const { running, rate, p } = useSim();
  return (
    <div className="playback group">
      <Btn
        name={running ? 'Pause simulation' : 'Resume simulation'}
        click={() => control({ running: !running })}
      >
        {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </Btn>
      <Select
        label="Simulation speed"
        value={rate + '×'}
        options={['0.5×', '1×', '2×', '5×', '10×', '60×']}
        change={(x) => control({ rate: parseFloat(x) })}
      />
      <Btn name="Reset simulation" click={() => sim().reset()}>
        <RotateCcw />
      </Btn>
      <time>{stamp(p.t)}</time>
    </div>
  );
}
export function SLD({ choose }: { choose: (name: string) => void }) {
  const { p, operate } = useSim(),
    g = grid(p);
  return (
    <div className="sld">
      <h3>Single-line diagram</h3>
      <small>132 kV incoming · {p.voltage} kV</small>
      {[
        'Incoming feeder',
        'Isolator',
        'Breaker',
        'Transformer',
        'Busbars',
        'Outgoing feeder',
      ].map((k, i) => (
        <div
          key={k}
          className={i < 1 || (i < 2 && p.isolator) || g.volts ? 'on' : ''}
        >
          <svg
            viewBox="0 0 70 60"
            width="70"
            height="60"
            aria-hidden="true"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          >
            {i === 0 && <path d="M22 10H48L35 28Z M35 28V60" />}
            {i === 1 && (
              <>
                <path d="M35 0V14M35 46V60" />
                <circle cx="35" cy="17" r="3" />
                <circle cx="35" cy="43" r="3" />
                <path d={p.isolator ? 'M35 20V40' : 'M35 40L17 18'} />
              </>
            )}
            {i === 2 && (
              <>
                <path d="M35 0V17M35 43V60" />
                <rect x="22" y="17" width="26" height="26" />
                <path d={p.breaker ? 'M35 17V43' : 'M35 43L24 21'} />
              </>
            )}
            {i === 3 && (
              <>
                <path d="M35 0V7M35 53V60" />
                <circle cx="35" cy="21" r="14" />
                <circle cx="35" cy="39" r="14" />
              </>
            )}
            {i === 4 && (
              <>
                <path d="M35 0V60" />
                <path d="M5 30H65" strokeWidth="6" />
              </>
            )}
            {i === 5 && <path d="M35 0V46M25 36L35 46L45 36" />}
          </svg>
          <button onClick={() => choose(k)}>{k}</button>
          {i === 1 || i === 2 ? (
            <button onClick={() => operate(i === 1 ? 'isolator' : 'breaker')}>
              {(i === 1 ? p.isolator : p.breaker) ? 'Closed' : 'Open'}
            </button>
          ) : null}
        </div>
      ))}
      <small>
        {g.volts.toFixed(2)} kV · {g.demand.toFixed(2)} MW
      </small>
    </div>
  );
}
type Props = {
  mode: string;
  quality: string;
  motion: boolean;
  selected: string;
  select: (s: string) => void;
  cut: boolean;
  explode: boolean;
  demo: boolean;
};
export default function Scene(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null),
    api = useRef<ReturnType<typeof mount> | null>(null);
  const [names, setNames] = useState<string[]>([]),
    [labels, toggle] = useState(true),
    [top, setTop] = useState(false),
    [menu, show] = useState(false),
    [full, expand] = useState(false),
    [saved, save] = useState(false),
    [fallback, fail] = useState(false);
  const { mode, quality, motion, cut, explode, selected } = props;
  const options = useRef<Options>({ ...props, labels, top });
  options.current = { ...props, labels, top };
  const select = useRef(props.select);
  select.current = props.select;
  const p = useSim((s) => s.p),
    active = !!grid(p).volts;
  useEffect(() => {
    let cancelled = false;
    save(!!localStorage.getItem('volterra-camera-' + mode));
    import('../scene/render').then(({ mount }) => {
      if (cancelled || !ref.current) return;
      try {
        if (
          !ref.current.getContext('webgl2', {
            antialias: quality !== 'Low',
            preserveDrawingBuffer: true,
          })
        ) {
          fail(true);
          return;
        }
        api.current = mount(
          ref.current,
          options.current,
          () => options.current,
          (n) => select.current(n),
          setNames,
        );
      } catch (err) {
        console.error(err);
        fail(true);
      }
    });
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
    };
  }, [mode, quality, cut, explode]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        expand(false);
        show(false);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const action = (key: string) => api.current?.action(key);
  const isCity = mode === 'city';
  return (
    <div className={'panel viewport ' + (full ? 'expanded' : '')}>
      {fallback ? (
        <div className="fallback">
          <h3>Equipment view</h3>
          <small>WebGL 2 unavailable · Select a component</small>
          <div className="fallback-grid">
            {(isCity
              ? Object.keys(cityIcons)
              : mode === 'yard'
                ? yardParts
                : mode === 'ev'
                  ? [
                      'Battery pack',
                      'Traction motor',
                      'Inverter',
                      'Charging port',
                      'BMS',
                      'Cooling',
                      'Transmission',
                      'DC converter',
                      'Onboard charger',
                    ]
                  : mode === 'tx'
                    ? ['Transformer']
                    : [
                        'Rotor',
                        'Stator',
                        'Windings',
                        'Bearing',
                        'Shaft',
                        'Cooling fan',
                      ]
            ).map((v) => {
              const Icon = cityIcons[v] || Box;
              return (
                <button
                  className={selected === v ? 'active' : ''}
                  key={v}
                  onClick={() => props.select(v)}
                >
                  <Icon size={16} />
                  {v}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <canvas
            key={quality}
            ref={ref}
            aria-label="Interactive 3D model. Drag to orbit, scroll to zoom, right-drag to pan."
          />
          <div className="anchors" hidden={!labels}>
            {names.map((name) => {
              const Icon = cityIcons[name];
              return (
                <button
                  className={
                    (name === selected ? 'chosen ' : '') +
                    (!active && (isCity || mode === 'yard') ? 'offline' : '')
                  }
                  key={name}
                  onClick={() => props.select(name)}
                >
                  {Icon ? <Icon /> : <i />}
                  {name}
                </button>
              );
            })}
          </div>
          <div className="sceneTop">
            <button className="group viewMenu" onClick={() => show(!menu)}>
              <Layers size={16} />
              {top ? 'Top view' : 'Isometric'}
              <ChevronDown size={14} />
            </button>
            {menu && (
              <div className="menu panel">
                {(
                  [
                    [Box, 'Isometric', () => setTop(false)],
                    [Map, 'Top view', () => setTop(true)],
                    [
                      Bookmark,
                      'Save camera',
                      () => {
                        action('save');
                        save(true);
                      },
                    ],
                    ...(saved
                      ? [
                          [
                            ScanLine,
                            'Recall camera',
                            () => action('recall'),
                          ] as const,
                        ]
                      : []),
                  ] as const
                ).map(([Icon, v, fn]) => (
                  <button
                    key={v}
                    onClick={() => {
                      fn();
                      show(false);
                    }}
                  >
                    <Icon size={15} />
                    {v}
                  </button>
                ))}
              </div>
            )}
            <div className="group">
              <Btn
                name="Toggle labels"
                active={labels}
                click={() => toggle(!labels)}
              >
                <Tags />
              </Btn>
              <Btn name="Capture screenshot" click={() => action('capture')}>
                <Camera />
              </Btn>
              <Btn
                name={full ? 'Exit expanded view' : 'Expand view'}
                click={() => expand(!full)}
              >
                {full ? <Minimize /> : <Maximize />}
              </Btn>
            </div>
          </div>
          <div className="zoom group">
            <Btn name="Zoom in" click={() => action('plus')}>
              <Plus />
            </Btn>
            <Btn name="Zoom out" click={() => action('minus')}>
              <Minus />
            </Btn>
            <Btn
              name="Reset camera"
              click={() => {
                setTop(false);
                action('home');
              }}
            >
              <Focus />
            </Btn>
          </div>
        </>
      )}
      <Playback />
    </div>
  );
}
