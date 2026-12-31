'use client';

/*
 * Tiny dependency-free charts (pure SVG/CSS) for the Round 4 redesign.
 * Every value is derived from real records by the caller — these
 * components only render what they are given, with empty-safe fallbacks.
 */

export function MiniBars({ values = [], tone = 'forest', height = 44, highlightLast = true }) {
  const max = Math.max(1, ...values.map((v) => Number(v) || 0));
  const tones = {
    forest: 'bg-primary-800',
    lime: 'bg-accent',
    amber: 'bg-warning',
    rose: 'bg-danger',
    muted: 'bg-primary-300',
  };
  if (!values.length) return <div style={{ height }} aria-hidden="true" />;
  return (
    <div className="flex items-end gap-1.5" style={{ height }} role="img" aria-label="Mini bar chart">
      {values.map((v, i) => {
        const n = Number(v) || 0;
        const last = i === values.length - 1;
        return (
          <div
            key={i}
            title={String(n)}
            className={`flex-1 min-w-2 rounded-t-md transition-[height] duration-500 ${
              highlightLast && last ? tones[tone] || tones.forest : 'bg-primary-200'
            }`}
            style={{ height: `${Math.max(8, (n / max) * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

export function Sparkline({ values = [], stroke = '#b9f26d', height = 48 }) {
  const nums = values.map((v) => Number(v) || 0);
  if (nums.length < 2) return <div style={{ height }} aria-hidden="true" />;
  const max = Math.max(1, ...nums);
  const min = Math.min(0, ...nums);
  const range = max - min || 1;
  const w = 160;
  const h = 48;
  const pts = nums.map((n, i) => [
    (i / (nums.length - 1)) * (w - 8) + 4,
    h - 5 - ((n - min) / range) * (h - 12),
  ]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `4,${h} ${line} ${w - 4},${h}`;
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ height }} className="w-full" role="img" aria-label="Trend sparkline" preserveAspectRatio="none">
      <polygon points={area} fill={stroke} opacity="0.16" />
      <polyline points={line} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3.5" fill={stroke} stroke="#062a1f" strokeWidth="1.5" />
    </svg>
  );
}

const DONUT_COLORS = ['#0a3d2c', '#b9f26d', '#4e7d5e', '#d3e5d7', '#87560c', '#2a5ca8', '#c92c2e', '#858b87'];

export function Donut({ segments = [], size = 132, centerLabel, centerValue }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label="Distribution chart">
      <svg viewBox="0 0 132 132" width={size} height={size} className="-rotate-90">
        <circle cx="66" cy="66" r={r} fill="none" stroke="#eef3ec" strokeWidth="17" />
        {total > 0 &&
          segments.map((seg, i) => {
            const frac = (Number(seg.value) || 0) / total;
            const dash = frac * c;
            const el = (
              <circle
                key={seg.label || i}
                cx="66"
                cy="66"
                r={r}
                fill="none"
                stroke={seg.color || DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="17"
                strokeDasharray={`${Math.max(0, dash - 2)} ${c - dash + 2}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              >
                <title>{`${seg.label}: ${seg.value}`}</title>
              </circle>
            );
            offset += dash;
            return el;
          })}
      </svg>
      {(centerValue !== undefined || centerLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-xl font-bold text-ink tabular-nums leading-6">{centerValue}</span>
          {centerLabel && <span className="text-[11px] font-medium text-muted leading-4">{centerLabel}</span>}
        </div>
      )}
    </div>
  );
}

export function Legend({ segments = [] }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return (
    <ul className="space-y-2 min-w-0">
      {segments.map((seg, i) => (
        <li key={seg.label || i} className="flex items-center gap-2 text-sm">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ background: seg.color || DONUT_COLORS[i % DONUT_COLORS.length] }}
            aria-hidden="true"
          />
          <span className="text-secondary truncate flex-1">{seg.label}</span>
          <span className="font-bold text-ink tabular-nums">{seg.value}</span>
          <span className="text-xs text-muted tabular-nums w-10 text-right">
            {total ? `${Math.round(((Number(seg.value) || 0) / total) * 100)}%` : '—'}
          </span>
        </li>
      ))}
    </ul>
  );
}
