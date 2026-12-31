'use client';

import { titleCase } from '@/utils/format';

/*
 * Badge tones: strong text on a soft tint, straight from the token set.
 * Semantic tints (green/amber/red/blue) are reserved for system feedback;
 * everything else falls back to the neutral tint.
 */
export const TONES = {
  green: 'bg-success-soft text-success',
  blue: 'bg-info-soft text-info',
  amber: 'bg-warning-soft text-warning',
  red: 'bg-danger-soft text-danger',
  purple: 'bg-primary-100 text-primary-800',
  pink: 'bg-primary-200 text-primary-800',
  teal: 'bg-success-soft text-success',
  orange: 'bg-warning-soft text-warning',
  slate: 'bg-neutral-soft text-neutral-strong',
};

const TONE_MAP = {
  approved: 'green', paid: 'green', completed: 'green', delivered: 'green',
  resolved: 'green', active: 'green', done: 'green',
  sent: 'blue', in_progress: 'blue', review: 'blue', open: 'blue', lead: 'blue',
  pending: 'amber', draft: 'amber', on_leave: 'amber', medium: 'amber',
  overdue: 'red', rejected: 'red', high: 'red',
  closed: 'slate', inactive: 'slate', low: 'slate',
};

export function Badge({ value, children, tone }) {
  const t = tone || TONE_MAP[String(value || '').toLowerCase()] || 'slate';
  return (
    <span className={`badge ${TONES[t]}`}>
      {children ?? titleCase(value || '-')}
    </span>
  );
}

export default Badge;
