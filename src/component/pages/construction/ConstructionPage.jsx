'use client';

import EntityTable from '@/component/common/EntityTable';
import { TRADE_ICONS } from '@/constants/icon-map';

const columns = [
  { key: 'summary', label: 'Work summary' },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'author', label: 'Logged by' },
  { key: 'workers', label: 'Workers', align: 'right' },
  { key: 'issues', label: 'Issues' },
];

const fields = [
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'date', label: 'Date', type: 'date', required: true },
  { key: 'author', label: 'Logged by' },
  { key: 'summary', label: 'Work summary', type: 'textarea', required: true },
  { key: 'trade', label: 'Main trade', type: 'select', options: ['Civil', 'Electrical', 'Plumbing', 'Carpentry', 'False Ceiling', 'Flooring', 'Furniture', 'Kitchen', 'Lighting', 'Painting', 'Decor', 'Appliances', 'Supervision', 'Other'] },
  { key: 'workers', label: 'Workers on site', type: 'number' },
  { key: 'issues', label: 'Issues / blockers', type: 'textarea' },
];

export default function ConstructionPage() {
  return (
    <EntityTable
      entity="sitelogs"
      module="construction"
      title="Construction — Site Logs"
      subtitle="Daily progress from site: what was done, crew size and blockers."
      columns={columns}
      fields={fields}
      rowIcon={(l) => TRADE_ICONS[l.trade] || 'hard-hat'}
      addLabel="site log"
    />
  );
}
