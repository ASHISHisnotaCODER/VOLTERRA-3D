import {
  Activity,
  ChartSpline,
  AudioWaveform,
  BatteryCharging,
  ChartNoAxesCombined,
  ChevronRight,
  CircleGauge,
  Factory,
  HeartPulse,
  Leaf,
  Radio,
  Sun,
  TrendingDown,
  Wind,
  Zap,
} from 'lucide-react';
import { grid } from '../models/physics';
import { useSim, fmt } from '../models/store';
import { Plot, mint, gold, blue, purple } from './shared';
export default function Metrics({
  go,
  trends,
}: {
  go: (s: string) => void;
  trends: () => void;
}) {
  const { p, history: h } = useSim(),
    g = grid(p);
  const list = [
    [AudioWaveform, 'Grid Frequency', fmt(g.freq, 2), 'Hz'],
    [Zap, 'Bus Voltage', fmt(g.volts, 2), 'kV'],
    [CircleGauge, 'Power Factor', fmt(g.powerFactor, 3), ''],
    [TrendingDown, 'Transmission Loss', fmt(g.loss, 2), 'MW'],
    [Leaf, 'Renewable Share', fmt(g.share), '%'],
    [HeartPulse, 'Grid Health', fmt(g.health, 0), '%'],
  ] as const;
  const mix = [
    [Factory, 'Thermal', g.thermal, mint],
    [Wind, 'Wind', g.wind, blue],
    [Sun, 'Solar', g.solar, gold],
    [BatteryCharging, 'Storage', Math.max(0, g.batt), purple],
  ] as const;
  let offset = 0;
  return (
    <>
      <aside className="metrics">
        <section className="panel systems">
          <div className="row">
            <h3>Power balance</h3>
            <Radio size={18} color={mint} />
          </div>
          {(['gen', 'demand'] as const).map((key, i) => {
            const Icon = i ? ChartNoAxesCombined : Zap;
            return (
              <button
                onClick={() => go('Power Grid')}
                className="total"
                key={key}
              >
                <div>
                  <span style={{ color: i ? blue : mint }}>
                    <Icon size={15} fill={i ? 'none' : mint} />
                    {i ? 'Demand' : 'Generation'}
                  </span>
                  <strong>
                    {fmt(g[key], 2)} <small>MW</small>
                  </strong>
                </div>
                <Plot
                  mini
                  data={[
                    h
                      .slice(-330)
                      .filter((_, i) => i % 5 === 0)
                      .map((s) => s[key]),
                  ]}
                  colors={[i ? blue : mint]}
                />
              </button>
            );
          })}
          <Plot
            data={['gen', 'demand'].map((k) =>
              h
                .filter((_, i) => i % 6 === 0)
                .map((r) => r[k as 'gen' | 'demand']),
            )}
            labels={['Generation', 'Demand']}
            x={(i) =>
              new Date(43200000 + h[i * 6].t * 1000).toISOString().slice(11, 16)
            }
            unit="MW"
            precision={0}
          />
          <button className="chartLink" onClick={trends}>
            <ChartSpline />
            Historical trends
            <ChevronRight />
          </button>
        </section>
        <section className="panel mix">
          <div className="row">
            <h3>Generation mix</h3>
            <button
              aria-label="Explore renewables"
              onClick={() => go('Renewable Energy')}
            >
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="mixbody">
            <div className="donut">
              <svg viewBox="0 0 100 100">
                {mix.map(([, k, v, c]) => {
                  const len = g.gen ? (v / g.gen) * 100 : 0;
                  offset += len;
                  return (
                    <circle
                      key={k}
                      cx={50}
                      cy={50}
                      r={43}
                      stroke={c}
                      fill="none"
                      pathLength={100}
                      strokeWidth={10}
                      strokeDasharray={Math.max(0, len - 1) + ' 101'}
                      strokeDashoffset={len - offset}
                    />
                  );
                })}
              </svg>
              <div>
                <b>{fmt(g.gen, 1)}</b>
                <small>MW</small>
              </div>
            </div>
            <div>
              {mix.map(([Icon, k, v, c]) => (
                <div key={k} className="row">
                  <span>
                    <Icon color={c} />
                    {k}
                  </span>
                  <b>{fmt(g.gen ? (v * 100) / g.gen : 0, 1)}%</b>
                </div>
              ))}
            </div>
          </div>
        </section>
      </aside>
      <div className="stats">
        {list.map(([Icon, label, n, unit]) => (
          <div key={label} className="row">
            <span>
              <Icon />
              {label}
            </span>
            <b
              className={
                label === 'Grid Health' ? (g.health > 90 ? 'good' : 'bad') : ''
              }
            >
              {n} <small>{unit}</small>
            </b>
          </div>
        ))}
      </div>
    </>
  );
}
