'use client';

import EntityTable from '@/component/common/EntityTable';
import { fmtDate, tidy } from '@/utils/format';
import { RESOURCE_ICONS } from '@/constants/icon-map';
import Icon from '@/ui/Icon';

const fields = [
  { key: 'title', label: 'Title', required: true },
  { key: 'type', label: 'Type', type: 'select', options: ['link', 'file', 'photo', 'note'] },
  { key: 'url', label: 'URL or file path' },
  { key: 'project', label: 'Related project (optional)', type: 'select', optionEntity: 'projects' },
  { key: 'sharedBy', label: 'Shared by' },
  { key: 'tags', label: 'Tags (comma separated)' },
  { key: 'date', label: 'Date', type: 'date' },
];

export default function ResourcesPage() {
  return (
    <EntityTable
      entity="resources"
      module="resources"
      title="Shared Resources"
      subtitle="Files, links and notes the whole studio can access."
      view="cards"
      addLabel="resource"
      fields={fields}
      cardRender={(r) => (
        <div className="card h-full p-4 sm:p-5 group-hover/card:border-line-strong group-hover/card:shadow-dropdown transition-all duration-500">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-md flex items-center justify-center shrink-0 icon-tile">
              <Icon name={RESOURCE_ICONS[r.type] || 'folder'} size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-base font-semibold text-ink leading-snug pr-20 md:pr-[68px]">{tidy(r.title)}</div>
              <div className="text-xs text-muted mt-1">Shared by {r.sharedBy} · {fmtDate(r.date)}</div>
              {r.url && r.type === 'link' && (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-800 hover:text-primary-700 hover:underline underline-offset-2 break-all mt-1.5"
                >
                  {r.url}
                  <Icon name="external-link" size={14} className="shrink-0" />
                </a>
              )}
              {r.tags && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {String(r.tags).split(',').map((t) => (
                    <span key={t} className="badge bg-neutral-soft text-neutral-strong font-normal">{t.trim()}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    />
  );
}
