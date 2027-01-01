'use client';

import Link from 'next/link';
import EntityTable from '@/component/common/EntityTable';
import Icon from '@/ui/Icon';
import { INVOICE_ICONS } from '@/constants/icon-map';
import { fmtMoney, fmtShort, titleCase } from '@/utils/format';
import { Donut, Legend, MiniBars } from '@/ui/Charts';
import Progress from '@/ui/Progress';

const columns = [
  { key: 'number', label: 'Invoice No.', render: (x) => <span className="whitespace-nowrap">{x.number}</span> },
  { key: 'project', label: 'Project', type: 'option', optionEntity: 'projects' },
  { key: 'client', label: 'Client', type: 'option', optionEntity: 'clients' },
  { key: 'type', label: 'Type', render: (i) => titleCase(i.type) },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'paid', label: 'Paid', type: 'money' },
  { key: 'balance', label: 'Balance', align: 'right', exportValue: (i) => (Number(i.amount) || 0) - (Number(i.paid) || 0), render: (i) => <span className="tabular-nums text-ink">{fmtMoney((Number(i.amount) || 0) - (Number(i.paid) || 0))}</span> },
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
      title="Finance · Invoices & Payments"
      subtitle="Advances, milestone and final invoices with payment status."
      columns={columns}
      fields={fields}
      rowIcon={(i) => INVOICE_ICONS[i.type] || 'banknote'}
      addLabel="invoice"
      summary={(items) => {
        const total = items.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
        const paid = items.reduce((sum, i) => sum + (Number(i.paid) || 0), 0);
        const outstanding = Math.max(0, total - paid);
        const pct = total > 0 ? Math.round((paid / total) * 100) : 100;
        const byStatus = ['paid', 'pending', 'overdue'].map((status) => ({
          label: titleCase(status),
          value: items.filter((i) => i.status === status).length,
        })).filter((x) => x.value > 0);
        const recent = [...items]
          .sort((a, b) => String(a.date || a.dueDate || '').localeCompare(String(b.date || b.dueDate || '')))
          .slice(-7);
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="card pattern-dark stat-card stat-card-hero hover-lift text-white p-5 min-h-[172px] flex flex-col">
              <div className="text-sm font-medium text-white/75">Collected</div>
              <div className="text-3xl font-bold tabular-nums leading-10 mt-1">{fmtShort(paid)}</div>
              <div className="text-xs text-white/65">of {fmtShort(total)} invoiced</div>
              <div className="mt-auto pt-3">
                <div className="flex justify-between text-xs text-white/65 mb-1.5">
                  <span>Collection rate</span>
                  <span className="font-bold text-white tabular-nums">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
            <div className={`card stat-card hover-lift p-5 min-h-[172px] flex flex-col ${outstanding > 0 ? 'border-warning/50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm font-medium text-secondary">Outstanding</div>
                {outstanding > 0
                  ? <span className="badge stat-cue bg-warning-soft text-warning transition-colors duration-200">Needs attention</span>
                  : <span className="badge stat-cue bg-success-soft text-success transition-colors duration-200">All clear</span>}
              </div>
              <div className="text-3xl font-bold text-ink tabular-nums leading-10 mt-1">{fmtShort(outstanding)}</div>
              <div className="text-xs text-muted">Unpaid balance across {items.length} invoices</div>
              <div className="mt-auto pt-3"><MiniBars values={recent.length ? recent.map((i) => Number(i.amount) || 0) : [0]} labels={recent.map((i) => i.number || "Invoice")} formatValue={fmtShort} tone="amber" /></div>
            </div>
            <div className="card stat-card hover-lift p-5 min-h-[172px] flex items-center gap-5">
              <Donut segments={byStatus} size={112} centerValue={items.length} centerLabel="invoices" />
              <div className="flex-1 min-w-[130px]">
                <div className="text-sm font-bold text-ink mb-2.5">By status</div>
                <Legend segments={byStatus} />
              </div>
            </div>
          </div>
        );
      }}
      rowActions={(i) => (
        <Link href={`/print/invoice/${i._id}`} target="_blank" className="icon-btn hover:text-primary-800" title="Print invoice" aria-label="Print invoice">
          <Icon name="printer" size={16} />
        </Link>
      )}
    />
  );
}
