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
 * Round 4: circular date cells (today = lime, selected = deep forest),
 * event dots, and an agenda panel for the selected day.
 */

const TONE_CLASSES = {
  primary: 'bg-primary-100 text-primary-800',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
  neutral: 'bg-neutral-soft text-neutral-strong',
  accent: 'bg-accent-soft text-primary-800 border border-accent',
};

const TONE_DOT = {
  primary: 'bg-primary-700',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  neutral: 'bg-muted',
  accent: 'bg-primary-600',
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function dayKey(date) {
  return `${monthKey(date)}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(() => dayKey(new Date()));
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
    const todayKey = dayKey(new Date());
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

  const agenda = days?.[selected] || [];
  const upcoming = useMemo(() => {
    if (!days) return [];
    return Object.keys(days)
      .filter((k) => k > selected)
      .sort()
      .flatMap((k) => days[k].map((chip) => ({ ...chip, date: k })))
      .slice(0, 5);
  }, [days, selected]);
  const selectedTitle = new Date(`${selected}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-ink tracking-tight">Calendar</h2>
          <p className="text-sm text-secondary mt-1">
            Project dates, deliveries, invoices, tasks and handovers in one month view.
          </p>
          {days !== null && (
            <span className="badge bg-primary-100 text-primary-800 mt-2.5">
              {total} scheduled item{total === 1 ? '' : 's'} in {title}
            </span>
          )}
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
              setSelected(dayKey(now));
            }}
          >
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="card p-4 sm:p-5 xl:col-span-2">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted text-center">
                {d}
              </div>
            ))}
            {days === null
              ? [...Array(35)].map((_, i) => (
                  <Skeleton key={i} className="aspect-square max-h-16 w-full rounded-full" />
                ))
              : cells.map((cell, i) => {
                  if (!cell) return <span key={i} aria-hidden="true" />;
                  const isSelected = cell.key === selected;
                  return (
                    <button
                      key={cell.key}
                      onClick={() => setSelected(cell.key)}
                      aria-pressed={isSelected}
                      aria-label={`${cell.day} ${title}${cell.today ? ', today' : ''}${
                        cell.chips.length ? `, ${cell.chips.length} item${cell.chips.length > 1 ? 's' : ''}` : ''
                      }`}
                      className={`relative aspect-square max-h-[76px] w-full rounded-full inline-flex flex-col items-center justify-center gap-0.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-95 ${
                        isSelected && !cell.today
                          ? 'bg-primary-800 text-white shadow-dropdown pattern-dark border border-primary-900'
                          : cell.today
                            ? 'bg-accent text-primary-900 shadow-dropdown ring-2 ring-primary-800/25'
                            : cell.chips.length
                              ? 'bg-primary-100/70 text-ink border border-primary-200 hover:border-primary-400'
                              : 'bg-surface text-secondary border border-line-soft hover:border-primary-400 hover:text-ink'
                      }`}
                    >
                      <span className="text-base sm:text-lg font-bold tabular-nums leading-5">{cell.day}</span>
                      {cell.today && (
                        <span className="text-[9px] font-bold uppercase tracking-wider leading-3">Today</span>
                      )}
                      {cell.chips.length > 0 && (
                        <span className="flex gap-1" aria-hidden="true">
                          {cell.chips.slice(0, 4).map((chip, j) => (
                            <span
                              key={j}
                              className={`h-1.5 w-1.5 rounded-full ${
                                isSelected && !cell.today ? 'bg-accent' : TONE_DOT[chip.tone] || TONE_DOT.neutral
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 border-t border-line-soft pt-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-accent ring-1 ring-primary-800/25" aria-hidden="true" /> Today
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-primary-800" aria-hidden="true" /> Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-700" aria-hidden="true" /> Has scheduled items
            </span>
          </div>
        </div>

        {/* Agenda for the selected day */}
        <div className="card p-5">
          <h3 className="text-md font-bold text-ink">{selectedTitle}</h3>
          <p className="text-xs text-muted mt-0.5 mb-4">
            {agenda.length
              ? `${agenda.length} item${agenda.length > 1 ? 's' : ''} scheduled`
              : 'Nothing scheduled this day'}
          </p>
          {days === null ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full rounded-2xl" />)}
            </div>
          ) : agenda.length === 0 && upcoming.length === 0 ? (
            <Empty
              icon="calendar"
              title="All quiet"
              message="Project dates, deliveries, invoice due dates, tasks and handovers will appear here."
            />
          ) : (
            <ul className="space-y-2.5">
              {agenda.map((chip, j) => (
                <li key={`a-${j}`}>
                  <Link
                    href={chip.link}
                    title={chip.label}
                    className="flex items-center gap-3 rounded-2xl bg-bg-inner border border-line-soft px-3.5 py-3 hover:border-primary-400 hover:-translate-y-px hover:shadow-dropdown transition-all"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${TONE_DOT[chip.tone] || TONE_DOT.neutral}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink truncate">{chip.label}</span>
                      <span className={`badge mt-1 ${TONE_CLASSES[chip.tone] || TONE_CLASSES.neutral}`}>
                        Scheduled
                      </span>
                    </span>
                    <Icon name="chevron-right" size={16} className="text-muted shrink-0" />
                  </Link>
                </li>
              ))}
              {agenda.length === 0 && upcoming.length > 0 && (
                <>
                  <li className="text-xs font-bold uppercase tracking-[0.12em] text-muted pt-1">Coming up</li>
                  {upcoming.map((chip, j) => (
                    <li key={`u-${j}`}>
                      <Link
                        href={chip.link}
                        title={chip.label}
                        className="flex items-center gap-3 rounded-2xl bg-bg-inner border border-line-soft px-3.5 py-3 hover:border-primary-400 hover:-translate-y-px hover:shadow-dropdown transition-all"
                      >
                        <span className="badge bg-primary-100 text-primary-800 shrink-0">
                          {new Date(`${chip.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                        <span className="text-sm font-medium text-ink truncate flex-1">{chip.label}</span>
                        <Icon name="chevron-right" size={16} className="text-muted shrink-0" />
                      </Link>
                    </li>
                  ))}
                </>
              )}
            </ul>
          )}
        </div>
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
