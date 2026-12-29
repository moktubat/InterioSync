'use client';

import { TONES } from './Badge';
import { STAGE_LABELS } from '@/constants/roles';
import { STAGE_ICONS } from '@/constants/icon-map';
import { titleCase } from '@/utils/format';
import Icon from './Icon';

const STAGE_TONES = {
  lead: 'slate',
  proposal: 'purple',
  design: 'pink',
  boq: 'purple',      // filled below with a deeper tint
  procurement: 'amber',
  construction: 'amber',
  handover: 'blue',
  aftersales: 'red',
  completed: 'green',
};

export function StageBadge({ stage }) {
  const t = STAGE_TONES[stage] || 'slate';
  const cls =
    stage === 'boq'
      ? 'bg-primary-200 text-primary-800'
      : TONES[t];
  return (
    <span className={`badge ${cls}`}>
      <Icon name={STAGE_ICONS[stage]} size={14} />
      {STAGE_LABELS[stage] || titleCase(stage)}
    </span>
  );
}

export default StageBadge;
