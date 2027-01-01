'use client';

import Link from 'next/link';
import EntityTable from '@/component/common/EntityTable';
import Icon from '@/ui/Icon';
import { TRADE_ICONS } from '@/constants/icon-map';
import { fmtMoney } from '@/utils/format';

const columns = [
  { key: 'item', label: 'Item' },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'category', label: 'Category' },
  { key: 'qty', label: 'Qty', align: 'right', render: (i) => Number(i.qty || 0).toLocaleString('en-IN') },
  { key: 'unit', label: 'Unit' },
  { key: 'rate', label: 'Rate', type: 'money' },
  { key: 'amount', label: 'Amount', align: 'right', exportValue: (i) => (Number(i.qty) || 0) * (Number(i.rate) || 0), render: (i) => <span className="tabular-nums text-ink">{fmtMoney((Number(i.qty) || 0) * (Number(i.rate) || 0))}</span> },
  { key: 'status', label: 'Status', type: 'badge' },
];

const fields = [
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'category', label: 'Category', type: 'select', options: ['Civil', 'Electrical', 'Plumbing', 'Carpentry', 'False Ceiling', 'Flooring', 'Furniture', 'Kitchen', 'Lighting', 'Painting', 'Decor', 'Appliances', 'Supervision', 'Other'] },
  { key: 'item', label: 'Item description', required: true },
  { key: 'unit', label: 'Unit', type: 'select', options: ['sqft', 'rft', 'rmt', 'nos', 'lots', 'qty'] },
  { key: 'qty', label: 'Quantity', type: 'number', required: true },
  { key: 'rate', label: 'Rate (৳)', type: 'number', required: true },
  { key: 'status', label: 'Status', type: 'select', options: ['pending', 'approved'] },
];

export default function BOQPage() {
  return (
    <EntityTable
      entity="boqitems"
      module="boq"
      title="Bill of Quantities (BOQ)"
      subtitle="Item-wise scope and rates per project. Amount = qty × rate."
      columns={columns}
      fields={fields}
      rowIcon={(b) => TRADE_ICONS[b.category]}
      addLabel="BOQ item"
      rowActions={(b) => b.project ? (
        <Link href={`/print/boq/${b.project}`} target="_blank" className="icon-btn hover:text-primary-800" title="Print project BOQ" aria-label="Print project BOQ">
          <Icon name="printer" size={16} />
        </Link>
      ) : null}
    />
  );
}
