import { Kind } from '../models/circuit';
import { SymbolPath } from './Symbols';
import { topologies } from '../models/equations';

export default function ConverterDiagram({ k, r }: { k: number; r: number }) {
  function part(
    kind: Kind | 'AC',
    x: number,
    y: number,
    u: number,
    v: number,
    label = '',
    dx = 0,
    dy = -27,
  ) {
    const a = (Math.atan2(v - y, u - x) * 180) / Math.PI;
    const len = Math.hypot(u - x, v - y),
      scale = Math.min(0.84, len / 120);
    return (
      <g transform={`translate(${(x + u) / 2} ${(y + v) / 2})`}>
        <g transform={`rotate(${a})`} style={{ color: '#f6f9f3' }}>
          <path
            d={`M${-len / 2} 0H${-scale * 60}M${scale * 60} 0H${len / 2}`}
          />
          <g transform={`scale(${scale})`} stroke="none">
            <SymbolPath kind={kind} closed={false} />
          </g>
        </g>
        {label && (
          <text x={dx} y={dy}>
            {label}
          </text>
        )}
      </g>
    );
  }
  const dot = (x: number, y: number) => (
    <circle cx={x} cy={y} r={3.6} fill="currentColor" stroke="none" />
  );
  const inv = k === 6 || k === 7;
  return (
    <svg
      role="img"
      aria-label={topologies[k] + ' simplified schematic'}
      className="diagram topology"
      viewBox="0 0 660 220"
      stroke="currentColor"
      strokeWidth="2.2"
      fill="none"
    >
      {k === 0 && (
        <>
          {part('AC', 66, 42, 66, 182, 'AC', -40, 5)}
          <path d="M66 42H176M296 42H568 M66 182H568" />
          {part('Diode', 176, 42, 296, 42, 'D1')}
        </>
      )}
      {k === 1 && (
        <>
          {part('AC', 66, 42, 66, 112, 'AC', -31, 5)}
          {part('AC', 66, 112, 66, 182, 'AC', -31, 5)}
          <path d="M66 42H125 M66 182H125 M245 42H568 M245 182H298V42 M66 112H290Q298 100 306 112H351V182H568" />
          {dot(66, 112)}
          {dot(298, 42)}
          {part('Diode', 125, 42, 245, 42, 'D1')}
          {part('Diode', 125, 182, 245, 182, 'D2')}
        </>
      )}
      {k === 2 && (
        <>
          {part('AC', 66, 42, 66, 182, 'AC', -40, 5)}
          <path d="M66 42H113V112H180 M66 182H133V152H172Q180 139 188 152H326V112 M180 26H568 M180 198H568" />
          {[180, 326].map((x, i) => (
            <g key={x}>
              {part('Diode', x, 112, x, 26, 'D' + (i + 1), 32, 4)}
              {part('Diode', x, 198, x, 112, 'D' + (i + 3), 32, 4)}
              {dot(x, 112)}
              {i === 1 && (
                <>
                  {dot(x, 26)}
                  {dot(x, 198)}
                </>
              )}
            </g>
          ))}
        </>
      )}
      {k >= 3 && part('Source', 66, 42, 66, 182, 'DC', -38, 5)}
      {k >= 3 && !inv && (
        <>
          <path d="M66 42H114 M234 42H254 M66 182H568" />
          {part(
            k === 4 ? 'Inductor' : 'Switch',
            114,
            42,
            234,
            42,
            k === 4 ? 'L1' : 'Q1',
          )}
          {k === 8 ? (
            <path d="M254 42H568" />
          ) : (
            <>
              {dot(254, 42)}
              {dot(254, 182)}
              {k === 3
                ? part('Diode', 254, 182, 254, 42, 'D1', 33, 5)
                : part(
                    k === 4 ? 'Switch' : 'Inductor',
                    254,
                    42,
                    254,
                    182,
                    k === 4 ? 'Q1' : 'L1',
                    36,
                    5,
                  )}
              {k === 3
                ? part('Inductor', 254, 42, 395, 42, 'L1')
                : part(
                    'Diode',
                    k === 5 ? 395 : 254,
                    42,
                    k === 5 ? 254 : 395,
                    42,
                    'D1',
                  )}
              <path d="M395 42H568" />
            </>
          )}
        </>
      )}
      {inv ? (
        <>
          {[174, 454, ...(k === 7 ? [310] : [])].map((x, i) => (
            <g key={x}>
              {part('Switch', x, 42, x, 112, 'Q' + (2 * i + 1), 31, 5)}
              {part('Switch', x, 112, x, 182, 'Q' + (2 * i + 2), 31, 5)}
              {dot(x, 112)}
              {dot(x, 42)}
              {dot(x, 182)}
              {k === 7 && (
                <>
                  <path d={`M${x} 112h44`} />
                  <text x={56} y={117} transform={`translate(${x} 0)`}>
                    {['A', 'C', 'B'][i]}
                  </text>
                </>
              )}
            </g>
          ))}
          <path d="M66 42H454 M66 182H454" />
          {k === 6 ? (
            part('Resistor', 174, 112, 454, 112, r + ' Ω')
          ) : (
            <text x="594" y="117">
              3φ output
            </text>
          )}
        </>
      ) : (
        <>
          {part(
            'Resistor',
            568,
            k === 2 ? 26 : 42,
            568,
            k === 2 ? 198 : 182,
            r + ' Ω',
            53,
            5,
          )}
          {k !== 8 && (
            <>
              {part(
                'Capacitor',
                445,
                k === 2 ? 26 : 42,
                445,
                k === 2 ? 198 : 182,
                'C1',
                -39,
                5,
              )}
              {dot(445, k === 2 ? 26 : 42)}
              {dot(445, k === 2 ? 198 : 182)}
            </>
          )}
        </>
      )}
    </svg>
  );
}
