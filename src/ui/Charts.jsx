'use client';

import { useState } from 'react';

/*
 * Tiny dependency-free charts (pure SVG/CSS).
 * Every value is derived from real records by the caller — these
 * components only render what they are given, with empty-safe fallbacks.
 * Hover feedback uses the fast custom `.chart-tooltip` (~90ms intent
 * delay, smooth fade) instead of the slow native `title` tooltip.
 */

function Tip({ children }) {
  return (
    <span className="chart-tooltip" role="tooltip">
      {children}
    </span>
  );
}

export function MiniBars({
  values = [],
  labels = [],
  formatValue,
  tone = 'forest',
  height = 44,
  highlightLast = true,
}) {
  const max = Math.max(1, ...values.map((v) => Number(v) || 0));
  const tones = {
    forest: 'bg-primary-800',
    lime: 'bg-accent',
    amber: 'bg-warning',
    rose: 'bg-danger',
    muted: 'bg-primary-300',
  };
  if (!values.length) return <div style={{ height }} aria-hidden="true" />;
  return (
    <div className="flex items-end gap-1.5" style={{ height }} role="img" aria-label="Mini bar chart">
      {values.map((v, i) => {
        const n = Number(v) || 0;
        const last = i === values.length - 1;
        const shown = formatValue ? formatValue(n) : String(n);
        return (
          <div
            key={i}
            tabIndex={0}
            aria-label={labels[i] ? `${labels[i]}: ${shown}` : shown}
            className="has-tip flex-1 min-w-2 h-full flex items-end rounded-t-md outline-none"
          >
            <Tip>{labels[i] ? `${labels[i]} · ${shown}` : shown}</Tip>
            <div
              className={`w-full rounded-t-md transition-[height,background-color] duration-500 ${
                highlightLast && last ? tones[tone] || tones.forest : 'bg-primary-200'
              }`}
              style={{ height: `${Math.max(8, (n / max) * 100)}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}

export function Sparkline({ values = [], labels = [], formatValue, stroke = '#b9f26d', height = 48 }) {
  const nums = values.map((v) => Number(v) || 0);
  if (nums.length < 2) return <div style={{ height }} aria-hidden="true" />;
  const max = Math.max(1, ...nums);
  const min = Math.min(0, ...nums);
  const range = max - min || 1;
  const w = 160;
  const h = 48;
  const pts = nums.map((n, i) => [
    (i / (nums.length - 1)) * (w - 8) + 4,
    h - 5 - ((n - min) / range) * (h - 12),
  ]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `4,${h} ${line} ${w - 4},${h}`;
  const [lx, ly] = pts[pts.length - 1];
  return (
    <div className="relative" style={{ height }} role="img" aria-label="Trend sparkline">
      <svg viewBox={`0 0 ${w} ${h}`} style={{ height }} className="w-full" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={area} fill={stroke} opacity="0.16" />
        <polyline points={line} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={lx} cy={ly} r="3.5" fill={stroke} stroke="#062a1f" strokeWidth="1.5" />
      </svg>
      {/* Invisible hover columns give each point a fast tooltip */}
      <div className="absolute inset-0 flex">
        {nums.map((n, i) => {
          const shown = formatValue ? formatValue(n) : String(n);
          return (
            <div
              key={i}
              tabIndex={0}
              aria-label={labels[i] ? `${labels[i]}: ${shown}` : shown}
              className="has-tip flex-1 h-full rounded-md outline-none transition-colors duration-300 hover:bg-white/10"
            >
              <Tip>{labels[i] ? `${labels[i]} · ${shown}` : shown}</Tip>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const DONUT_COLORS = ['#0a3d2c', '#b9f26d', '#4e7d5e', '#d3e5d7', '#87560c', '#2a5ca8', '#c92c2e', '#858b87'];

export function Donut({ segments = [], size = 132, centerLabel, centerValue }) {
  const [hovered, setHovered] = useState(null);
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const active = hovered !== null ? segments[hovered] : null;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label="Distribution chart"
      onMouseLeave={() => setHovered(null)}
    >
      <svg viewBox="0 0 132 132" width={size} height={size} className="-rotate-90">
        <circle cx="66" cy="66" r={r} fill="none" stroke="#eef3ec" strokeWidth="17" />
        {total > 0 &&
          segments.map((seg, i) => {
            const frac = (Number(seg.value) || 0) / total;
            const dash = frac * c;
            const el = (
              <circle
                key={seg.label || i}
                cx="66"
                cy="66"
                r={r}
                fill="none"
                stroke={seg.color || DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth={hovered === i ? 20 : 17}
                strokeDasharray={`${Math.max(0, dash - 2)} ${c - dash + 2}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
                className="cursor-pointer transition-[stroke-width,opacity] duration-300"
                opacity={hovered === null || hovered === i ? 1 : 0.45}
                onMouseEnter={() => setHovered(i)}
              />
            );
            offset += dash;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none transition-opacity duration-300">
        <span className="text-xl font-bold text-ink tabular-nums leading-6">
          {active ? active.value : centerValue}
        </span>
        <span className="text-[11px] font-medium text-muted leading-4">
          {active ? active.label : centerLabel}
        </span>
      </div>
    </div>
  );
}

export function Legend({ segments = [] }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return (
    <ul className="space-y-2 min-w-0">
      {segments.map((seg, i) => (
        <li key={seg.label || i} className="flex items-center gap-2 text-sm">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ background: seg.color || DONUT_COLORS[i % DONUT_COLORS.length] }}
            aria-hidden="true"
          />
          <span className="text-secondary truncate flex-1">{seg.label}</span>
          <span className="font-semibold text-ink tabular-nums">{seg.value}</span>
          <span className="text-xs text-muted tabular-nums w-10 text-right">
            {total ? `${Math.round(((Number(seg.value) || 0) / total) * 100)}%` : '—'}
          </span>
        </li>
      ))}
    </ul>
  );
}

/*
 * Horizontal stage bar chart (dashboard analytic view): one clean bar
 * per stage with the count integrated at the end — no duplicated list
 * under the chart. Hovering a bar shows a fast tooltip.
 */
export function StageBars({ items = [] }) {
  const max = Math.max(1, ...items.map((x) => Number(x.value) || 0));
  const total = items.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const n = Number(item.value) || 0;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <div key={item.label} className="flex items-center gap-3">
            <span className="text-sm text-secondary w-32 shrink-0 truncate flex items-center gap-2">
              {item.icon}
              {item.label}
            </span>
            <div
              tabIndex={0}
              aria-label={`${item.label}: ${n} project${n === 1 ? '' : 's'} (${pct}%)`}
              className="has-tip flex-1 h-3 rounded-full bg-neutral-soft outline-none"
            >
              <Tip>
                {item.label} · {n} project{n === 1 ? '' : 's'} ({pct}%)
              </Tip>
              <div
                className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                  n === 0 ? 'bg-transparent' : item.tone === 'lime' ? 'bg-accent' : 'bg-primary-700'
                }`}
                style={{ width: n === 0 ? 0 : `${Math.max(5, (n / max) * 100)}%` }}
              />
            </div>
            <span className="text-sm font-semibold text-ink w-6 text-right tabular-nums">{n}</span>
          </div>
        );
      })}
    </div>
  );
}
