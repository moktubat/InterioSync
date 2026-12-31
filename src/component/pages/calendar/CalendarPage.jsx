'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from '@/ui/Icon';
import Empty from '@/ui/Empty';
import Skeleton from '@/ui/Skeleton';

/*
 * Calendar (Feature H): month grid aggregating project dates, PO
 * deliveries, invoice due dates, task due dates and handovers.
 * The API filters each source by the role's module access.
 */

const TONE_CLASSES = {
  primary: 'bg-primary-100 text-primary-800',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
  neutral: 'bg-neutral-soft text-neutral-strong',
  accent: 'bg-accent-soft text-primary-800 border border-accent',
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [days, setDays] = useState(null);
  const month = monthKey(cursor);

  useEffect(() => {
    let cancelled = false;
    setDays(null);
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
    const year = cursor.getFullYear();
    const mon = cursor.getMonth();
    const first = new Date(year, mon, 1);
    const lead = (first.getDay() + 6) % 7; // weeks start Monday
    const count = new Date(year, mon + 1, 0).getDate();
    const todayKey = new Date().toISOString().slice(0, 10);
    const out = [];
    for (let i = 0; i < lead; i += 1) out.push(null);
    for (let d = 1; d <= count; d += 1) {
      const key = `${month}-${String(d).padStart(2, '0')}`;
      out.push({ day: d, key, today: key === todayKey, chips: days?.[key] || [] });
    }
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [cursor, days, month]);

  const total = days ? Object.values(days).reduce((n, list) => n + list.length, 0) : 0;
  const title = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const move = (delta) =>
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-ink tracking-tight">Calendar</h2>
          <p className="text-sm text-secondary mt-1">
            Project dates, deliveries, invoices, tasks and handovers in one month view.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button className="icon-btn border border-line bg-surface" onClick={() => move(-1)} aria-label="Previous month">
            <Icon name="arrow-left" size={18} />
          </button>
          <span className="text-md font-bold text-ink min-w-36 text-center">{title}</span>
          <button className="icon-btn border border-line bg-surface" onClick={() => move(1)} aria-label="Next month">
            <Icon name="arrow-right" size={18} />
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const now = new Date();
              setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
          >
            Today
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line bg-bg-inner">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-2 py-2 text-xs font-semibold text-secondary text-center">{d}</div>
          ))}
        </div>
        {days === null ? (
          <div className="grid grid-cols-7">
            {[...Array(35)].map((_, i) => (
              <div key={i} className="min-h-24 border-b border-r border-line-soft p-2">
                <Skeleton className="h-4 w-6" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {cells.map((cell, i) => (
              <div
                key={i}
                className={`min-h-24 border-b border-r border-line-soft p-1.5 align-top ${
                  cell?.today ? 'bg-primary-100/60' : cell ? 'bg-surface' : 'bg-bg-inner'
                }`}
              >
                {cell && (
                  <>
                    <div className={`text-xs font-semibold px-1 ${cell.today ? 'text-primary-800' : 'text-secondary'}`}>
                      {cell.day}
                      {cell.today && <span className="badge bg-accent text-on-accent ml-1.5">Today</span>}
                    </div>
                    <div className="mt-1 space-y-1">
                      {cell.chips.map((chip, j) => (
                        <Link
                          key={j}
                          href={chip.link}
                          title={chip.label}
                          className={`block rounded px-1.5 py-0.5 text-[11px] font-medium leading-4 truncate hover:underline underline-offset-2 ${TONE_CLASSES[chip.tone] || TONE_CLASSES.neutral}`}
                        >
                          {chip.label}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {days !== null && total === 0 && (
        <div className="card">
          <Empty
            icon="calendar"
            title={`Nothing scheduled in ${title}`}
            message="Project dates, deliveries, invoice due dates, tasks and handovers will appear here."
          />
        </div>
      )}
    </div>
  );
}
