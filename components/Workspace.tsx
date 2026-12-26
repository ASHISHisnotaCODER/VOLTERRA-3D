import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  tripCurrent,
  grid,
  motor,
  motors,
  faults,
  vehicle,
  Params,
  clip,
} from '../models/physics';
import { sim, useSim, fmt, scenarios } from '../models/store';
import { Values, Fields, Plot, Select, Field } from './shared';
import Scene, { SLD, Playback } from './Scene';
const Circuits = dynamic(() => import('./Circuits'));
const Tools = dynamic(() => import('./Tools'));
const Extras = dynamic(() => import('./Extras'));
export type Props = {
  page: number;
  go: (s: string) => void;
  selected: string;
  select: (s: string) => void;
  cut: boolean;
  setCut: (v: boolean) => void;
  explode: boolean;
  setExplode: (v: boolean) => void;
  quality: string;
  motion: boolean;
  demo: boolean;
};
export const info: Record<string, string> = {
  'Incoming feeder':
    '132 kV • Receives three-phase supply from the transmission grid.',
  'Outgoing feeder': '33 kV • Delivers power to the downstream load bus.',
  Transformer:
    'TR-01 • 150 MVA • 132/33 kV • 4:1 turns ratio. Magnetic coupling transfers AC power across insulated windings.',
  Breaker:
    'CB-01 • 145 kV class • Interrupts load and fault current after a relay trip.',
  Isolator:
    'DS-01 • 145 kV class • Provides visible isolation in this no-load model.',
  'Current CT':
    'CT-01 • 800/1 A • Scales line current for metering and protection.',
  'Potential PT':
    'PT-01 • 132 kV / 110 V • Supplies scaled bus voltage to the relays.',
  'Capacitor bank':
    'CAP-01 • Up to 50 MVAr. Offsets inductive reactive demand.',
  Arresters:
    'LA-01 • Limits incoming surge voltage by diverting current to earth.',
  Insulators: 'Porcelain supports prevent flashover to grounded metalwork.',
  Busbars: 'BUS-01 • A common electrical node serving multiple connections.',
  'Earth grid': 'Buried copper mesh ties metalwork to a common reference.',
  'Control room': 'Relay, metering and supervisory equipment.',
  'Battery pack':
    'Lithium-ion traction store • 330–410 V modeled open-circuit voltage.',
  BMS: 'Monitors cell groups and bleeds the highest charged groups during balancing.',
  'Traction motor':
    'Torque drives the wheels or returns energy during regeneration.',
  Inverter: 'Converts pack DC to variable-frequency AC for the motor.',
  'DC converter':
    'Steps down pack voltage to supply onboard auxiliary systems.',
  'Onboard charger': 'Converts AC from a charging station into pack DC.',
  Transmission: 'Single-speed reduction • 9:1 ratio.',
  Cooling: 'Transfers heat from the pack to ambient air.',
  'Charging port': 'AC or DC charging interface.',
  Stator: 'The stationary core supports the windings.',
  Rotor: 'The rotating core develops shaft torque.',
  Shaft: 'Transfers mechanical power to the load.',
  Windings: 'Copper coils produce the rotating field.',
  Bearing: 'Supports the shaft and maintains the air gap.',
  'Cooling fan': 'Moves air across the housing.',
};
const gridFields: Field[] = [
  ['thermal', 'Generator dispatch', 0, 150, 'MW'],
  ['industry', 'Industrial load', 0, 115, 'MW'],
  ['housing', 'Residential load', 0, 100, 'MW'],
  ['evLoad', 'EV load', 0, 30, 'MW'],
  ['impedance', 'Line impedance', 0.1, 2, '×', 0.05],
  ['pf', 'Load power factor', 0.6, 1, '', 0.01],
  ['cap', 'Compensation', 0, 50, 'MVAr'],
  ['storage', 'Battery dispatch', -20, 20, 'MW'],
  ['irr', 'Irradiance', 0, 1100, 'W/m²'],
  ['wind', 'Wind speed', 0, 30, 'm/s', 0.1],
];
const renewFields: Field[] = [
  ...gridFields.slice(-2),
  ['temp', 'Panel temperature', 0, 70, '°C'],
  ['area', 'PV area', 0, 420000, 'm²', 1000],
  ['size', 'Battery capacity', 20, 300, 'MWh'],
  ['limit', 'Storage limit', 0, 50, 'MW'],
  ['loading', 'Demand', 0, 170, '%'],
  gridFields[0],
];
export function Switches() {
  const { p, set, trip, operate, notice } = useSim(),
    [f, choose] = useState(Object.keys(faults)[0]);
  return (
    <>
      <small>Educational switching simulation only</small>
      <div className="buttons">
        {(['breaker', 'isolator'] as const).map((k) => (
          <button className="soft" key={k} onClick={() => operate(k)}>
            {p[k] ? 'Open' : 'Close'} {k}
          </button>
        ))}
      </div>
      {notice && (
        <p role="alert" className="bad">
          {notice}
        </p>
      )}
      <div className="row">
        Feeder{' '}
        <b className={grid(p).volts ? 'good' : 'bad'}>
          {grid(p).volts ? 'Energized' : p.fault ? 'Tripped' : 'Offline'}
        </b>
      </div>
      {p.fault ? (
        <>
          <p className="bad">
            {p.fault} · {fmt(tripCurrent(p), 2)} kA estimate · Relay{' '}
            {faults[p.fault][0]} operated. {faults[p.fault][2]}
          </p>
          <button
            className="soft"
            onClick={() => set({ fault: '' }, 'Fault cleared')}
          >
            Clear fault
          </button>
        </>
      ) : (
        <>
          <Select
            value={f}
            change={choose}
            options={Object.keys(faults)}
            label="Fault type"
          />
          <button className="danger soft" onClick={() => trip(f)}>
            Simulate fault
          </button>
        </>
      )}
      <Fields
        list={[
          ['voltage', 'Incoming voltage', 105, 155, 'kV'],
          ['loading', 'Transformer demand', 10, 160, '%'],
          gridFields[6],
        ]}
      />
    </>
  );
}
function Transport() {
  const { p, set } = useSim(),
    e = vehicle(p),
    [balance, bal] = useState(false),
    [cell, pick] = useState(0);
  return (
    <>
      <div className="buttons">
        {['Drive', 'AC', 'DC'].map((k) => (
          <button
            key={k}
            className={
              (p.charge ? p.charger : 'Drive') === k ? 'primary' : 'soft'
            }
            onClick={() =>
              set({
                charger: k,
                charge: k === 'Drive' ? 0 : k === 'AC' ? 11 : 125,
                speed: k === 'Drive' ? p.speed : 0,
              })
            }
          >
            {k === 'Drive' ? k : k + ' charge'}
          </button>
        ))}
      </div>
      <Values
        data={{
          'State of charge': fmt(p.carSoc, 2) + ' %',
          'Pack voltage': fmt(e.volts) + ' V',
          'Pack current': fmt(e.amps) + ' A',
          'Battery temperature': fmt(p.carTemp) + ' °C',
          'Pack power': fmt(e.kw, 2) + ' kW',
        }}
      />
      {p.charge ? (
        <>
          <Fields
            list={[
              ['charge', 'Charger', 1, p.charger === 'AC' ? 22 : 350, 'kW'],
              ['eff', 'Charging efficiency', 70, 100, '%'],
            ]}
          />
          <Values
            data={{
              'To full': fmt(e.time * 60) + ' min',
              'Estimated cost': '$' + fmt(e.cost, 2),
            }}
          />
          <small>Charge power (kW) vs state of charge</small>
          <Plot
            data={[
              Array.from(
                { length: 101 },
                (_, i) => vehicle({ ...p, carSoc: i }).kw * -1,
              ),
            ]}
            x={(i) => i + '%'}
          />
        </>
      ) : (
        <>
          <Select
            label="Drive mode"
            value={p.mode}
            options={['Eco', 'Normal', 'Sport']}
            change={(mode) => set({ mode })}
          />
          <Fields
            list={[
              ['gas', 'Accelerator', 0, 100, '%'],
              ['brake', 'Brake', 0, 100, '%'],
              ['speed', 'Vehicle speed', 0, 220, 'km/h'],
              ['slope', 'Road gradient', -15, 15, '%'],
              ['cargo', 'Payload', 0, 750, 'kg'],
            ]}
          />
          <Values
            data={{
              'Traction motor': fmt(e.rpm, 0) + ' rpm',
              'Net torque': fmt(e.torque) + ' N·m',
              Regeneration: fmt(e.regen) + ' kW',
              'Est. range': fmt(e.range, 0) + ' km',
              Consumption: fmt(e.wh, 0) + ' Wh/km',
            }}
          />
        </>
      )}
      <Fields
        list={[
          ['kwh', 'Pack capacity', 25, 140, 'kWh'],
          ['ambient', 'Ambient', -15, 45, '°C'],
          ['carSoc', 'Set charge', 0, 100, '%', 0.01],
        ]}
      />
      <h3>Cell groups</h3>
      <div className="cells">
        {Array.from({ length: 24 }, (_, i) => (
          <button
            className={cell === i ? 'chosen' : ''}
            key={i}
            onClick={() => pick(i)}
            style={{ opacity: 0.55 + p.carSoc / 250 }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <small>
        Group {cell + 1} ·{' '}
        {fmt(clip(p.carSoc + (balance ? 0 : Math.sin(cell) * 0.89)), 2)}% ·{' '}
        {fmt(p.carTemp + Math.cos(cell) * 0.5)} °C
      </small>
      <button className="soft" onClick={() => bal(!balance)}>
        {balance ? 'Restore offsets' : 'Balance groups'}
      </button>
    </>
  );
}
function Drives() {
  const { p, set } = useSim(),
    m = motor(p);
  const dc = ['DC motor', 'Brushless DC'].includes(p.machine);
  return (
    <>
      <Select
        label="Machine"
        value={p.machine}
        options={motors}
        change={(machine) => set({ machine, drive: false })}
      />
      {p.machine !== 'Transformer' && !dc && (
        <button className="soft" onClick={() => set({ drive: !p.drive })}>
          V/f drive · {p.drive ? 'On' : 'Off'}
        </button>
      )}
      <Fields
        list={[
          ['supply', 'Supply voltage', 100, 690, 'V'],
          ...(dc
            ? [['duty', 'PWM duty', 10, 100, '%'] as Field]
            : p.drive
              ? [
                  ['reference', 'Speed reference', 100, 3000, 'rpm'] as Field,
                  ['ratio', 'V/f ratio', 2, 12, 'V/Hz', 0.1] as Field,
                ]
              : [['hz', 'Frequency', 10, 100, 'Hz'] as Field]),
          [
            'load',
            p.machine === 'Transformer' ? 'Electrical load' : 'Mechanical load',
            0,
            150,
            '%',
          ],
        ]}
      />
      {p.machine === 'Transformer' ? (
        <Values
          data={{
            'Secondary (4:1)': fmt(m.v / 4) + ' V',
            'Input power': fmt(m.input) + ' kW',
            'Output power': fmt(m.output) + ' kW',
          }}
        />
      ) : (
        <>
          <Fields
            list={[
              ['torque', 'Rated torque', 10, 220, 'N·m'],
              ...(dc ? [] : [['poles', 'Poles', 2, 12, '', 2] as Field]),
            ]}
          />
          {!dc && (
            <small>
              Two arrows trace the synchronous field at reduced visual speed.
            </small>
          )}
          <Values
            data={{
              ...(!dc
                ? {
                    Synchronous: fmt(m.ns) + ' rpm',
                    Slip: fmt(m.slip, 2) + ' %',
                  }
                : {}),
              'Rotor speed': fmt(m.rpm) + ' rpm',
              'Shaft torque': fmt(m.torque) + ' N·m',
              Input: fmt(m.input, 2) + ' kW',
              Output: fmt(m.output, 2) + ' kW',
              Efficiency: fmt(m.efficiency) + ' %',
              Current: fmt(m.current) + ' A',
            }}
          />
        </>
      )}
    </>
  );
}
export function GridData({ renew = false }: { renew?: boolean }) {
  const { p, set } = useSim(),
    g = grid(p);
  return (
    <>
      <Values
        data={
          renew
            ? {
                Solar: fmt(g.solar) + ' MW',
                Wind: fmt(g.wind) + ' MW',
                Renewables: fmt(g.ren) + ' MW',
                Penetration: fmt(g.share) + ' %',
                'Avoided CO₂': fmt(g.co2) + ' t/h',
                Battery: fmt(p.soc, 2) + ' %',
                'Storage (+ out)': fmt(g.batt) + ' MW',
              }
            : {
                'Active demand': fmt(g.demand) + ' MW',
                Reactive: fmt(g.q) + ' MVAr',
                Apparent: fmt(g.s) + ' MVA',
                'Bus voltage': fmt(g.volts, 2) + ' kV',
                Current: fmt(g.amps) + ' A',
                'Line loading': fmt(g.line) + ' %',
                Transformer: fmt(g.load) + ' %',
                'Power factor': fmt(g.powerFactor, 3),
                Losses: fmt(g.loss, 2) + ' MW',
              }
        }
      />
      <Values
        data={{
          Generation: fmt(g.gen) + ' MW',
          Frequency: fmt(g.freq, 2) + ' Hz',
          'Net surplus': fmt(g.net, 2) + ' MW',
          [g.exchange < 0 ? 'Export' : 'Import']:
            fmt(Math.abs(g.exchange), 2) + ' MW',
        }}
      />
      {g.line > 100 && (
        <p className="bad">
          Line overload · Demand exceeds the 650 A teaching limit.
        </p>
      )}
      <div className="buttons">
        <button className="soft" onClick={() => set({ island: !p.island })}>
          {p.island ? 'Islanded' : 'Grid connected'}
        </button>
        <button className="soft" onClick={() => set({ auto: !p.auto })}>
          {p.auto ? 'Auto' : 'Manual'} storage
        </button>
      </div>
      {renew && (
        <button className="soft" onClick={() => set({ day: !p.day })}>
          Day cycle · {p.day ? 'On' : 'Off'}
        </button>
      )}
      <Fields
        list={(renew ? renewFields : gridFields).filter(
          (a) => a[0] !== 'storage' || !p.auto,
        )}
      />
    </>
  );
}
export default function Workspace(props: Props) {
  const { page, selected, cut, setCut, explode, setExplode } = props,
    { p, history, reset } = useSim(),
    g = grid(p);
  const [diagram, show] = useState(false),
    [scene, load] = useState('Normal operation');
  if (page === 8) return <Circuits />;
  if ([5, 7, 10].includes(page)) return <Tools page={page} />;
  if (page >= 9) return <Extras {...props} modal="" />;
  const mode =
    page === 1
      ? 'yard'
      : page === 3
        ? 'ev'
        : page === 4
          ? p.machine === 'Transformer'
            ? 'tx'
            : 'machine'
          : 'city';
  const m = Array.from({ length: 61 }, (_, i) =>
    motor({ ...p, load: i * 2.5 }),
  );
  const ev = vehicle(p);
  return (
    <div className="lab">
      <div className="labmain">
        <div className="toolbar">
          {page === 1 && (
            <button className="soft" onClick={() => show(!diagram)}>
              {diagram ? '3D substation' : 'Single-line diagram'}
            </button>
          )}
          {[1, 3, 4].includes(page) && (
            <button className="soft" onClick={() => setCut(!cut)}>
              {cut ? 'Restore casing' : 'Cutaway'}
            </button>
          )}
          {mode === 'machine' && (
            <button className="soft" onClick={() => setExplode(!explode)}>
              {explode ? 'Assemble' : 'Explode'}
            </button>
          )}
          {mode === 'city' && (
            <Select
              value={scene}
              options={Object.keys(scenarios)}
              change={(s) => {
                load(s);
                reset(scenarios[s], s);
              }}
            />
          )}
          <small>
            {page === 1
              ? '132 / 33 kV · TR-01'
              : page === 4
                ? p.machine
                : page === 3
                  ? 'Electric drivetrain'
                  : 'Two-bus AC model'}
          </small>
        </div>
        {page === 1 && diagram ? (
          <div className="panel relative">
            <SLD choose={props.select} />
            <Playback />
          </div>
        ) : (
          <Scene {...props} mode={mode} />
        )}
        {page === 4 ? (
          <div className="miniplots">
            {[
              'Torque vs speed',
              'Speed · rpm',
              'Efficiency · %',
              'Current · A',
            ].map((name, i) => (
              <section key={name} className="panel">
                <small>{name}</small>
                <Plot
                  data={[
                    [
                      m.map((a) => a.torque),
                      history.slice(-60).map((a) => a.rpm),
                      m.map((a) => a.efficiency),
                      m.map((a) => a.current),
                    ][i],
                  ]}
                  x={(n) =>
                    i === 0
                      ? fmt(m[n].rpm, 0)
                      : i === 1
                        ? n - 59 + 's'
                        : fmt(n * 2.5, 0) + '%'
                  }
                />
              </section>
            ))}
          </div>
        ) : (
          <div className="panel summary">
            {Object.entries(
              page === 3
                ? {
                    'Vehicle speed': fmt(p.speed) + ' km/h',
                    Battery: fmt(p.carSoc, 2) + '%',
                    'Pack power': fmt(ev.kw) + ' kW',
                    Regeneration: fmt(ev.regen) + ' kW',
                  }
                : {
                    Generation: fmt(g.gen) + ' MW',
                    Demand: fmt(g.demand) + ' MW',
                    'Bus voltage': fmt(g.volts, 2) + ' kV',
                    Frequency: fmt(g.freq, 2) + ' Hz',
                  },
            ).map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      <section className="panel stack scroll">
        <h2>
          {
            [
              '',
              'Switchgear',
              'Network controls',
              'Vehicle controls',
              'Machine controls',
              '',
              'Microgrid',
            ][page]
          }
        </h2>
        {selected && (
          <div className="note">
            <strong>{selected}</strong>
            <p>
              {info[selected] || 'Connected to the common distribution bus.'}
            </p>
          </div>
        )}
        {page === 1 ? (
          <Switches />
        ) : page === 3 ? (
          <Transport />
        ) : page === 4 ? (
          <Drives />
        ) : (
          <GridData renew={page === 6} />
        )}
      </section>
    </div>
  );
}
