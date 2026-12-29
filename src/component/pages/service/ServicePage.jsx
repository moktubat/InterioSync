'use client';

import EntityTable from '@/component/common/EntityTable';
import { TRADE_ICONS } from '@/constants/icon-map';

const columns = [
  { key: 'title', label: 'Issue' },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'client', label: 'Client', type: 'option', optionEntity: 'clients' },
  { key: 'priority', label: 'Priority', type: 'badge' },
  { key: 'status', label: 'Status', type: 'badge' },
  { key: 'openedDate', label: 'Opened', type: 'date' },
  { key: 'assignee', label: 'Assignee' },
];

const fields = [
  { key: 'title', label: 'Issue title', required: true },
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'client', label: 'Client', type: 'select', optionEntity: 'clients' },
  { key: 'category', label: 'Trade', type: 'select', options: ['Civil', 'Electrical', 'Plumbing', 'Carpentry', 'False Ceiling', 'Flooring', 'Furniture', 'Kitchen', 'Lighting', 'Painting', 'Decor', 'Appliances', 'Supervision', 'Other'] },
  { key: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'] },
  { key: 'status', label: 'Status', type: 'select', options: ['open', 'in_progress', 'resolved'] },
  { key: 'openedDate', label: 'Opened on', type: 'date' },
  { key: 'closedDate', label: 'Closed on', type: 'date' },
  { key: 'assignee', label: 'Assigned to' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function ServicePage() {
  return (
    <EntityTable
      entity="tickets"
      module="service"
      title="After-sales Service"
      subtitle="Warranty and service tickets after handover — nothing slips through."
      columns={columns}
      fields={fields}
      rowIcon={(t) => TRADE_ICONS[t.category] || 'wrench'}
      addLabel="ticket"
    />
  );
}
