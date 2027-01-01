import ConverterDiagram from './ConverterDiagram';
import { useState } from 'react';
import {
  calculate,
  converter,
  formulas,
  mechanisms,
  relayTime,
  topologies,
} from '../models/equations';
import { sim, fmt, useSim, stamp } from '../models/store';
import {
  Select,
  Values,
  Plot,
  Range,
  Fields,
  mint,
  blue,
  gold,
} from './shared';
import { Playback } from './Scene';
function Calculator() {
  const [id, select] = useState(0),
    [fields, edit] = useState(formulas[0][2].map(String));
  const [name, labels, , formula, unit, , note] = formulas[id],
    answer = calculate(id, fields);
  return (
    <div className="tools scroll">
      <section className="panel stack">
        <small>ENGINEERING WORKSHEET</small>
        <h2>{name}</h2>
        {labels.map((l, i) => (
          <label className="row" key={l}>
            {l}
            <input
              type="number"
              step="any"
              value={fields[i]}
              onChange={(e) =>
                edit(fields.map((s, k) => (i === k ? e.target.value : s)))
              }
            />
          </label>
        ))}
        <div className="note">
          <h3>01　Formula</h3>
          <code>{formula}</code>
        </div>
        {Number.isFinite(answer) ? (
          <>
            <h3>02　Substitution</h3>
            <code>
              {formula.replace(
                /[A-Za-zη₁₂]+/g,
                (() => {
                  const symbols = new Map<string, string>();
                  return (s: string) => {
                    if (!symbols.has(s)) symbols.set(s, fields[symbols.size]);
                    return symbols.get(s)!;
                  };
                })(),
              )}
            </code>
            <div className="note">
              <small>03　RESULT</small>
              <h2 className="good">
                {Number(answer.toPrecision(7))} {unit}
              </h2>
              <p>{note}</p>
            </div>
          </>
        ) : (
          <p className="bad">
            Enter finite positive values. Ratios must be at most one and pole
            counts must be even.
          </p>
        )}
      </section>
      <aside className="panel stack scroll">
        {formulas.map(([label, , v], i) => (
          <button
            key={label}
            className={i === id ? 'primary' : 'soft'}
            onClick={() => {
              edit(v.map(String));
              select(i);
            }}
          >
            {label}
          </button>
        ))}
      </aside>
    </div>
  );
}
function Electronics() {
  const [k, pick] = useState(3),
    [values, write] = useState([48, 20, 2, 55, 680, 4]);
  const [u, r, f, d, c, l] = values,
    model = converter(k, u, r, f, d / 100, c, l);
  const rect = k < 3,
    inv = k === 6 || k === 7;
  const names = ['Input voltage', 'Output voltage', 'Switching pulse'];
  return (
    <div className="tools">
      <div className="sheet">
        <div className="panel stack">
          <div className="row">
            <h2>{topologies[k]}</h2>
            <Playback />
          </div>
          <ConverterDiagram k={k} r={r} />
          <small>
            {rect
              ? 'Ideal diodes • unfiltered output, separate reservoir ripple estimate'
              : inv
                ? 'Bipolar PWM / line voltage • 50 Hz reference. High switching rates are undersampled.'
                : 'Ideal switches • continuous conduction • first-order ripple estimate'}
          </small>
        </div>
        {(['input', 'out', 'pulse'] as const).map((key, i) => (
          <div key={key} className="panel stack">
            <h3>
              {names[i]} {i !== 2 && '· V'}
            </h3>
            <Plot
              data={[model.samples.map((s) => s[key])]}
              colors={[[blue, mint, gold][i]]}
              x={(n) => fmt((n * model.ms) / 600, 2) + ' ms'}
            />
          </div>
        ))}
      </div>
      <div className="panel stack scroll">
        <Select
          label="Topology"
          value={topologies[k]}
          change={(s) => pick(topologies.indexOf(s))}
          options={topologies}
        />
        {[
          'Input · peak V',
          'Load · Ω',
          'Switching · kHz',
          'Duty / modulation · %',
          'Capacitance · μF',
          'Inductance · mH',
        ].map((name, i) =>
          (rect && [2, 3, 5].includes(i)) ||
          (k >= 6 && i >= 4) ||
          (i === 5 && k > 3) ? null : (
            <Range
              key={name}
              name={name}
              value={values[i]}
              min={[1, 2, 0.2, 5, 50, 1][i]}
              max={[240, 200, 10, 95, 3000, 80][i]}
              step={i === 2 ? 0.1 : 1}
              change={(v) => write(values.map((a, j) => (j === i ? v : a)))}
            />
          ),
        )}
        <Values
          data={{
            'Average output': fmt(model.dc, 2) + ' V',
            ...(k < 6 ? { 'Est. ripple': fmt(model.ripple, 3) + ' Vpp' } : {}),
            'Ideal efficiency': '100%',
            'RMS load power':
              fmt(model.samples.reduce((a, s) => a + s.out ** 2 / r, 0) / 601) +
              ' W',
          }}
        />
        {model.ripple > Math.abs(model.dc) * 0.3 && (
          <p className="bad">
            Large ripple · the small-ripple approximation is unreliable here.
          </p>
        )}
      </div>
    </div>
  );
}
function Protection() {
  const { p, set, log, operate } = useSim(),
    [id, choose] = useState(0);
  const [testResult, announceResult] = useState({ text: '', revision: 0 });
  const [name, field, unit, , , principle] = mechanisms[id];
  const time = relayTime(id, p.pickup, p.testI, p.multiplier),
    max = [5000, 500, 800, 50, 55, 180][id];
  const series = Array.from({ length: 151 }, (_, k) =>
    Math.min(
      10,
      relayTime(
        id,
        p.pickup,
        id === 4 ? 40 + k / 10 : (max * (k + 1)) / 151,
        p.multiplier,
      ),
    ),
  );
  return (
    <div className="tools">
      <div className="sheet">
        <div className="panel stack">
          <div className="row">
            <h2>{name}</h2>
            <Playback />
          </div>
          <p>{principle}</p>
          <small>
            Operating time (s) vs {field.toLowerCase()} ({unit}) · 10 s cap
            includes no pickup
          </small>
          <Plot
            data={[series]}
            x={(i) => fmt(id === 4 ? 40 + i / 10 : (max * (i + 1)) / 151)}
          />
        </div>
        <div className="panel stack">
          <h3>Protection timeline</h3>
          {log.slice(0, 15).map((e, i) => (
            <p key={i}>
              {stamp(e.time)}　{e.name}
            </p>
          ))}
        </div>
      </div>
      <div className="panel stack scroll">
        <Select
          label="Relay"
          options={mechanisms.map((m) => m[0])}
          value={name}
          change={(s) => {
            const i = mechanisms.findIndex((m) => m[0] === s);
            choose(i);
            set({ pickup: mechanisms[i][3], testI: mechanisms[i][4] });
          }}
        />
        <Fields
          list={[
            [
              'pickup',
              'Pickup',
              id === 4 ? 40 : 1,
              max,
              unit,
              id === 4 ? 0.1 : 1,
            ],
            [
              'testI',
              'Test ' + field,
              id === 4 ? 40 : 1,
              max,
              unit,
              id === 4 ? 0.1 : 1,
            ],
            [
              'multiplier',
              id < 2 ? 'Time multiplier' : 'Delay',
              0.01,
              1,
              '',
              0.01,
            ],
          ]}
        />
        <Values
          data={{
            Relay: Number.isFinite(time) ? 'Picked up' : 'Idle',
            Delay: Number.isFinite(time) ? fmt(time, 3) + ' s' : 'No trip',
            Breaker: p.breaker ? 'Closed' : 'Open',
          }}
        />
        <button
          className="primary"
          onClick={() => {
            if (!p.breaker) {
              announceResult((previous) => ({ ...previous, text: '' }));
              operate('breaker');
              return;
            }
            const note =
              name +
              (isFinite(time)
                ? ' · simulated trip after ' + fmt(time, 3) + ' s'
                : ' · below pickup');
            set({ breaker: !isFinite(time) }, note);
            announceResult((previous) => ({
              text: note,
              revision: previous.revision + 1,
            }));
          }}
        >
          {p.breaker ? 'Run protection test' : 'Reclose breaker'}
        </button>
        <p className="live-notice" role="status">
          {sim().notice}
        </p>
        <small>
          Educational secondary injection. The calculated delay is logged
          immediately. Clear any active feeder fault in the substation
          simulator.
        </small>
      </div>
      <p
        className="live-result"
        role="status"
        aria-label="Protection test result"
      >
        {/* Replace the child on every test, even when its result is unchanged. */}
        <span key={testResult.revision}>{testResult.text}</span>
      </p>
    </div>
  );
}
export default function Tools({ page }: { page: number }) {
  return page === 10 ? (
    <Calculator />
  ) : page === 7 ? (
    <Protection />
  ) : (
    <Electronics />
  );
}
