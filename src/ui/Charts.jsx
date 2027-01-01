'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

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
 *
 * Round 9 bug fix: the tooltip is rendered through a portal into
 * document.body. It used to live inside the KPI card, and the card
 * hover lift applies a CSS transform. A transformed ancestor becomes
 * the containing block for position:fixed descendants, so the
 * viewport cursor coordinates were offset by the card position and
 * the tooltip landed far below the card, towards the bottom of the
 * screen, on the top row of KPI cards. In the body portal no
 * ancestor transform, filter or backdrop can move it, so fixed
 * really means fixed to the viewport beside the cursor.
 *
 * Round 10: the tooltip must also stay INSIDE its own card. Clamping
 * to the viewport alone let a tooltip for the rightmost Pipeline
 * value bars spill rightwards over the neighbouring Outstanding
 * card. Every show/move now carries the owning card rect (closest
 * .card, recomputed on each mousemove so scroll, resize and the
 * hover lift stay correct), and placement flips/clamps inside that
 * rect with an 8px inner margin, with the viewport as outer safety.
 * The card a tooltip belongs to is the card it is seen in.
 *
 * Round 11: normal reveal only. The tooltip fades in once with
 * opacity, in place, with no slide or scale. Moving between bars,
 * segments or legend rows keeps the same tooltip mounted and only
 * updates its text and position, like the Analytic donut already
 * behaved. Text is two centred lines: name on line one, detail and
 * value together on line two.
 */
const TIP_MARGIN = 8;
const TIP_GAP = 14;
const TIP_MAX_WIDTH = 220;

// Rect of the card (or chart container) that owns this tooltip.
function tipBoundsFromEvent(e) {
  const el = e && e.currentTarget;
  if (!el || typeof el.getBoundingClientRect !== 'function') return null;
  const host =
    (typeof el.closest === 'function' &&
      (el.closest('.card') || el.closest('[data-tip-bounds]'))) ||
    el;
  const r = host.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
}

/*
 * Place a width x height tooltip beside cursor (x, y), preferring
 * above-right, flipping below near the top and left near the right
 * edge, then clamping inside bounds (the owning card) intersected
 * with the viewport, TIP_MARGIN inside on every side.
 */
function placeTip({ x, y, width, height, bounds, viewportWidth, viewportHeight }) {
  const innerLeft = Math.max(bounds ? bounds.left + TIP_MARGIN : TIP_MARGIN, TIP_MARGIN);
  const innerTop = Math.max(bounds ? bounds.top + TIP_MARGIN : TIP_MARGIN, TIP_MARGIN);
  const innerRight = Math.min(
    bounds ? bounds.right - TIP_MARGIN : viewportWidth - TIP_MARGIN,
    viewportWidth - TIP_MARGIN
  );
  const innerBottom = Math.min(
    bounds ? bounds.bottom - TIP_MARGIN : viewportHeight - TIP_MARGIN,
    viewportHeight - TIP_MARGIN
  );
  let left = x + TIP_GAP;
  if (left + width > innerRight) left = x - TIP_GAP - width;
  let top = y - TIP_GAP - height;
  if (top < innerTop) top = y + TIP_GAP;
  left = Math.max(innerLeft, Math.min(left, innerRight - width));
  top = Math.max(innerTop, Math.min(top, innerBottom - height));
  return { left, top, innerLeft, innerTop, innerRight, innerBottom };
}
// "Nexus Workspaces · Office Fit-out · ৳1.20 Cr" becomes two lines:
// "Nexus Workspaces" / "Office Fit-out ৳1.20 Cr". Two-part labels put
// the value on line two; a single part stays on one line.
function tipLines(text) {
  const parts = String(text == null ? '' : text)
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) return parts;
  return [parts[0], parts.slice(1).join(' ')];
}

function useCursorTip() {
  const [tip, setTip] = useState(null); // { text, x, y, bounds }
  const show = (text, x, y, bounds) => setTip({ text, x, y, bounds: bounds || null });
  const move = (x, y, bounds) =>
    setTip((t) => (t ? { ...t, x, y, bounds: bounds || t.bounds } : t));
  const hide = () => setTip(null);
  // Handlers for one hoverable element with a fixed label. No
  // onMouseLeave here: leaving one bar for the next must not unmount
  // and re-animate the tooltip. The chart container hides it when
  // the pointer leaves the whole chart.
  const bind = (text) => ({
    onMouseEnter: (e) => show(text, e.clientX, e.clientY, tipBoundsFromEvent(e)),
    onMouseMove: (e) => move(e.clientX, e.clientY, tipBoundsFromEvent(e)),
    onFocus: (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      show(text, r.left + r.width / 2, r.top, tipBoundsFromEvent(e));
    },
    onBlur: hide,
  });
  return { tip, show, move, hide, bind };
}

function CursorTip({ tip }) {
  const ref = useRef(null);
  // Keep the last tooltip mounted so leaving fades it out and moving
  // between data points only swaps text and position. It never
  // remounts per datum, so the fade runs once on entry, not per bar.
  const [shown, setShown] = useState(null);
  const [pos, setPos] = useState(null);
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    if (tip) setShown(tip);
    else setVisible(false);
  }, [tip]);
  useLayoutEffect(() => {
    if (!shown || !ref.current) return undefined;
    const { width, height } = ref.current.getBoundingClientRect();
    setPos(
      placeTip({
        x: shown.x,
        y: shown.y,
        width,
        height,
        bounds: shown.bounds,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      })
    );
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, [shown]);
  if (!shown || typeof document === 'undefined') return null;
  const lines = tipLines(shown.text);
  return createPortal(
    <span
      ref={ref}
      className="chart-tooltip"
      role="tooltip"
      aria-hidden={!visible}
      style={{
        left: pos ? pos.left : shown.x,
        top: pos ? pos.top : shown.y,
        opacity: visible && pos ? 1 : 0,
        // Never wider or taller than the owning card inner area, so
        // long labels wrap inside their own card instead of spilling.
        maxWidth: shown.bounds
          ? Math.min(TIP_MAX_WIDTH, Math.max(80, shown.bounds.width - TIP_MARGIN * 2))
          : undefined,
        maxHeight: shown.bounds ? Math.max(40, shown.bounds.height - TIP_MARGIN * 2) : undefined,
      }}
    >
      {lines.map((line, i) => (
        <span key={i} className={i === 0 ? 'chart-tooltip-title' : 'chart-tooltip-detail'}>
          {line}
        </span>
      ))}
    </span>,
    document.body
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
  const { tip, bind, hide } = useCursorTip();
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
    <div className="flex items-end gap-1.5" style={{ height }} role="img" aria-label="Mini bar chart" data-tip-bounds onMouseLeave={hide}>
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
  const { tip, bind, hide } = useCursorTip();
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
    <div className="relative" style={{ height }} role="img" aria-label="Trend sparkline" data-tip-bounds onMouseLeave={hide}>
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
      onMouseMove={(e) => move(e.clientX, e.clientY, tipBoundsFromEvent(e))}
      onMouseLeave={clear}
      data-tip-bounds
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
            show(text, e.clientX, e.clientY, tipBoundsFromEvent(e));
          }}
          onFocusSeg={(i, text, e) => {
            setHovered(i);
            const rect = e.currentTarget.getBoundingClientRect();
            show(text, rect.left + rect.width / 2, rect.top, tipBoundsFromEvent(e));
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
  const { tip, bind, hide } = useCursorTip();
  const max = Math.max(1, ...items.map((x) => Number(x.value) || 0));
  const total = items.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return (
    <div className="space-y-3" data-tip-bounds onMouseLeave={hide}>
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
    if (e && e.clientX) show(text, e.clientX, e.clientY, tipBoundsFromEvent(e));
    else if (e && e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      show(text, rect.left + rect.width / 2, rect.top, tipBoundsFromEvent(e));
    }
  };
  return (
    <div
      className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8"
      data-tip-bounds
      onMouseMove={(e) => move(e.clientX, e.clientY, tipBoundsFromEvent(e))}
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
          onMove={(e) => move(e.clientX, e.clientY, tipBoundsFromEvent(e))}
          onLeave={clear}
        />
      </div>
      <CursorTip tip={tip} />
    </div>
  );
}
