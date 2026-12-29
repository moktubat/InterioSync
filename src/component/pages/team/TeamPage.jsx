'use client';

import EntityTable from '@/component/common/EntityTable';

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'designation', label: 'Designation' },
  { key: 'dept', label: 'Department' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone', render: (x) => <span className="whitespace-nowrap tabular-nums">{x.phone || '—'}</span> },
  { key: 'joinedDate', label: 'Joined', type: 'date' },
  { key: 'status', label: 'Status', type: 'badge' },
];

const fields = [
  { key: 'name', label: 'Name', required: true },
  { key: 'designation', label: 'Designation' },
  { key: 'dept', label: 'Department', type: 'select', options: ['Management', 'Design', 'Visualization', 'Execution', 'Procurement', 'Finance', 'Sales', 'HR', 'Service'] },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'joinedDate', label: 'Joined on', type: 'date' },
  { key: 'avatar', label: 'Avatar', type: 'image', imageOptions: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => `/images/av-${n}.svg`) },
  { key: 'status', label: 'Status', type: 'select', options: ['active', 'on_leave'] },
];

export default function TeamPage() {
  return (
    <EntityTable
      entity="employees"
      module="team"
      title="Team"
      subtitle="The studio roster — designers, engineers, managers and support."
      columns={columns}
      fields={fields}
      rowImage={(m) => m.avatar}
      rowIcon={() => 'client'}
      addLabel="member"
    />
  );
}
