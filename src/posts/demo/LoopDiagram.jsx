const STEPS = [
  { label: 'Change', x: 16 },
  { label: 'See', x: 196, active: true },
  { label: 'Decide', x: 376 },
];

/** Sample diagram for the demo post: change, see, decide, repeat. */
export default function LoopDiagram() {
  return (
    <svg
      className="diagram"
      viewBox="0 0 520 186"
      role="img"
      aria-label="A loop of three steps: change, see, decide, then back to change."
    >
      <g fill="none" stroke="currentColor" strokeWidth="1">
        {STEPS.map((step) => (
          <rect
            key={step.label}
            x={step.x + 0.5}
            y="40.5"
            width="128"
            height="56"
            fill={step.active ? 'currentColor' : 'none'}
          />
        ))}
        <path d="M144 68h52M188 62l8 6-8 6M324 68h52M368 62l8 6-8 6" />
        <path d="M440 96v54H80V96M74 104l6-8 6 8" strokeDasharray="3 4" />
      </g>
      {STEPS.map((step) => (
        <text
          key={step.label}
          x={step.x + 64}
          y="74"
          textAnchor="middle"
          fontSize="18"
          letterSpacing="-0.3"
          style={{ fill: step.active ? 'var(--paper)' : 'currentColor' }}
        >
          {step.label}
        </text>
      ))}
      <text x="260" y="177" textAnchor="middle" fontSize="15" style={{ fill: 'var(--ink-muted)' }}>
        repeat
      </text>
    </svg>
  );
}
