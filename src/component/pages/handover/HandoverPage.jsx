'use client';

import EntityTable from '@/component/common/EntityTable';

const columns = [
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'date', label: 'Handover date', type: 'date' },
  { key: 'status', label: 'Status', type: 'badge' },
  { key: 'signedBy', label: 'Signed by' },
  { key: 'checklist', label: 'Checklist' },
];

const fields = [
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'date', label: 'Handover date', type: 'date' },
  { key: 'status', label: 'Status', type: 'select', options: ['pending', 'completed'] },
  { key: 'signedBy', label: 'Signed off by' },
  { key: 'checklist', label: 'Checklist / snags', type: 'textarea' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function HandoverPage() {
  return (
    <EntityTable
      entity="handovers"
      module="handover"
      title="Handover"
      subtitle="Final walkthroughs, snag lists and client sign-offs."
      columns={columns}
      fields={fields}
      rowIcon={() => 'key'}
      addLabel="handover"
    />
  );
}
