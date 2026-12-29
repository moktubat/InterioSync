'use client';

import EntityTable from '@/component/common/EntityTable';
import { PROJECT_TYPE_ICONS } from '@/constants/icon-map';

const columns = [
  { key: 'name', label: 'Client' },
  { key: 'type', label: 'Type' },
  { key: 'phone', label: 'Phone', render: (x) => <span className="whitespace-nowrap tabular-nums">{x.phone || '—'}</span> },
  { key: 'email', label: 'Email' },
  { key: 'location', label: 'Location' },
  { key: 'status', label: 'Status', type: 'badge' },
];

// NOTE: `render` belongs to columns only — field definitions never render.
const fields = [
  { key: 'name', label: 'Client name', required: true },
  { key: 'type', label: 'Type', type: 'select', options: ['Residential', 'Commercial', 'Renovation'] },
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
  { key: 'location', label: 'Location' },
  { key: 'status', label: 'Status', type: 'select', options: ['lead', 'active', 'closed'] },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function ClientsPage() {
  return (
    <EntityTable
      entity="clients"
      module="clients"
      title="Clients"
      subtitle="Everyone the studio serves — leads, active and closed clients."
      columns={columns}
      fields={fields}
      rowIcon={(c) => PROJECT_TYPE_ICONS[c.type]}
      addLabel="client"
    />
  );
}
