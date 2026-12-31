import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';
import { PrintShell, PartyBlock, AccessDenied } from '@/component/print/PrintDocument';
import { fmtMoney, fmtDate } from '@/utils/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'BOQ — InterioSync' };

// /print/boq/[id] — id is the PROJECT id; items grouped by category.
export default async function PrintBoqPage({ params }) {
  const user = await getSession();
  if (!user) redirect('/login');
  if (user.role === 'client' || !canView(user.role, 'boq')) return <AccessDenied />;

  const { id } = await params;
  const project = plain([await (await getCollection('projects')).findById(id)])[0];
  if (!project) return <AccessDenied />;
  const [items, client] = await Promise.all([
    (await getCollection('boqitems')).find({ project: id }).then(plain),
    project.client
      ? (await getCollection('clients')).findById(project.client).then((c) => plain([c])[0])
      : null,
  ]);

  const groups = new Map();
  for (const item of items) {
    const category = item.category || 'Other';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(item);
  }
  const amountOf = (i) => (Number(i.qty) || 0) * (Number(i.rate) || 0);
  const grandTotal = items.reduce((s, i) => s + amountOf(i), 0);

  return (
    <PrintShell title="Bill of Quantities" subtitle={project.code || ''}>
      <div className="flex flex-wrap justify-between gap-6 mb-8">
        <PartyBlock label="Project" lines={[project.name, project.location, project.type]} />
        <PartyBlock label="Client" lines={[client?.name, client?.location, client?.email]} />
        <PartyBlock label="Date" lines={[fmtDate(new Date().toISOString())]} />
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-secondary">No BOQ items have been added to this project yet.</p>
      ) : (
        [...groups.entries()].map(([category, rows]) => (
          <section key={category} className="mb-7">
            <h2 className="text-md font-bold text-ink mb-2">{category}</h2>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className="th text-left">Item</th>
                  <th className="th text-left">Unit</th>
                  <th className="th text-right">Qty</th>
                  <th className="th text-right">Rate</th>
                  <th className="th text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i._id} className="border-b border-line-soft">
                    <td className="td text-ink">{i.item}</td>
                    <td className="td">{i.unit || '—'}</td>
                    <td className="td text-right tabular-nums">{Number(i.qty || 0).toLocaleString('en-IN')}</td>
                    <td className="td text-right tabular-nums">{fmtMoney(i.rate)}</td>
                    <td className="td text-right tabular-nums font-medium text-ink">{fmtMoney(amountOf(i))}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={4} className="td text-right font-semibold text-secondary">{category} subtotal</td>
                  <td className="td text-right tabular-nums font-bold text-ink">
                    {fmtMoney(rows.reduce((s, i) => s + amountOf(i), 0))}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        ))
      )}

      <div className="flex justify-end mt-4">
        <div className="w-64 border-t-2 border-line pt-3 flex items-baseline justify-between">
          <span className="text-sm font-semibold text-secondary">Grand total</span>
          <span className="text-lg font-bold text-ink tabular-nums">{fmtMoney(grandTotal)}</span>
        </div>
      </div>
    </PrintShell>
  );
}
