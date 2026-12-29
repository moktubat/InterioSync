'use client';

import Icon from '@/ui/Icon';
import EntityTable from '@/component/common/EntityTable';
import { TRADE_ICONS } from '@/constants/icon-map';

const columns = [
  { key: 'name', label: 'Vendor' },
  { key: 'category', label: 'Category' },
  { key: 'contactPerson', label: 'Contact person' },
  { key: 'phone', label: 'Phone', render: (x) => <span className="whitespace-nowrap tabular-nums">{x.phone || '—'}</span> },
  { key: 'email', label: 'Email' },
  { key: 'rating', label: 'Rating', render: (v) => (v.rating ? <span className="inline-flex items-center gap-1 tabular-nums"><Icon name="star" size={16} className="text-warning" />{v.rating}</span> : '—') },
  { key: 'status', label: 'Status', type: 'badge' },
];

// NOTE: `render` belongs to columns only — field definitions never render.
const fields = [
  { key: 'name', label: 'Vendor name', required: true },
  { key: 'category', label: 'Category', type: 'select', options: ['Carpentry', 'Furniture', 'Lighting', 'Painting', 'Flooring', 'Plumbing', 'Decor', 'Materials', 'Appliances', 'Civil', 'Other'] },
  { key: 'contactPerson', label: 'Contact person' },
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
  { key: 'rating', label: 'Rating (0–5)', type: 'number' },
  { key: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'] },
];

export default function VendorsPage() {
  return (
    <EntityTable
      entity="vendors"
      module="vendors"
      title="Vendors"
      subtitle="Suppliers and contractors the studio buys from."
      columns={columns}
      fields={fields}
      rowIcon={(v) => TRADE_ICONS[v.category]}
      addLabel="vendor"
    />
  );
}
