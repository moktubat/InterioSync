'use client';

import Icon from '@/ui/Icon';

/*
 * Shared message primitives (Feature G): extracted from MessagesPage so
 * record discussions render bubbles/ticks/timestamps identically to
 * direct messages and team channels.
 */

export const fmtTime = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function dayLabel(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const now = new Date();
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = (startOfDay(now) - startOfDay(d)) / 86400000;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Two overlapping checks — the classic read-receipt mark. Lime on the dark
// forest bubble: the one place "seen" deserves attention.
export function SeenTicks({ seen }) {
  return (
    <span
      className={`inline-flex items-center ${seen ? 'text-accent' : 'text-on-primary/55'}`}
      title={seen ? 'Seen' : 'Sent'}
      aria-label={seen ? 'Seen' : 'Sent'}
    >
      <Icon name="check" size={13} strokeWidth={2.2} />
      {seen && <Icon name="check" size={13} strokeWidth={2.2} className="-ml-1.5" />}
    </span>
  );
}
