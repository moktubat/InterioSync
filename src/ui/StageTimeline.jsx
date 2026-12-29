'use client';

import { useEffect, useRef } from 'react';
import { STAGE_LABELS, STAGES } from '@/constants/roles';
import { STAGE_ICONS } from '@/constants/icon-map';
import Icon from './Icon';

export function StageTimeline({ stage }) {
  const current = STAGES.indexOf(stage);
  const box = useRef(null);
  // On narrow screens, start with the current stage in view.
  useEffect(() => {
    function center() {
      const el = box.current;
      const step = el?.children[current];
      if (step) el.scrollLeft = step.offsetLeft - el.children[0].offsetLeft - (el.clientWidth - step.clientWidth) / 2;
    }
    center();
    window.addEventListener('resize', center);
    return () => window.removeEventListener('resize', center);
  }, [current]);
  return (
    <div ref={box} className="flex items-start overflow-x-auto pt-1 pb-2">
      {STAGES.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={s} className="relative flex-1 min-w-[96px] flex flex-col items-center gap-2 pt-1" aria-current={active ? 'step' : undefined}>
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-[19px] h-0.5 rounded-full left-[calc(-50%+22px)] right-[calc(50%+22px)] ${i <= current ? 'bg-primary-600' : 'bg-line-strong'}`}
              />
            )}
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                done
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : active
                    ? 'bg-surface border-primary-700 text-primary-800 ring-4 ring-accent'
                    : 'bg-surface border-line-strong text-muted'
              }`}
            >
              {done ? <Icon name="check" size={16} strokeWidth={2} /> : <Icon name={STAGE_ICONS[s]} size={18} />}
            </div>
            <span
              className={`text-xs text-center whitespace-nowrap ${
                active ? 'text-primary-800 font-bold' : done ? 'text-ink' : 'text-muted'
              }`}
            >
              {STAGE_LABELS[s]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default StageTimeline;
