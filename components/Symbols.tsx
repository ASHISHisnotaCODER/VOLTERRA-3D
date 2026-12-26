import { Kind } from '../models/circuit';
export function SymbolPath({
  kind,
  closed = true,
}: {
  kind: Kind | 'AC';
  closed?: boolean;
}) {
  const circle = ['Source', 'Voltmeter', 'Ammeter', 'AC'].includes(kind);
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.8"
    >
      {circle && (
        <>
          <path d="M-60 0H-26 M26 0H60" />
          <circle r="26" />
        </>
      )}
      {kind === 'Source' && <path d="M-17 0H-5M-11 -6V6 M11 -6V6" />}
      {kind === 'AC' && <path d="M-17 0Q-8 -22 0 0T17 0" />}
      {kind === 'Resistor' && (
        <path d="M-60 0H-37L-31 -14L-19 14L-7 -14L5 14L17 -14L29 14L36 0H60" />
      )}
      {kind === 'Capacitor' && (
        <path d="M-60 0H-8M-8 -25V25 M8 -25V25 M8 0H60" />
      )}
      {kind === 'Diode' && (
        <>
          <path d="M-60 0H-18 M18 0H60 M18 -21V21" />
          <path d="M-18 -21V21L18 0Z" fill="currentColor" />
        </>
      )}
      {kind === 'Inductor' && (
        <path d="M-60 0H-38a9.5 15 0 0 1 19 0a9.5 15 0 0 1 19 0a9.5 15 0 0 1 19 0a9.5 15 0 0 1 19 0H60" />
      )}
      {kind === 'Switch' && (
        <>
          <path d="M-60 0H-27M27 0H60" />
          <circle cx="-22" r="5" />
          <circle cx="22" r="5" />
          <path d={closed ? 'M-17 0H17' : 'M-18 -3L18 -25'} />
        </>
      )}
      {kind === 'Ground' && <path d="M0 0V29 M-24 29H24 M-15 38H15 M-6 47H6" />}
    </g>
  );
}
export function Glyph({ kind }: { kind: Kind }) {
  return (
    <svg aria-hidden="true" viewBox="-63 -35 126 70" className="glyph">
      <g
        transform={
          kind === 'Ground'
            ? 'translate(0 -25)'
            : kind === 'Source'
              ? 'rotate(90) scale(.58)'
              : ''
        }
      >
        <SymbolPath kind={kind} closed={false} />
      </g>
      {['Voltmeter', 'Ammeter'].includes(kind) && (
        <text fill="currentColor" fontSize="32" y="11" textAnchor="middle">
          {kind[0]}
        </text>
      )}
    </svg>
  );
}
