'use client';

import EntityTable from '@/component/common/EntityTable';
import { fmtDate, tidy } from '@/utils/format';

const fields = [
  { key: 'title', label: 'Title', required: true },
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'type', label: 'Type', type: 'select', options: ['2D', '3D'] },
  { key: 'image', label: 'Image', type: 'image', imageOptions: ['design-2d-plan.webp', 'design-2d-elevation.webp', 'design-3d-living.webp', 'design-3d-kitchen.webp', 'design-3d-bedroom.webp', 'design-3d-office.webp', 'design-3d-cafe.webp', 'design-moodboard.webp'].map((f) => '/images/' + f) },
  { key: 'status', label: 'Status', type: 'select', options: ['draft', 'review', 'approved'] },
  { key: 'designer', label: 'Designer' },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function DesignsPage() {
  return (
    <EntityTable
      entity="designs"
      module="designs"
      title="2D / 3D Designs"
      subtitle="Layouts, elevations, renders and moodboards for each project."
      view="cards"
      addLabel="design"
      fields={fields}
      cardRender={(d, { Badge }) => (
        <div className="card h-full overflow-hidden group-hover/card:border-line-strong group-hover/card:shadow-dropdown transition-all duration-500">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.image || '/images/design-moodboard.webp'} alt="" className="h-40 w-full object-cover" />
          <div className="p-4 sm:p-5">
            <div className="text-base font-semibold text-ink leading-snug">{tidy(d.title)}</div>
            <div className="text-xs text-muted mt-1">{d.designer} · {fmtDate(d.date)}</div>
            <div className="flex items-center gap-2 mt-3">
              <span className="badge bg-primary-100 text-primary-800">{d.type}</span>
              <Badge value={d.status} />
            </div>
            {d.notes && <div className="text-sm text-secondary mt-3 line-clamp-2">{d.notes}</div>}
          </div>
        </div>
      )}
    />
  );
}
