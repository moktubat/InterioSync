'use client';

/*
 * InterioSync logo — "IS" monogram.
 * A deep forest-green rounded tile with a subtle diagonal pattern, a
 * lime "I" pillar and a white "S" curve: the pillar + curve echo a
 * room corner / floor-plan line, fitting an interior-studio product.
 * `tone="light"` renders the wordmark for dark backgrounds.
 */
export function LogoMark({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="InterioSync"
      className={className}
    >
      <defs>
        <linearGradient id="is-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#124734" />
          <stop offset="100%" stopColor="#062a1f" />
        </linearGradient>
        <pattern id="is-stripes" width="9" height="9" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <rect width="2" height="9" fill="rgba(255,255,255,0.07)" />
        </pattern>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#is-tile)" />
      <rect width="64" height="64" rx="18" fill="url(#is-stripes)" />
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

export default function Logo({ size = 36, tone = 'dark', showWordmark = true, sub }) {
  const light = tone === 'light';
  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <LogoMark size={size} className="shrink-0 drop-shadow-sm" />
      {showWordmark && (
        <span className="min-w-0">
          <span
            className={`block font-bold tracking-tight leading-5 truncate ${
              light ? 'text-white' : 'text-ink'
            }`}
            style={{ fontSize: Math.max(15, size * 0.46) }}
          >
            Interio<span className={light ? 'text-accent' : 'text-primary-600'}>Sync</span>
          </span>
          {sub && (
            <span className={`block text-xs leading-tight truncate ${light ? 'text-white/60' : 'text-muted'}`}>
              {sub}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
