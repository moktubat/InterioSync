'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/*
 * Tiny dependency-free charts (pure SVG/CSS).
 * Every value is derived from real records by the caller · these
 * components only render what they are given, with empty-safe fallbacks.
 *
 * Round 8 tooltip: the tooltip follows the mouse and stays beside the
 * cursor. It prefers the space above-right of the cursor, flips to the
 * left when the right edge is near, drops below the cursor when the
 * top edge is near, and is finally clamped inside the viewport, so it
 * never overflows the card or the screen. Keyboard focus shows the
 * same tooltip anchored above the focused element. No intent delay:
 * it appears and moves immediately, with a short fade.
 */
function useCursorTip() {
  const [tip, setTip] = useState(null); // { text, x, y }
  const show = (text, x, y) => setTip({ text, x, y });
  const move = (x, y) => setTip((t) => (t ? { ...t, x, y } : t));
  const hide = () => setTip(null);
  // Handlers for one hoverable element with a fixed label.
  const bind = (text) => ({
    onMouseEnter: (e) => show(text, e.clientX, e.clientY),
    onMouseMove: (e) => move(e.clientX, e.clientY),
    onMouseLeave: hide,
    onFocus: (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      show(text, r.left + r.width / 2, r.top);
    },
    onBlur: hide,
  });
  return { tip, show, move, hide, bind };
}

function CursorTip({ tip }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    if (!tip || !ref.current) {
      setPos(null);
      return;
    }
    const { width, height } = ref.current.getBoundingClientRect();
    const gap = 14;
    const margin = 8;
    // Prefer above-right of the cursor; flip sides when space runs out.
    let left = tip.x + gap;
    if (left + width > window.innerWidth - margin) left = tip.x - gap - width;
    let top = tip.y - gap - height;
    if (top < margin) top = tip.y + gap + 6;
    // Final clamp: never outside the viewport on any side.
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
    top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));
    setPos({ left, top });
  }, [tip]);
  if (!tip) return null;
  return (
    <span
      ref={ref}
      className="chart-tooltip"
      role="tooltip"
      style={{
        left: pos ? pos.left : tip.x + 14,
        top: pos ? pos.top : tip.y - 40,
        opacity: pos ? 1 : 0,
      }}
    >
      {tip.text}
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
  const { tip, bind } = useCursorTip();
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
        const text = labels[i] ? `${labels[i]} · ${shown}` : shown;
        return (
          <div
            key={i}
            tabIndex={0}
            aria-label={labels[i] ? `${labels[i]}: ${shown}` : shown}
            className="flex-1 min-w-2 h-full flex items-end rounded-t-md outline-none"
            {...bind(text)}
          >
            <div
              className={`mini-bar ${!highlightLast || last ? 'mini-bar-strong' : ''} w-full rounded-t-md transition-[height,background-color,filter] duration-200 ${
                highlightLast && last ? tones[tone] || tones.forest : 'bg-primary-200'
              }`}
              style={{ height: `${Math.max(8, (n / max) * 100)}%` }}
            />
          </div>
        );
      })}
      <CursorTip tip={tip} />
    </div>
  );
}

export function Sparkline({ values = [], labels = [], formatValue, stroke = '#b9f26d', height = 48 }) {
  const { tip, bind } = useCursorTip();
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
      {/* Invisible hover columns give each point a cursor tooltip */}
      <div className="absolute inset-0 flex">
        {nums.map((n, i) => {
          const shown = formatValue ? formatValue(n) : String(n);
          const text = labels[i] ? `${labels[i]} · ${shown}` : shown;
          return (
            <div
              key={i}
              tabIndex={0}
              aria-label={labels[i] ? `${labels[i]}: ${shown}` : shown}
              className="flex-1 h-full rounded-md outline-none transition-colors duration-200 hover:bg-white/10"
              {...bind(text)}
            />
          );
        })}
      </div>
      <CursorTip tip={tip} />
    </div>
  );
}

const DONUT_COLORS = ['#0a3d2c', '#b9f26d', '#4e7d5e', '#d3e5d7', '#87560c', '#2a5ca8', '#c92c2e', '#858b87'];

/*
 * Donut segments (Round 8 overlap fix): flat "butt" line caps and a
 * real gap subtracted from every segment. Round caps extend half the
 * stroke width past each segment end (about 14px on the pipeline
 * chart), which is why neighbouring colours used to overlap. With
 * butt caps a segment ends exactly where its arc ends, and the gap
 * keeps a clean track-coloured line between segments. Hover widens
 * the stroke radially only, so segments still never touch.
 */
function DonutSegments({ segments, total, cx, r, width, hovered, gap, onEnter, onFocusSeg, onLeave }) {
  const c = 2 * Math.PI * r;
  let offset = 0;
  if (total <= 0) return null;
  return segments.map((seg, i) => {
    const frac = (Number(seg.value) || 0) / total;
    const dash = frac * c;
    const start = offset;
    offset += dash;
    if (frac <= 0) return null;
    const label = seg.tipText || `${seg.label} · ${seg.value}`;
    return (
      <circle
        key={seg.label || i}
        cx={cx}
        cy={cx}
        r={r}
        fill="none"
        stroke={seg.color || DONUT_COLORS[i % DONUT_COLORS.length]}
        strokeWidth={hovered === i ? width + 4 : width}
        strokeDasharray={`${Math.max(0, dash - gap)} ${c - dash + gap}`}
        strokeDashoffset={-start}
        strokeLinecap="butt"
        tabIndex={0}
        role="img"
        aria-label={label}
        className="cursor-pointer outline-none transition-[stroke-width,opacity] duration-200"
        opacity={hovered === null || hovered === i ? 1 : 0.45}
        onMouseEnter={(e) => onEnter(i, label, e)}
        onFocus={(e) => onFocusSeg(i, label, e)}
        onBlur={onLeave}
      />
    );
  });
}

export function Donut({ segments = [], size = 132, centerLabel, centerValue }) {
  const [hovered, setHovered] = useState(null);
  const { tip, show, move, hide } = useCursorTip();
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  const r = 52;
  const active = hovered !== null ? segments[hovered] : null;
  const clear = () => {
    setHovered(null);
    hide();
  };
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label="Distribution chart"
      onMouseMove={(e) => move(e.clientX, e.clientY)}
      onMouseLeave={clear}
    >
      <svg viewBox="0 0 132 132" width={size} height={size} className="-rotate-90">
        <circle cx="66" cy="66" r={r} fill="none" stroke="#eef3ec" strokeWidth="18" />
        <DonutSegments
          segments={segments}
          total={total}
          cx={66}
          r={r}
          width={18}
          gap={3}
          hovered={hovered}
          onEnter={(i, text, e) => {
            setHovered(i);
            show(text, e.clientX, e.clientY);
          }}
          onFocusSeg={(i, text, e) => {
            setHovered(i);
            const rect = e.currentTarget.getBoundingClientRect();
            show(text, rect.left + rect.width / 2, rect.top);
          }}
          onLeave={clear}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none transition-opacity duration-200">
        <span className="text-xl font-bold text-ink tabular-nums leading-6">
          {active ? active.value : centerValue}
        </span>
        <span className="text-[11px] font-medium text-muted leading-4">
          {active ? active.label : centerLabel}
        </span>
      </div>
      <CursorTip tip={tip} />
    </div>
  );
}

export function Legend({ segments = [], hovered = null, onHover, onMove, onLeave }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return (
    <ul className="space-y-2 min-w-0">
      {segments.map((seg, i) => (
        <li
          key={seg.label || i}
          tabIndex={onHover ? 0 : undefined}
          onMouseEnter={onHover ? (e) => onHover(i, e) : undefined}
          onMouseMove={onMove}
          onMouseLeave={onHover ? () => (onLeave ? onLeave() : onHover(null)) : undefined}
          onFocus={onHover ? (e) => onHover(i, e) : undefined}
          onBlur={onHover ? () => (onLeave ? onLeave() : onHover(null)) : undefined}
          className={`flex items-center gap-2 text-sm rounded-md px-1.5 py-0.5 -mx-1.5 outline-none transition-colors duration-200 ${onHover ? 'cursor-pointer' : ''} ${hovered === i ? 'bg-bg-hover' : ''} ${(Number(seg.value) || 0) === 0 ? 'opacity-55' : ''}`}
        >
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ background: seg.color || DONUT_COLORS[i % DONUT_COLORS.length] }}
            aria-hidden="true"
          />
          <span className="text-secondary truncate flex-1">{seg.label}</span>
          <span className="font-semibold text-ink tabular-nums">{seg.value}</span>
          <span className="text-xs text-muted tabular-nums w-10 text-right">
            {total ? `${Math.round(((Number(seg.value) || 0) / total) * 100)}%` : '-'}
          </span>
        </li>
      ))}
    </ul>
  );
}

/*
 * Horizontal stage bar chart: one clean bar per stage with the count
 * at the end. Hovering a bar shows a cursor-following tooltip.
 */
export function StageBars({ items = [] }) {
  const { tip, bind } = useCursorTip();
  const max = Math.max(1, ...items.map((x) => Number(x.value) || 0));
  const total = items.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const n = Number(item.value) || 0;
        const pct = total ? Math.round((n / total) * 100) : 0;
        const text = `${item.label} · ${n} project${n === 1 ? '' : 's'} (${pct}%)`;
        return (
          <div key={item.label} className="flex items-center gap-3">
            <span className="text-sm text-secondary w-32 shrink-0 truncate flex items-center gap-2">
              {item.icon}
              {item.label}
            </span>
            <div
              tabIndex={0}
              aria-label={`${item.label}: ${n} project${n === 1 ? '' : 's'} (${pct}%)`}
              className="flex-1 h-3 rounded-full bg-neutral-soft outline-none"
              {...bind(text)}
            >
              <div
                className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                  n === 0 ? 'bg-transparent' : item.tone === 'lime' ? 'bg-accent' : 'bg-primary-700'
                }`}
                style={{ width: n === 0 ? 0 : `${Math.max(5, (n / max) * 100)}%` }}
              />
            </div>
            <span className="text-sm font-semibold text-ink w-6 text-right tabular-nums">{n}</span>
          </div>
        );
      })}
      <CursorTip tip={tip} />
    </div>
  );
}

/*
 * Project pipeline donut (dashboard Analytic view): thick flat-ended
 * stage segments with clean gaps, total in the centre, legend rows
 * with dot + stage + count + share. Hovering a segment or its legend
 * row highlights both and a tooltip follows the cursor beside it.
 * Real stage counts only.
 */
export function PipelineDonut({ segments = [] }) {
  const [hovered, setHovered] = useState(null);
  const { tip, show, move, hide } = useCursorTip();
  const total = segments.reduce((sum, x) => sum + (Number(x.value) || 0), 0);
  const active = hovered !== null ? segments[hovered] : null;
  const size = 196;
  const r = 78;
  const withTips = segments.map((seg) => {
    const pct = total ? Math.round(((Number(seg.value) || 0) / total) * 100) : 0;
    return {
      ...seg,
      tipText: `${seg.label} · ${seg.value} project${seg.value === 1 ? '' : 's'} (${pct}%)`,
    };
  });
  const clear = () => {
    setHovered(null);
    hide();
  };
  const enter = (i, text, e) => {
    setHovered(i);
    if (e && e.clientX) show(text, e.clientX, e.clientY);
    else if (e && e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      show(text, rect.left + rect.width / 2, rect.top);
    }
  };
  return (
    <div
      className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8"
      onMouseMove={(e) => move(e.clientX, e.clientY)}
      onMouseLeave={clear}
    >
      <div
        className="relative shrink-0"
        style={{ width: size, height: size }}
        role="img"
        aria-label="Project pipeline by stage"
      >
        <svg viewBox="0 0 196 196" width={size} height={size} className="-rotate-90">
          <circle cx="98" cy="98" r={r} fill="none" stroke="#eef3ec" strokeWidth="27" />
          <DonutSegments
            segments={withTips}
            total={total}
            cx={98}
            r={r}
            width={27}
            gap={4}
            hovered={hovered}
            onEnter={enter}
            onFocusSeg={enter}
            onLeave={clear}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8 pointer-events-none">
          <span className="text-3xl font-bold text-ink tabular-nums leading-9">
            {active ? active.value : total}
          </span>
          <span className="text-xs font-medium text-muted leading-4">
            {active ? active.label : 'total projects'}
          </span>
        </div>
      </div>
      <div className="flex-1 w-full min-w-0">
        <Legend
          segments={withTips}
          hovered={hovered}
          onHover={(i, e) => (i === null ? clear() : enter(i, withTips[i].tipText, e))}
          onMove={(e) => move(e.clientX, e.clientY)}
          onLeave={clear}
        />
      </div>
      <CursorTip tip={tip} />
    </div>
  );
}
