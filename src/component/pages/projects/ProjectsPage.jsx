'use client';

import { useContext } from 'react';
import Link from 'next/link';
import Icon from '@/ui/Icon';
import { UserContext } from '@/component/common/AppShell';
import EntityTable from '@/component/common/EntityTable';
import { PROJECT_TYPE_ICONS } from '@/constants/icon-map';
import { STAGES, STAGE_LABELS } from '@/constants/roles';
import { fmtShort, fmtDate, tidy } from '@/utils/format';

const fields = [
  { key: 'name', label: 'Project name', required: true },
  { key: 'client', label: 'Client', type: 'select', optionEntity: 'clients' },
  { key: 'type', label: 'Type', type: 'select', options: ['Residential', 'Commercial', 'Renovation'] },
  { key: 'location', label: 'Location' },
  { key: 'budget', label: 'Budget (৳)', type: 'number' },
  { key: 'spent', label: 'Spent so far (৳)', type: 'number' },
  { key: 'startDate', label: 'Start date', type: 'date' },
  { key: 'dueDate', label: 'Due date', type: 'date' },
  { key: 'stage', label: 'Stage', type: 'select', options: STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] })) },
  { key: 'progress', label: 'Progress %', type: 'number' },
  { key: 'manager', label: 'Project manager' },
  { key: 'coverImage', label: 'Cover image', type: 'image', imageOptions: ['cover-living.webp', 'cover-kitchen.webp', 'cover-bedroom.webp', 'cover-villa.webp', 'cover-office.webp', 'cover-cafe.webp', 'cover-penthouse.webp', 'cover-bathroom.webp', 'cover-clinic.webp'].map((f) => '/images/' + f) },
  { key: 'description', label: 'Description', type: 'textarea' },
];

export default function ProjectsPage() {
  const user = useContext(UserContext);
  return (
    <EntityTable
      entity="projects"
      module="projects"
      title="Projects"
      subtitle="Every project shares one record · click a card to open its full lifecycle."
      view="cards"
      addLabel="project"
      fields={fields}
      linkTo={(p) => `/projects/${p._id}`}
      rowActions={user?.role === 'client' ? undefined : (p) => (
        <Link
          href={`/projects/${p._id}#cost-tracking`}
          className="h-10 w-10 md:h-8 md:w-8 inline-flex items-center justify-center rounded-md bg-surface/95 backdrop-blur border border-line text-secondary hover:text-primary-800 hover:border-primary-400 transition-colors duration-500 shadow-dropdown"
          title="Cost tracking"
          aria-label="Cost tracking"
        >
          <Icon name="calculator" size={16} />
        </Link>
      )}
      cardRender={(p, { StageBadge, Progress }) => (
        <div className="card h-full flex flex-col overflow-hidden group-hover/card:border-line-strong group-hover/card:shadow-dropdown transition-all duration-500">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.coverImage || '/images/cover-living.webp'} alt="" className="h-44 sm:h-40 w-full object-cover" />
          <div className="p-4 sm:p-5 flex-1 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div className="text-base font-semibold text-ink leading-snug">{tidy(p.name)}</div>
              <span className="badge bg-neutral-soft text-neutral-strong font-mono shrink-0">{p.code || ''}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted mt-1.5">
              <span className="inline-flex items-center gap-1"><Icon name="map-pin" size={14} />{p.location}</span>
              <span className="inline-flex items-center gap-1"><Icon name={PROJECT_TYPE_ICONS[p.type] || 'house'} size={14} />{p.type}</span>
            </div>
            <div className="flex items-center gap-2.5 mt-auto pt-4">
              <StageBadge stage={p.stage} />
              {p.budget != null && <span className="text-sm font-bold text-ink tabular-nums">{fmtShort(p.budget)}</span>}
            </div>
            <div className="mt-3"><Progress value={p.progress} /></div>
            <div className="flex justify-between text-xs text-muted mt-2">
              <span className="tabular-nums">{p.progress || 0}% done</span>
              <span className="inline-flex items-center gap-1"><Icon name="calendar" size={14} />Due {fmtDate(p.dueDate)}</span>
            </div>
          </div>
        </div>
      )}
    />
  );
}
