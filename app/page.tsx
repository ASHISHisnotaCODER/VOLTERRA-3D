'use client';
import { useEffect, useState } from 'react';
import {
  Activity,
  Clock3,
  Bell,
  BookOpen,
  Calculator,
  CarFront,
  ChevronDown,
  CircuitBoard,
  Cog,
  Cpu,
  Layers,
  LayoutDashboard,
  Menu,
  Network,
  PanelLeftClose,
  Play,
  Scan,
  Settings,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Sun,
  Trophy,
  UserRound,
  UtilityPole,
  X,
} from 'lucide-react';
import { sim, useSim, control, fmt, stamp } from '../models/store';
import { grid } from '../models/physics';
import { spaceTogglesPause } from '../models/keyboard';
import Metrics from '../components/Metrics';
import Scene from '../components/Scene';
import { Btn, Modal, Select, Trend, Values } from '../components/shared';
import dynamic from 'next/dynamic';
const Workspace = dynamic(() => import('../components/Workspace'));
const Extras = dynamic(() => import('../components/Extras'));
const nav = [
  'Command Centre',
  'Substation Simulator',
  'Power Grid',
  'EV Laboratory',
  'Electrical Machines',
  'Power Electronics',
  'Renewable Energy',
  'Protection Laboratory',
  'Virtual Circuit Lab',
  'SCADA Monitoring',
  'Engineering Calculators',
  'Scenario Library',
  'Project Documentation',
  'About Engineer',
];
const icons = [
  LayoutDashboard,
  UtilityPole,
  Network,
  CarFront,
  Cog,
  Cpu,
  Sun,
  ShieldCheck,
  CircuitBoard,
  Activity,
  Calculator,
  Layers,
  BookOpen,
  UserRound,
];
const demos = [
  [
    0,
    'Explore the grid',
    'Drag to orbit the eight connected sites. Each label opens live equipment readings.',
  ],
  [
    2,
    'Follow the power',
    'Wind and solar supplement thermal generation. The utility balances the difference and line losses.',
  ],
  [
    1,
    'Inspect the substation',
    'The transformer steps 132 kV down to 33 kV. Inspect its core and windings.',
  ],
  [
    1,
    'Simulate a feeder fault',
    'Watch the breaker open when a line-to-ground fault develops on CB-01.',
  ],
  [
    1,
    'Protection response',
    'Residual current triggered relay 51N. The feeder is isolated and the event is recorded.',
  ],
  [
    3,
    'Recover braking energy',
    'Watch current reverse as the motor returns energy to the battery.',
  ],
  [
    4,
    'Control a motor',
    'Changing the drive frequency sets the synchronous speed of the four-pole field.',
  ],
  [
    6,
    'Balance renewable output',
    'An increase in irradiance charges the battery and reduces grid imports.',
  ],
  [
    9,
    'Review telemetry',
    'The log preserves the cleared trip alongside real-time measurements.',
  ],
  [
    12,
    'Inside VOLTERRA',
    'One deterministic simulation feeds the 3D assets, plots and protection logic.',
  ],
] as const;
export default function App() {
  const [page, goto] = useState(0),
    [modal, open] = useState(''),
    [wide, expand] = useState(false),
    [selected, select] = useState(''),
    [cut, setCut] = useState(false),
    [explode, setExplode] = useState(false);
  const [quality, qualitySet] = useState('Adaptive'),
    [motion, animate] = useState(true),
    [boot, init] = useState(0),
    [mounted, setMounted] = useState(false),
    [demo, tour] = useState(-1);
  const { p, log, running } = useSim(),
    alarms = log.filter((e) => !e.closed),
    g = grid(p);
  const go = (s: string) => {
    const i = nav.indexOf(s);
    if (i >= 0) {
      goto(i);
      if (location.hash === '#circuit-lab' || i === 8)
        history.replaceState(null, '', i === 8 ? '#circuit-lab' : '#overview');
      open('');
      select('');
      setCut(false);
      setExplode(false);
      expand(false);
    } else open(s);
  };
  useEffect(() => {
    setMounted(true);
    if (location.hash === '#circuit-lab') goto(8);
    qualitySet(localStorage.quality || 'Adaptive');
    const reduced =
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      localStorage.motion === 'off';
    animate(!reduced);
    if (reduced || sessionStorage.booted) init(5);
    sessionStorage.booted = 'yes';
    const loading = setInterval(
      () =>
        init((n) => {
          if (n >= 4) clearInterval(loading);
          return Math.min(5, n + 1);
        }),
      270,
    );
    const timer = setInterval(() => sim().tick(0.25), 250);
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        open('');
        expand(false);
        select('');
      }
      if ((e.target as HTMLElement).matches('input,textarea,button,select'))
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (spaceTogglesPause(e)) control({ running: !sim().running });
      }
      if (e.key === '?') open('Settings');
      if (e.key === 'Home') go(nav[0]);
    };
    window.addEventListener('keydown', handler);
    return () => {
      clearInterval(timer);
      clearInterval(loading);
      window.removeEventListener('keydown', handler);
    };
  }, []);
  useEffect(() => {
    if (demo < 0 || !running) return;
    const timer = setInterval(() => tour((n) => (n >= 89 ? -1 : n + 1)), 1000);
    return () => clearInterval(timer);
  }, [demo >= 0, running]);
  const step = Math.floor(demo / 9);
  useEffect(() => {
    if (step < 0) return;
    go(nav[demos[step][0]]);
    const s = sim();
    if (step === 0) s.reset();
    if (step === 2) {
      select('Transformer');
      setCut(true);
    }
    if (step === 4 && !s.p.fault) s.trip('Line to ground');
    if (step === 5)
      s.set(
        { breaker: true, fault: '', gas: 89, brake: 0, speed: 25, charge: 0 },
        'Feeder restored',
      );
    if (step === 6) s.set({ drive: true, reference: 800, brake: 0 });
    if (step === 7) s.set({ auto: true, irr: 1000, area: 190000 });
  }, [step]);
  useEffect(() => {
    if (demo === 31) sim().trip('Line to ground');
    if (demo === 49) sim().set({ brake: 66, gas: 0 });
    if (demo === 58) sim().set({ reference: 1750 });
  }, [demo]);
  const props = {
    page,
    selected,
    select,
    go,
    cut,
    setCut,
    explode,
    setExplode,
    quality,
    motion,
    demo: demo >= 0,
  };
  return (
    <main className={(wide ? 'wide ' : '') + 'screen-' + page}>
      <header>
        <button
          className="hamb"
          aria-label="Toggle navigation"
          onClick={() => expand(!wide)}
        >
          <Menu />
        </button>
        <button className="brand" onClick={() => go(nav[0])}>
          <img src="/mark.svg" alt="" />
          VOLTERRA <em>3D</em>
        </button>
        <div className="shortcuts">
          {[
            [0, 'Overview'],
            [8, 'Circuit Lab'],
            [1, 'Substation'],
            [9, 'SCADA'],
          ].map(([i, label]) => {
            const Icon = icons[Number(i)];
            return (
              <button
                key={i}
                aria-current={page === i ? 'page' : undefined}
                onClick={() => {
                  tour(-1);
                  go(nav[Number(i)]);
                }}
              >
                <Icon size={17} />
                {label}
              </button>
            );
          })}
        </div>
        <span className={'status ' + (alarms.length ? 'bad' : '')}>
          <i />
          {alarms.length ? 'Alarm active' : running ? 'Online' : 'Paused'}
        </span>
        <div className="headerActions">
          <time className="clock" title="Simulation time">
            <Clock3 size={15} />
            {stamp(p.t)}
          </time>
          <Btn name="Active alarms" click={() => open('Active alarms')}>
            <Bell />
            {alarms.length > 0 && <sup>{alarms.length}</sup>}
          </Btn>
          <Btn
            name="Fullscreen"
            click={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen?.()
            }
          >
            <Scan />
          </Btn>
          <Btn name="Settings" click={() => open('Settings')}>
            <Settings />
          </Btn>
          <button
            className="profile"
            aria-label="Engineer profile"
            onClick={() => go(nav[13])}
          >
            <span>
              <UserRound size={18} />
            </span>
            <span>Engineer</span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>
      {wide && <div className="scrim" onClick={() => expand(false)} />}
      <nav>
        <Btn
          name={wide ? 'Collapse navigation' : 'Expand navigation'}
          click={() => expand(!wide)}
        >
          {wide ? <PanelLeftClose /> : <Menu />}
        </Btn>
        {nav.map((v, i) => {
          const Icon = icons[i];
          return (
            <button
              className={'navitem n' + i + (page === i ? ' here' : '')}
              title={v}
              key={v}
              aria-label={v}
              onClick={() => {
                tour(-1);
                go(v);
              }}
            >
              <Icon />
              <span>{v}</span>
            </button>
          );
        })}
        <button
          className="navitem ai"
          title="VOLT AI"
          aria-label="VOLT AI"
          onClick={() => open('VOLT AI')}
        >
          <Sparkles />
          <span>VOLT AI</span>
        </button>
      </nav>
      <div className="content">
        <div className="title">
          <h1>{nav[page]}</h1>
          {page === 8 && (
            <span className="live">
              <i />
              DC ANALYSIS
            </span>
          )}
          {page === 0 && (
            <span className="live">
              <i />
              {running ? 'LIVE SIMULATION' : 'PAUSED'}
            </span>
          )}
          <div className="actions">
            {page > 0 && page !== 8 && (
              <button className="soft" onClick={() => go(nav[0])}>
                <LayoutDashboard /> <span>Command Centre</span>
              </button>
            )}
            {page === 0 ? (
              <button className="primary" onClick={() => tour(0)}>
                <Play size={14} fill="currentColor" />
                Launch Engineering Demo
              </button>
            ) : (
              <button className="soft" onClick={() => go(nav[11])}>
                <Trophy />
                <span>Challenges</span>
              </button>
            )}
            <button className="soft volt" onClick={() => open('VOLT AI')}>
              <Sparkles />
              VOLT AI
            </button>
          </div>
        </div>
        {page === 0 ? (
          <div className="dashboard">
            <div className="mainview">
              {mounted && <Scene mode="city" {...props} />}
              {selected && (
                <div className="panel inspect">
                  <div className="row">
                    <h3>{selected}</h3>
                    <Btn name="Dismiss selection" click={() => select('')}>
                      <X />
                    </Btn>
                  </div>
                  <Values
                    data={{
                      Power:
                        fmt(
                          {
                            'Thermal Plant': g.thermal,
                            'Wind Farm': g.wind,
                            'Solar Farm': g.solar,
                            'Battery Storage': g.batt,
                            'EV Charging': g.volts ? p.evLoad : 0,
                            Industrial: g.volts ? p.industry : 0,
                            Residential: g.volts ? p.housing : 0,
                          }[selected] ?? g.demand,
                          2,
                        ) + ' MW',
                      Bus: fmt(g.volts, 2) + ' kV',
                      Feeder: g.volts ? 'Online' : 'Offline',
                    }}
                  />
                  <button
                    className="soft"
                    onClick={() =>
                      go(
                        nav[
                          selected === 'Substation'
                            ? 1
                            : selected === 'EV Charging'
                              ? 3
                              : [
                                    'Battery Storage',
                                    'Solar Farm',
                                    'Wind Farm',
                                  ].includes(selected)
                                ? 6
                                : 2
                        ],
                      )
                    }
                  >
                    Inspect equipment →
                  </button>
                </div>
              )}
            </div>
            <Metrics go={go} trends={() => open('Historical trends')} />
          </div>
        ) : (
          <Workspace {...props} />
        )}
      </div>
      {modal && (
        <Modal title={modal} close={() => open('')}>
          {modal === 'Historical trends' ? (
            <div className="trends expandedCharts">
              {[0, 1, 2].map((i) => (
                <Trend key={i} index={i} />
              ))}
            </div>
          ) : modal === 'Settings' ? (
            <>
              <div className="row">
                Graphics quality
                <Select
                  options={['Adaptive', 'Low', 'Medium', 'High', 'Ultra']}
                  value={quality}
                  change={(s) => {
                    qualitySet(s);
                    localStorage.quality = s;
                  }}
                />
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={!motion}
                  onChange={() => {
                    animate(!motion);
                    localStorage.motion = motion ? 'off' : 'on';
                  }}
                />{' '}
                Reduce motion
              </label>
              <p>
                Space pauses or resumes. Home opens Command Centre. Esc closes
                overlays. Drag to orbit, scroll to zoom and right-drag to pan.
                Pinch with two fingers on touchscreens.
              </p>
              <button className="soft" onClick={() => go(nav[11])}>
                Snapshots & reports
              </button>
            </>
          ) : (
            <Extras {...props} modal={modal} />
          )}
        </Modal>
      )}
      {demo >= 0 && (
        <div className="panel tour">
          <div>
            <b>
              {step + 1}/10　{demos[step][1]}
            </b>
            <p>{demos[step][2]}</p>
          </div>
          <button onClick={() => control({ running: !running })}>
            {running ? 'Pause' : 'Resume'}
          </button>
          <button onClick={() => tour(step === 9 ? -1 : (step + 1) * 9)}>
            Skip
          </button>
          <button onClick={() => tour(-1)}>Explore</button>
        </div>
      )}
      {boot < 5 && (
        <div className="boot">
          <div className="brand">
            <img src="/mark.svg" alt="" />
            VOLTERRA <em>3D</em>
          </div>
          <p>
            {
              [
                'Initializing Digital Twin',
                'Connecting Virtual Power Grid',
                'Loading Electrical Assets',
                'Calibrating Simulation Engine',
                'Online',
              ][boot]
            }
          </p>
          <progress max="5" value={boot + 1} />
          <button onClick={() => init(5)}>
            Skip intro <SkipForward size={14} />
          </button>
        </div>
      )}
    </main>
  );
}
