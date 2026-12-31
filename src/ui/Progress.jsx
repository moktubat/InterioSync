'use client';

/*
 * Progress indicator. Forest-green fill keeps ≥3:1 contrast against the
 * track, so the value reads at a glance even at small sizes.
 */
export function Progress({ value = 0 }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className="h-2 rounded-full bg-neutral-soft overflow-hidden"
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-primary-700 via-primary-600 to-accent transition-[width] duration-500"
        style={{ width: v + '%' }}
      />
    </div>
  );
}

export default Progress;
