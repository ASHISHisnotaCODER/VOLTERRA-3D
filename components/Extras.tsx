import { profile } from '../models/profile';
import { useState } from 'react';
import { Download, Printer, Save } from 'lucide-react';
import {
  grid,
  vehicle,
  motor,
  initial,
  Params,
  faults,
  clip,
} from '../models/physics';
import { control, useSim, sim, fmt, stamp, scenarios } from '../models/store';
import { Fields, Values, Trend, Select, Field } from './shared';
import { Playback } from './Scene';
import { info, type Props } from './Workspace';
function Log({ events = false }: { events?: boolean }) {
  const { log } = useSim();
  return (
    <div className="table">
      {log.filter((e) => events || !e.closed).length ? (
        <table>
          <thead>
            <tr>
              {['Time', 'Tag', 'Event', 'Severity', 'Status', 'Review'].map(
                (v) => (
                  <th key={v}>{v}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {log.map((e, i) =>
              events || !e.closed ? (
                <tr key={i}>
                  <td>{stamp(e.time)}</td>
                  <td>{e.id}</td>
                  <td>{e.name}</td>
                  <td className={e.severity === 'Critical' ? 'bad' : ''}>
                    {e.severity}
                  </td>
                  <td>{e.closed ? 'Closed' : 'Active'}</td>
                  <td>
                    {e.ack ? (
                      e.severity === 'Info' ? (
                        '—'
                      ) : (
                        'Reviewed'
                      )
                    ) : (
                      <button
                        className="good"
                        onClick={() =>
                          control({
                            log: log.map((a) =>
                              a === e ? { ...a, ack: true } : a,
                            ),
                          })
                        }
                      >
                        Acknowledge
                      </button>
                    )}
                  </td>
                </tr>
              ) : null,
            )}
          </tbody>
        </table>
      ) : (
        <p>No active alarms. SCADA retains cleared events.</p>
      )}
    </div>
  );
}
function download() {
  const rows = sim().history,
    keys = Object.keys(rows[0]) as (keyof (typeof rows)[number])[];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          keys.join(','),
          ...rows.map((row) => keys.map((k) => row[k]).join(',')),
        ].join('\n'),
      ],
      { type: 'text/csv' },
    ),
  );
  a.download = 'volterra-grid.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Export() {
  return (
    <div className="buttons">
      <button className="soft" onClick={download}>
        <Download />
        Grid CSV
      </button>
      <button className="soft" onClick={() => window.print()}>
        <Printer />
        Print report
      </button>
    </div>
  );
}
function Scada() {
  const p = useSim((s) => s.p),
    g = grid(p);
  return (
    <div className="sheet">
      <div className="row wrap">
        <Playback />
        <small>SIMULATED TELEMETRY · {stamp(p.t)}</small>
        <Export />
      </div>
      <div className="cards">
        {Object.entries({
          'TR-01 · Transformer': {
            Loading: fmt(g.load) + ' %',
            'Winding estimate': fmt(g.heat) + ' °C',
            'Bus voltage': fmt(g.volts, 2) + ' kV',
          },
          'BUS-01 · Distribution': {
            Feeder: g.volts ? 'Online' : 'Offline',
            'CB-01': p.breaker ? 'Closed' : 'Open',
            'DS-01': p.isolator ? 'Closed' : 'Open',
          },
          'TL-01 · Transmission': {
            'Line current': fmt(g.amps) + ' A',
            'Grid health': fmt(g.health) + ' %',
            Frequency: fmt(g.freq, 2) + ' Hz',
          },
          'GEN-01 · Supply': {
            Generated: fmt(g.gen) + ' MW',
            Demand: fmt(g.demand) + ' MW',
            'Session energy': fmt(g.energy, 3) + ' MWh',
          },
        }).map(([n, v]) => (
          <div className="card panel" key={n}>
            <h3>{n}</h3>
            <Values data={v} />
          </div>
        ))}
      </div>
      <div className="trends">
        {[3, 1, 2].map((i) => (
          <Trend index={i} key={i} />
        ))}
      </div>
      <div className="panel stack">
        <h2>Alarm & event history</h2>
        <Log events />
      </div>
    </div>
  );
}
const challenges: [
  string,
  string,
  Partial<Params>,
  Field[],
  (p: Params) => number,
  string,
  number,
][] = [
  [
    'Restore the grid',
    'Bring transformer loading below 95% by managing demand.',
    { loading: 155 },
    [['loading', 'Demand', 50, 160, '%']],
    (p) => grid(p).load,
    '% load',
    95,
  ],
  [
    'Correct power factor',
    'Target a bus power factor of at least 0.95 using reactive compensation.',
    { pf: 0.81, cap: 0 },
    [['cap', 'Capacitors', 0, 70, 'MVAr']],
    (p) => 1 - grid(p).powerFactor,
    'PF deficit',
    0.05,
  ],
  [
    'Reduce losses',
    'Reduce the three-phase loss below 2 MW.',
    { impedance: 1.5 },
    [['impedance', 'Line impedance', 0.3, 2, '×', 0.01]],
    (p) => grid(p).loss,
    'MW',
    2,
  ],
  [
    'Balance renewables',
    'Match generation to demand and losses within 1 MW.',
    { island: true, thermal: 0, loading: 55 },
    [
      ['irr', 'Irradiance', 0, 1100, 'W/m²'],
      ['wind', 'Wind speed', 0, 20, 'm/s', 0.1],
      ['storage', 'Storage', -20, 20, 'MW', 0.1],
    ],
    (p) => Math.abs(grid(p).net),
    'MW imbalance',
    1,
  ],
  [
    'Drive efficiently',
    'At 72 km/h reduce consumption to 200 Wh/km while maintaining speed against road drag.',
    { speed: 72, gas: 73 },
    [['gas', 'Accelerator', 0, 100, '%', 0.1]],
    (p) => (vehicle(p).acc < 0 ? 1000 : vehicle(p).wh),
    'Wh/km',
    200,
  ],
  [
    'Tune a drive',
    'Reach 1,450 rpm within 5 rpm at the specified load.',
    { hz: 30 },
    [['hz', 'Frequency', 10, 75, 'Hz', 0.1]],
    (p) => Math.abs(motor(p).rpm - 1450),
    'rpm error',
    5,
  ],
];
function Challenges() {
  const [id, pick] = useState(0),
    [answer, guess] = useState('');
  const { p, reset } = useSim();
  const task = challenges[id],
    start = task ? { ...initial, ...task[2] } : initial;
  const value = task ? task[4](p) : 0,
    original = task ? task[4](start) : 0;
  const score = task
    ? clip((100 * (original - value)) / (original - task[6]))
    : answer === 'Line to ground'
      ? 100
      : 0;
  return (
    <div className="panel stack">
      <h2>Engineering challenges</h2>
      <div className="buttons">
        {[...challenges.map((c) => c[0]), 'Diagnose a fault'].map((name, i) => (
          <button
            key={name}
            className={i === id ? 'primary' : 'soft'}
            onClick={() => {
              pick(i);
              guess('');
              reset(challenges[i]?.[2]);
              control({ running: false });
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {task ? (
        <>
          <p>
            {task[1]} Choose the challenge to load its starting conditions and
            pause the clock.
          </p>
          <Fields list={task[3]} />
          <div className="row">
            <span>
              Baseline {fmt(original, 3)} {task[5]}
            </span>
            <b>
              Now {fmt(value, 3)} {task[5]}
            </b>
          </div>
        </>
      ) : (
        <>
          <p>
            Relay 51N detected residual current. Only phase A carried fault
            current. Which fault was injected?
          </p>
          <Select
            value={answer || 'Choose a fault'}
            options={['Choose a fault', ...Object.keys(faults)]}
            change={guess}
          />
        </>
      )}
      <div className="row">
        <b className="good">Objective score · {fmt(score, 0)}%</b>
        <button
          className="soft"
          onClick={() => {
            reset(task?.[2]);
            control({ running: false });
            guess('');
          }}
        >
          Restart challenge
        </button>
      </div>
      <small>
        {
          [
            'Lower apparent power relieves transformer loading.',
            'Local capacitors reduce upstream reactive current.',
            'Copper losses scale with resistance and current squared.',
            'Stored energy offsets the residual mismatch.',
            'Below the coast threshold the vehicle decelerates and incurs a penalty.',
            'Synchronous speed scales with frequency, minus load-dependent slip.',
            'Residual current indicates an earth return path.',
          ][id]
        }
      </small>
    </div>
  );
}
function Library() {
  const { p, reset } = useSim(),
    [saved, save] = useState<Params[]>(() =>
      JSON.parse(localStorage.volterraSnapshots || '[]'),
    ),
    [name, choose] = useState('Normal operation');
  const current = grid(p),
    target = grid({ ...initial, ...scenarios[name] });
  function persist(next: Params[]) {
    save(next);
    localStorage.volterraSnapshots = JSON.stringify(next);
  }
  return (
    <div className="sheet">
      <div className="row wrap">
        <Playback />
        <Export />
      </div>
      <div className="cards">
        <div className="panel stack">
          <h2>Compare scenarios</h2>
          <Select
            label="Preset"
            options={Object.keys(scenarios)}
            value={name}
            change={choose}
          />
          <small>Current → Preset at 12:00</small>
          <Values
            data={Object.fromEntries(
              (['gen', 'demand', 'loss', 'freq', 'line'] as const).map(
                (key, i) => [
                  [
                    'Generation · MW',
                    'Demand · MW',
                    'Loss · MW',
                    'Frequency · Hz',
                    'Line load · %',
                  ][i],
                  fmt(current[key], 2) + ' → ' + fmt(target[key], 2),
                ],
              ),
            )}
          />
          <button
            className="primary"
            onClick={() => reset(scenarios[name], name)}
          >
            Load scenario
          </button>
          <small>Starts a new session and clears the event log.</small>
        </div>
        <div className="panel stack">
          <h2>Local snapshots</h2>
          <button
            className="soft"
            onClick={() => persist([p, ...saved].slice(0, 12))}
          >
            <Save />
            Save current state
          </button>
          {saved.length === 0 && (
            <p>
              Keep up to 12 parameter and clock snapshots on this device.
              Restoring one starts a new history.
            </p>
          )}
          {saved.map((s, i) => (
            <div key={i} className="row">
              <small>
                {stamp(s.t)} · {fmt(grid(s).gen)} MW
              </small>
              <button onClick={() => reset(s, 'Snapshot restored')}>
                Restore
              </button>
              <button onClick={() => persist(saved.filter((a) => a !== s))}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
      <Challenges />
    </div>
  );
}
const fields = [
  'Full name',
  'Background',
  'Technical skills',
  'Engineering interests',
  'Academic qualifications',
  'Certifications',
  'GitHub profile',
  'LinkedIn profile',
  'Contact email',
];
function Profile() {
  const [data, write] = useState<Record<string, string>>(() => ({
      ...profile,
      ...JSON.parse(localStorage.volterraEngineer || '{}'),
    })),
    [edit, toggle] = useState(!data['Full name']),
    [warning, warn] = useState('');
  return (
    <div className="sheet">
      <section className="panel stack">
        <div className="row">
          <div>
            <small>CREATOR · ELECTRICAL ENGINEERING & DEVELOPMENT</small>
            <h2>{data['Full name'] || 'About the Engineer'}</h2>
          </div>
          <button
            className="primary"
            onClick={() => {
              if (edit) {
                try {
                  localStorage.volterraEngineer = JSON.stringify(data);
                } catch {
                  warn('Device storage is full. Use smaller attachments.');
                  return;
                }
              }
              toggle(!edit);
            }}
          >
            {edit ? 'Save profile' : 'Edit profile'}
          </button>
        </div>
        {data.Photo && (
          <img
            alt="Engineer portrait"
            src={data.Photo}
            style={{
              width: 118,
              height: 118,
              objectFit: 'cover',
              borderRadius: 15,
            }}
          />
        )}
        {edit ? (
          <>
            <p>
              Add your own details. Changes stay in this browser. See the README
              to include them in a public build.
            </p>
            <div className="cards">
              {fields.map((f) => (
                <label className="stack panel" key={f}>
                  {f}
                  <input
                    value={data[f] || ''}
                    placeholder={f}
                    onChange={(e) => write({ ...data, [f]: e.target.value })}
                  />
                </label>
              ))}
              {['Photo', 'Resume'].map((k) => (
                <label className="stack panel" key={k}>
                  {k}
                  <input
                    type="file"
                    accept={
                      k === 'Photo' ? 'image/png,image/jpeg' : 'application/pdf'
                    }
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 1400000) {
                        warn('Maximum attachment size is 1.4 MB.');
                        return;
                      }
                      const r = new FileReader();
                      r.onload = () => {
                        write((a) => ({ ...a, [k]: String(r.result) }));
                        warn('');
                      };
                      r.readAsDataURL(file);
                    }}
                  />
                </label>
              ))}
            </div>
            <p className="bad">{warning}</p>
          </>
        ) : (
          fields.slice(1).map((f) =>
            data[f] ? (
              <div key={f}>
                <h3>{f}</h3>
                {/^https?:\/\//.test(data[f]) ? (
                  <a href={data[f]} target="_blank" rel="noreferrer">
                    {data[f]}
                  </a>
                ) : (
                  <p>{data[f]}</p>
                )}
              </div>
            ) : null,
          )
        )}
        {data.Resume && (
          <a download="Resume.pdf" href={data.Resume}>
            Download résumé
          </a>
        )}
      </section>
      <Docs />
    </div>
  );
}
const study = [
  [
    'Problem & objective',
    'Connect isolated engineering equations to observable system behavior. A common simulation clock links a virtual city to equipment-level experiments.',
  ],
  [
    'Architecture',
    'Next.js App Router and React provide the UI. Zustand owns typed state. Pure TypeScript functions feed SVG plots, Three.js meshes and alarm rules. Camera changes stay outside React.',
  ],
  [
    'Power system',
    '132 kV source → 3.2 + j6.8 Ω line → ideal 4:1 transformer → constant PQ loads. The high-voltage root of the balanced series model gives current and copper loss. External exchange closes the real power balance. Frequency is an illustrative droop indicator.',
  ],
  [
    'Method & design',
    'Procedural meshes retain equipment identity for raycasting. AC generation, drive and longitudinal models use the same clock. The circuit board uses modified nodal analysis and analytical series RC and RL responses.',
  ],
  [
    'Engineering trade-offs',
    'Static shadow maps and repeated geometry reduce rendering cost. The models simplify saturation, network topology and non-linear switching. They do not certify equipment ratings or provide operating instructions.',
  ],
  [
    'Verification',
    'Automated checks cover power conservation, motor equations, battery limits, relay behavior, switching and circuit solutions. Browser checks exercise the dashboard at multiple viewport sizes.',
  ],
  [
    'Next steps',
    'Extend to multi-bus AC dispatch, validated protection coordination and measured machine maps. See the methodology in the source package for model limits.',
  ],
];
function Docs() {
  return (
    <div className="panel stack">
      <h2>VOLTERRA 3D · Project case study</h2>
      <p>Visualize. Simulate. Engineer the Future of Energy.</p>
      {study.map(([name, text]) => (
        <div key={name}>
          <h3>{name}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}
function Assistant({ selected, page }: Props) {
  const { p } = useSim(),
    g = grid(p),
    m = motor(p),
    [q, input] = useState(''),
    [asked, send] = useState('Explain current results');
  const topics = [
    'Why did the breaker trip?',
    'Power factor and losses',
    'How does regenerative braking work?',
    'Motor slip',
    'Renewable output',
    'Why is the transformer overloaded?',
  ];
  const answers = [
    p.fault
      ? faults[p.fault][0] + ' operated. ' + faults[p.fault][2]
      : 'No active injected fault. Check SCADA for manual switching or a completed relay test.',
    'P = √3 VI cos φ. For fixed real power, a lower power factor raises current. I²R losses rise. Local compensation can reduce reactive current. Present losses are ' +
      fmt(g.loss, 2) +
      ' MW.',
    'Negative wheel torque drives the motor as a generator. Recovery is limited to 75 kW here. The battery now receives ' +
      fmt(vehicle(p).regen) +
      ' kW from braking.',
    'Field speed is 120f divided by pole count. An induction motor needs greater slip to develop higher torque in the linear region. Present modeled slip is ' +
      fmt(m.slip, 2) +
      '%.',
    'Solar output depends on area, irradiance and cell temperature. Wind uses a cubic ramp and a rated plateau. Together they supply ' +
      fmt(g.ren) +
      ' MW.',
    'Apparent power is √(P² + Q²). The 150 MVA transformer is at ' +
      fmt(g.load) +
      '% loading. Reducing demand or reactive current reduces thermal stress.',
  ];
  const index = [
    /trip|fault|relay|breaker/i,
    /factor|loss|current/i,
    /brak|regen|ev |vehicle/i,
    /motor|slip|rpm/i,
    /wind|solar|renew/i,
    /transformer|overload/i,
  ].findIndex((re) => re.test(asked));
  const answer =
    index >= 0
      ? answers[index]
      : asked === 'Explain current results'
        ? info[selected] ||
          answers[
            ({ 1: 5, 3: 2, 4: 3, 6: 4 } as Record<number, number>)[page] ?? 1
          ]
        : 'I can explain the topics below. Select a topic or equipment on the model.';
  return (
    <>
      <small>LOCAL RULE-BASED GUIDE · SIMULATED DATA</small>
      <h3>{selected || asked}</h3>
      <p>{answer}</p>
      <div className="buttons">
        {topics.map((t) => (
          <button className="soft" key={t} onClick={() => send(t)}>
            {t}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
          input('');
        }}
      >
        <input
          aria-label="Engineering question"
          placeholder="Ask about the model…"
          value={q}
          onChange={(e) => input(e.target.value)}
        />
        <button className="primary">Ask</button>
      </form>
    </>
  );
}
export default function Extras(props: Props & { modal: string }) {
  if (props.modal === 'VOLT AI') return <Assistant {...props} />;
  if (props.modal)
    return (
      <>
        <Log />
        <button className="soft" onClick={() => props.go('SCADA Monitoring')}>
          View SCADA history
        </button>
      </>
    );
  return props.page === 9 ? (
    <Scada />
  ) : props.page === 11 ? (
    <Library />
  ) : props.page === 12 ? (
    <div className="sheet">
      <Docs />
    </div>
  ) : (
    <Profile />
  );
}
