'use client';

import Link from 'next/link';
import EntityTable from '@/component/common/EntityTable';
import Icon from '@/ui/Icon';

const columns = [
  { key: 'title', label: 'Proposal' },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'version', label: 'Version' },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'status', label: 'Status', type: 'badge' },
  { key: 'date', label: 'Date', type: 'date' },
];

const fields = [
  { key: 'title', label: 'Title', required: true },
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'version', label: 'Version', default: 'v1.0' },
  { key: 'amount', label: 'Amount (৳)', type: 'number' },
  { key: 'status', label: 'Status', type: 'select', options: ['draft', 'sent', 'approved', 'rejected'] },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function ProposalsPage() {
  return (
    <EntityTable
      entity="proposals"
      module="proposals"
      title="Proposals"
      subtitle="Scope and pricing documents sent to clients, tracked to approval."
      columns={columns}
      fields={fields}
      rowIcon={() => 'proposal'}
      addLabel="proposal"
      rowActions={(x) => (
        <Link href={`/print/proposal/${x._id}`} target="_blank" className="icon-btn hover:text-primary-800" title="Print proposal" aria-label="Print proposal">
          <Icon name="printer" size={16} />
        </Link>
      )}
    />
  );
}
