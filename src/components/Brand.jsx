export function Seal({ size = 44, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="WEIMING">
      <rect x="2" y="2" width="60" height="60" rx="8" style={{ fill: 'var(--accent)' }} />
      <rect x="7" y="7" width="50" height="50" rx="4" fill="none" style={{ stroke: 'var(--on-accent)', opacity: 0.55 }} strokeWidth="1.5" />
      <text
        x="32"
        y="34"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="34"
        fontWeight="700"
        style={{ fill: 'var(--on-accent)', fontFamily: 'var(--font-display)' }}
      >
        唯
      </text>
    </svg>
  );
}

export function Logo({ size = 52 }) {
  return (
    <div className="brand">
      <Seal size={size} />
      <div className="brand__text">
        <span className="brand__name">WEIMING</span>
        <span className="brand__cn">唯明</span>
      </div>
    </div>
  );
}
