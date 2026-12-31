'use client';

/*
 * InterioSync logo — full wordmark lockup (Round 5).
 * A compact solid forest tile (lime pillar + white curve, no pattern)
 * beside the full "InterioSync" wordmark with a lime full-stop.
 * `tone="light"` renders the wordmark for dark backgrounds.
 * The compact tile alone is only used where a full logo cannot fit
 * (favicon / app icon assets live in public/ and src/app/icon.svg).
 */
export function LogoMark({ size = 28, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="InterioSync"
      className={className}
    >
      <rect width="64" height="64" rx="14" fill="#0a3d2c" />
      {/* I — lime pillar */}
      <rect x="15" y="17" width="7.5" height="30" rx="3.75" fill="#b9f26d" />
      {/* S — white curve */}
      <path
        d="M46.5 24.5c-1.6-4.2-6-6.5-10.4-5.6-4.9 1-7.4 5.4-5.2 9.2 1.9 3.3 6.4 3.9 10 4.8 3.9 1 6.4 2.6 6.1 6-.3 4.4-4.9 7-9.7 6.4-3.9-.5-7-2.7-8.2-6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle cx="50" cy="14" r="3.5" fill="#b9f26d" />
    </svg>
  );
}

export default function Logo({ size = 28, tone = 'dark', showWordmark = true }) {
  const light = tone === 'light';
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <LogoMark size={size} className="shrink-0" />
      {showWordmark && (
        <span
          className={`font-bold tracking-tight leading-none truncate ${
            light ? 'text-white' : 'text-ink'
          }`}
          style={{ fontSize: Math.max(16, size * 0.66) }}
        >
          Interio<span className={light ? 'text-accent' : 'text-primary-600'}>Sync</span>
          <span className="text-accent" aria-hidden="true">.</span>
        </span>
      )}
    </span>
  );
}
