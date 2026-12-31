'use client';

import EntityTable from '@/component/common/EntityTable';
import { TRADE_ICONS } from '@/constants/icon-map';
import { fmtDate, tidy } from '@/utils/format';

const fields = [
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'date', label: 'Date', type: 'date', required: true },
  { key: 'author', label: 'Logged by' },
  { key: 'summary', label: 'Work summary', type: 'textarea', required: true },
  { key: 'trade', label: 'Main trade', type: 'select', options: ['Civil', 'Electrical', 'Plumbing', 'Carpentry', 'False Ceiling', 'Flooring', 'Furniture', 'Kitchen', 'Lighting', 'Painting', 'Decor', 'Appliances', 'Supervision', 'Other'] },
  { key: 'workers', label: 'Workers on site', type: 'number' },
  { key: 'issues', label: 'Issues / blockers', type: 'textarea' },
  // Site-log photo (Feature C) · upload via /api/uploads or paste a URL,
  // exactly like the other image fields.
  { key: 'image', label: 'Site photo', type: 'image', imageOptions: ['cover-living.webp', 'cover-office.webp', 'cover-kitchen.webp', 'cover-bedroom.webp', 'design-3d-living.webp'].map((f) => '/images/' + f) },
];

export default function ConstructionPage() {
  return (
    <EntityTable
      entity="sitelogs"
      module="construction"
      title="Construction · Site Logs"
      subtitle="Daily progress from site: what was done, crew size, blockers and a photo."
      view="cards"
      fields={fields}
      addLabel="site log"
      cardRender={(l, { Badge, Icon }) => (
        <div className="card h-full overflow-hidden group-hover/card:border-line-strong group-hover/card:shadow-dropdown transition-all duration-500">
          <div className="p-4 sm:p-5">
            {l.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.image} alt="Site progress" className="h-40 w-full object-cover rounded-md border border-line mb-4" />
            )}
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                <Icon name={TRADE_ICONS[l.trade] || 'hard-hat'} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-ink leading-snug">{tidy(l.summary)}</div>
                <div className="text-xs text-muted mt-1">
                  {fmtDate(l.date)} · {l.author} · {l.workers || 0} workers
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {l.trade && <span className="badge bg-primary-100 text-primary-800">{l.trade}</span>}
              {l.issues && l.issues !== 'None' && <Badge value="high">Issues reported</Badge>}
            </div>
            {l.issues && l.issues !== 'None' && (
              <div className="text-sm text-secondary mt-3 line-clamp-2">{l.issues}</div>
            )}
          </div>
        </div>
      )}
    />
  );
}
