import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';
import { isClient, clientProjectIds } from '@/lib/client-scope';
import { PrintShell, PartyBlock, AccessDenied } from '@/component/print/PrintDocument';
import Badge from '@/ui/Badge';
import { fmtMoney, fmtDate, titleCase } from '@/utils/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Invoice — InterioSync' };

// Staff with finance access, or the client the invoice belongs to.
export default async function PrintInvoicePage({ params }) {
  const user = await getSession();
  if (!user) redirect('/login');

  const { id } = await params;
  const invoice = plain([await (await getCollection('invoices')).findById(id)])[0];
  if (!invoice) return <AccessDenied />;

  let allowed = !isClient(user) && canView(user.role, 'finance');
  if (isClient(user)) {
    const own = await clientProjectIds(user);
    allowed =
      String(invoice.client) === String(user.clientId) ||
      own.includes(String(invoice.project));
  }
  if (!allowed) return <AccessDenied />;

  const [project, client] = await Promise.all([
    invoice.project
      ? (await getCollection('projects')).findById(invoice.project).then((p) => plain([p])[0])
      : null,
    invoice.client
      ? (await getCollection('clients')).findById(invoice.client).then((c) => plain([c])[0])
      : null,
  ]);

  const amount = Number(invoice.amount) || 0;
  const paid = Number(invoice.paid) || 0;
  const balance = amount - paid;

  return (
    <PrintShell title="Invoice" subtitle={invoice.number}>
      <div className="flex flex-wrap justify-between gap-6 mb-8">
        <PartyBlock label="Billed to" lines={[client?.name, client?.location, client?.email, client?.phone]} />
        <PartyBlock label="Project" lines={[project?.name, project?.location, project?.code]} />
        <div>
          <div className="text-xs font-semibold text-muted uppercase tracking-wide">Status</div>
          <div className="mt-1.5"><Badge value={invoice.status} /></div>
          <div className="text-sm text-secondary mt-3">Issued: {fmtDate(invoice.date)}</div>
          <div className="text-sm text-secondary">Due: {fmtDate(invoice.dueDate)}</div>
          <div className="text-sm text-secondary">Type: {titleCase(invoice.type || '')}</div>
        </div>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-line">
            <th className="th text-left">Description</th>
            <th className="th text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-line-soft">
            <td className="td text-ink">
              {titleCase(invoice.type || 'Invoice')} — {project?.name || 'Interior project'}
            </td>
            <td className="td text-right tabular-nums font-medium text-ink">{fmtMoney(amount)}</td>
          </tr>
        </tbody>
      </table>

      <div className="flex justify-end mt-5">
        <dl className="w-64 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-secondary">Invoice amount</dt>
            <dd className="tabular-nums font-medium text-ink">{fmtMoney(amount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-secondary">Paid</dt>
            <dd className="tabular-nums font-medium text-ink">{fmtMoney(paid)}</dd>
          </div>
          <div className="flex justify-between border-t-2 border-line pt-2.5">
            <dt className="font-semibold text-ink">Balance due</dt>
            <dd className="tabular-nums text-lg font-bold text-ink">{fmtMoney(balance)}</dd>
          </div>
        </dl>
      </div>

      {invoice.notes && (
        <div className="mt-8">
          <div className="text-xs font-semibold text-muted uppercase tracking-wide">Notes</div>
          <p className="text-sm text-secondary mt-1.5 whitespace-pre-wrap">{invoice.notes}</p>
        </div>
      )}
    </PrintShell>
  );
}
