'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import Skeleton from './Skeleton';

/*
 * Compact circular-date calendar + agenda (Round 4), fed by the same
 * /api/calendar aggregation as the full Calendar page. Today is lime,
 * the selected day is deep forest, days with items carry a dot.
 */

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const TONE_DOT = {
  primary: 'bg-primary-700',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  neutral: 'bg-muted',
  accent: 'bg-primary-600',
};

function keyOf(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function MiniCalendar() {
  const now = new Date();
  const todayKey = keyOf(now.getFullYear(), now.getMonth(), now.getDate());
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(todayKey);
  const [days, setDays] = useState(null);
  const month = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/calendar?month=${month}`);
        const data = res.ok ? await res.json() : { days: {} };
        if (!cancelled) setDays(data.days || {});
      } catch {
        if (!cancelled) setDays({});
      }
    })();
    return () => { cancelled = true; };
  }, [month]);

  const cells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const count = new Date(y, m + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < lead; i += 1) out.push(null);
    for (let d = 1; d <= count; d += 1) {
      const key = keyOf(y, m, d);
      out.push({ day: d, key, chips: days?.[key] || [] });
    }
    return out;
  }, [cursor, days]);

  const agenda = days?.[selected] || [];
  const upcoming = useMemo(() => {
    if (!days) return [];
    return Object.keys(days)
      .filter((k) => k > selected)
      .sort()
      .flatMap((k) => days[k].map((chip) => ({ ...chip, date: k })))
      .slice(0, 3);
  }, [days, selected]);

  const move = (delta) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  const title = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const selectedTitle = new Date(`${selected}T00:00:00`).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-md font-bold text-ink">{title}</h3>
        <div className="flex items-center gap-1.5">
          <button className="icon-btn border border-line bg-surface" onClick={() => move(-1)} aria-label="Previous month">
            <Icon name="arrow-left" size={16} />
          </button>
          <button className="icon-btn border border-line bg-surface" onClick={() => move(1)} aria-label="Next month">
            <Icon name="arrow-right" size={16} />
          </button>
          <Link href="/calendar" className="btn btn-soft btn-sm ml-1">
            Full calendar <Icon name="chevron-right" size={14} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-[11px] font-bold uppercase tracking-wide text-muted py-1">{d}</div>
        ))}
        {days === null
          ? [...Array(35)].map((_, i) => <Skeleton key={i} className="aspect-square rounded-full" />)
          : cells.map((cell, i) => {
              if (!cell) return <span key={i} aria-hidden="true" />;
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selected;
              return (
                <button
                  key={cell.key}
                  onClick={() => setSelected(cell.key)}
                  aria-pressed={isSelected}
                  aria-label={`${cell.day}${cell.chips.length ? `, ${cell.chips.length} item${cell.chips.length > 1 ? 's' : ''}` : ''}`}
                  className={`relative aspect-square rounded-full text-sm font-semibold inline-flex flex-col items-center justify-center transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-95 ${
                    isSelected && !isToday
                      ? 'bg-primary-800 text-white shadow-dropdown'
                      : isToday
                        ? 'bg-accent text-primary-900 shadow-dropdown ring-2 ring-primary-800/20'
                        : 'text-secondary border border-line-soft hover:border-primary-400 hover:text-ink bg-surface'
                  }`}
                >
                  {cell.day}
                  {cell.chips.length > 0 && (
                    <span className="absolute bottom-1 flex gap-0.5" aria-hidden="true">
                      {cell.chips.slice(0, 3).map((chip, j) => (
                        <span
                          key={j}
                          className={`h-1 w-1 rounded-full ${isSelected && !isToday ? 'bg-accent' : TONE_DOT[chip.tone] || TONE_DOT.neutral}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
      </div>

      <div className="mt-4 border-t border-line-soft pt-3">
        <div className="text-sm font-bold text-ink mb-2">{selectedTitle}</div>
        {agenda.length === 0 && upcoming.length === 0 ? (
          <p className="text-sm text-muted">Nothing scheduled — deliveries, due dates and handovers will show here.</p>
        ) : (
          <ul className="space-y-2">
            {agenda.map((chip, j) => (
              <li key={`a-${j}`}>
                <Link
                  href={chip.link}
                  className="flex items-center gap-2.5 rounded-2xl bg-bg-inner border border-line-soft px-3 py-2.5 hover:border-primary-400 hover:-translate-y-px hover:shadow-dropdown transition-all"
                >
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${TONE_DOT[chip.tone] || TONE_DOT.neutral}`} aria-hidden="true" />
                  <span className="text-sm font-medium text-ink truncate">{chip.label}</span>
                  <Icon name="chevron-right" size={14} className="ml-auto text-muted shrink-0" />
                </Link>
              </li>
            ))}
            {agenda.length === 0 &&
              upcoming.map((chip, j) => (
                <li key={`u-${j}`}>
                  <Link
                    href={chip.link}
                    className="flex items-center gap-2.5 rounded-2xl bg-bg-inner border border-line-soft px-3 py-2.5 hover:border-primary-400 hover:-translate-y-px hover:shadow-dropdown transition-all"
                  >
                    <span className="badge bg-primary-100 text-primary-800 shrink-0">
                      {new Date(`${chip.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                    <span className="text-sm font-medium text-ink truncate">{chip.label}</span>
                    <Icon name="chevron-right" size={14} className="ml-auto text-muted shrink-0" />
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}
