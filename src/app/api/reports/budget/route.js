import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';

/*
 * Budget vs actual (Feature D) — quoted vs committed vs invoiced.
 * GET ?projectId=… → { categories, unmatched, totals, project: { budget } }
 *
 * estimated  = Σ(qty × rate) from BOQ items, per category
 * committed  = Σ(amount) from purchase orders; a PO joins a category when
 *              its free-text `items` contains the category name
 *              (case-insensitive), otherwise it lands in `unmatched`
 * invoiced / paid = Σ(amount) / Σ(paid) from invoices
 * variance   = committed − estimated (positive = over budget)
 */
export async function GET(req) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (user.role === 'client' || !canView(user.role, 'projects')) {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }

  const projectId = new URL(req.url).searchParams.get('projectId');
  if (!projectId) {
    return NextResponse.json({ error: 'projectId is required' }, { status: 400 });
  }

  const project = plain([await (await getCollection('projects')).findById(projectId)])[0];
  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

  const [boq, pos, invoices] = await Promise.all([
    (await getCollection('boqitems')).find({ project: projectId }).then(plain),
    (await getCollection('purchaseorders')).find({ project: projectId }).then(plain),
    (await getCollection('invoices')).find({ project: projectId }).then(plain),
  ]);

  const byCategory = new Map();
  for (const item of boq) {
    const category = item.category || 'Other';
    const row = byCategory.get(category) || { category, estimated: 0, committed: 0 };
    row.estimated += (Number(item.qty) || 0) * (Number(item.rate) || 0);
    byCategory.set(category, row);
  }

  const unmatched = { category: 'Unmatched', estimated: 0, committed: 0, count: 0 };
  for (const po of pos) {
    const text = String(po.items || '').toLowerCase();
    const match = [...byCategory.keys()].find((c) => text.includes(c.toLowerCase()));
    if (match) byCategory.get(match).committed += Number(po.amount) || 0;
    else {
      unmatched.committed += Number(po.amount) || 0;
      unmatched.count += 1;
    }
  }

  const finish = (row) => ({
    ...row,
    variance: row.committed - row.estimated,
    variancePct: row.estimated ? ((row.committed - row.estimated) / row.estimated) * 100 : null,
  });

  const categories = [...byCategory.values()]
    .sort((a, b) => b.estimated - a.estimated)
    .map(finish);

  return NextResponse.json({
    categories,
    unmatched: finish(unmatched),
    totals: {
      estimated: categories.reduce((s, c) => s + c.estimated, 0),
      committed: pos.reduce((s, p) => s + (Number(p.amount) || 0), 0),
      invoiced: invoices.reduce((s, i) => s + (Number(i.amount) || 0), 0),
      paid: invoices.reduce((s, i) => s + (Number(i.paid) || 0), 0),
    },
    project: { budget: Number(project.budget) || 0 },
  });
}
