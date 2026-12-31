'use client';

import Link from 'next/link';
import EntityTable from '@/component/common/EntityTable';
import Icon from '@/ui/Icon';
import { INVOICE_ICONS } from '@/constants/icon-map';
import { fmtMoney, titleCase } from '@/utils/format';

const columns = [
  { key: 'number', label: 'Invoice No.', render: (x) => <span className="whitespace-nowrap">{x.number}</span> },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'client', label: 'Client', type: 'option', optionEntity: 'clients' },
  { key: 'type', label: 'Type', render: (i) => titleCase(i.type) },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'paid', label: 'Paid', type: 'money' },
  { key: 'balance', label: 'Balance', align: 'right', render: (i) => <span className="font-semibold text-ink">{fmtMoney((Number(i.amount) || 0) - (Number(i.paid) || 0))}</span> },
  { key: 'status', label: 'Status', type: 'badge' },
  { key: 'dueDate', label: 'Due', type: 'date' },
];

const fields = [
  { key: 'number', label: 'Invoice number', required: true },
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'client', label: 'Client', type: 'select', optionEntity: 'clients' },
  { key: 'type', label: 'Type', type: 'select', options: ['advance', 'milestone', 'procurement', 'final'] },
  { key: 'amount', label: 'Amount (৳)', type: 'number', required: true },
  { key: 'paid', label: 'Paid (৳)', type: 'number' },
  { key: 'status', label: 'Status', type: 'select', options: ['pending', 'paid', 'overdue'] },
  { key: 'date', label: 'Invoice date', type: 'date' },
  { key: 'dueDate', label: 'Due date', type: 'date' },
];

export default function FinancePage() {
  return (
    <EntityTable
      entity="invoices"
      module="finance"
      title="Finance — Invoices & Payments"
      subtitle="Advances, milestone and final invoices with payment status."
      columns={columns}
      fields={fields}
      rowIcon={(i) => INVOICE_ICONS[i.type] || 'banknote'}
      addLabel="invoice"
      rowActions={(i) => (
        <Link href={`/print/invoice/${i._id}`} target="_blank" className="icon-btn hover:text-primary-800" title="Print invoice" aria-label="Print invoice">
          <Icon name="printer" size={16} />
        </Link>
      )}
    />
  );
}
