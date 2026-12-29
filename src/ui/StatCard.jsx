'use client';

import Icon from './Icon';

export function StatCard({ label, value, sub, accent = 'forest', icon }) {
  const accents = {
    forest: 'text-primary-800!',
    green: 'text-success!',
    amber: 'text-warning!',
    rose: 'text-danger!',
    sky: 'text-primary-700!',
    // Legacy tone names kept so existing callers keep working
    purple: 'text-primary-800!',
  };
  return (
    <div className="card p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-3 sm:gap-4 transition-colors hover:border-line-strong">
      {icon && (
        <div className={`w-11 h-11 rounded-lg icon-tile flex items-center justify-center shrink-0 ${accents[accent] || accents.forest}`}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <div className="text-sm font-medium text-secondary">{label}</div>
        <div className="text-xl font-bold text-ink tabular-nums leading-8 whitespace-nowrap">{value}</div>
        {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default StatCard;
