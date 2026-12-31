'use client';

import EntityTable from '@/component/common/EntityTable';

const columns = [
  { key: 'number', label: 'PO No.', render: (x) => <span className="whitespace-nowrap">{x.number}</span> },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'vendor', label: 'Vendor', type: 'option', optionEntity: 'vendors' },
  { key: 'items', label: 'Items' },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'status', label: 'Status', type: 'badge' },
  { key: 'expectedDelivery', label: 'Expected', type: 'date' },
];

const fields = [
  { key: 'number', label: 'PO number', required: true },
  { key: 'project', label: 'Project', type: 'select', optionEntity: 'projects' },
  { key: 'vendor', label: 'Vendor', type: 'select', optionEntity: 'vendors' },
  { key: 'items', label: 'Items summary', type: 'textarea' },
  { key: 'amount', label: 'Amount (৳)', type: 'number' },
  { key: 'status', label: 'Status', type: 'select', options: ['draft', 'sent', 'approved', 'delivered'] },
  { key: 'date', label: 'PO date', type: 'date' },
  { key: 'expectedDelivery', label: 'Expected delivery', type: 'date' },
];

export default function ProcurementPage() {
  return (
    <EntityTable
      entity="purchaseorders"
      module="procurement"
      title="Procurement · Purchase Orders"
      subtitle="Materials and furniture ordered from vendors for each project."
      columns={columns}
      fields={fields}
      rowIcon={() => 'truck'}
      addLabel="purchase order"
    />
  );
}
