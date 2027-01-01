'use client';

/*
 * KPI stat card (Round 4): taller, differentiated cards so importance
 * reads at a glance.
 *  - variant="hero"      dark patterned forest card, pattern is used
 *                        ONLY here (dashboard Active projects) and on the
 *                        Finance Collected card, per Round 5 feedback
 *  - variant="attention" amber/red cue + "Needs attention" pill
 *  - variant="calm"      soft green "All clear" cue
 *  - default             white card
 * `viz` renders a mini chart (MiniBars / Sparkline / progress) built by
 * the caller from real data. Legacy `accent` names keep working.
 */
export function StatCard({
  label,
  value,
  sub,
  accent = 'forest',
  icon,
  variant = 'default',
  viz,
  footer,
  attentionLabel,
}) {
  const accents = {
    forest: 'text-primary-800',
    green: 'text-success',
    amber: 'text-warning',
    rose: 'text-danger',
    sky: 'text-primary-700',
    purple: 'text-primary-800',
  };

  if (variant === 'hero') {
    return (
      <div className="card pattern-dark stat-card stat-card-hero hover-lift p-5 min-h-[172px] flex flex-col text-white border-primary-900 relative">
        <div className="flex items-start justify-between gap-3">
          <div className="text-sm font-medium text-white/75">{label}</div>
          {icon && (
            <span className="w-10 h-10 rounded-full bg-accent text-primary-900 flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}
        </div>
        <div className="text-3xl font-bold tabular-nums leading-10 mt-1">{value}</div>
        {sub && <div className="text-xs text-white/65">{sub}</div>}
        <div className="mt-auto pt-3">{viz || footer}</div>
      </div>
    );
  }

  const attention = variant === 'attention';
  const calm = variant === 'calm';
  const cue = attention
    ? 'bg-warning-soft text-warning'
    : calm
      ? 'bg-success-soft text-success'
      : null;

  return (
    <div
      className={`card stat-card hover-lift p-5 min-h-[172px] flex flex-col relative ${
        attention ? 'border-warning/50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium text-secondary">{label}</div>
        {icon && (
          <span
            className={`stat-icon w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-colors duration-200 ${
              attention
                ? 'bg-warning-soft text-warning border-warning/30'
                : `bg-bg-inner border-line ${accents[accent] || accents.forest}`
            }`}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-2 flex-wrap mt-1">
        <span className="text-3xl font-bold text-ink tabular-nums leading-10">{value}</span>
        {cue && (
          <span className={`badge stat-cue transition-colors duration-200 ${cue}`}>{attentionLabel || (attention ? 'Needs attention' : 'All clear')}</span>
        )}
      </div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
      <div className="mt-auto pt-3">{viz || footer}</div>
    </div>
  );
}

export default StatCard;
