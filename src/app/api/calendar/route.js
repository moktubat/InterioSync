import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';

/*
 * Calendar (Feature H) · every date the studio works with, one month.
 * GET ?month=YYYY-MM → { days: { 'YYYY-MM-DD': [{ kind, label, link, tone }] } }
 * Each source is filtered by the role's canView of its module, so a role
 * without finance access never receives invoice chips. Clients: 403.
 */
export async function GET(req) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (user.role === 'client') {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }

  const monthParam = new URL(req.url).searchParams.get('month') || '';
  const month = /^\d{4}-\d{2}$/.test(monthParam)
    ? monthParam
    : new Date().toISOString().slice(0, 7);

  const days = {};
  const add = (date, chip) => {
    if (!date || !String(date).startsWith(month)) return;
    const key = String(date).slice(0, 10);
    (days[key] = days[key] || []).push(chip);
  };
  const load = async (entity) => plain(await (await getCollection(entity)).find({}));

  if (canView(user.role, 'projects')) {
    for (const p of await load('projects')) {
      add(p.startDate, { kind: 'project', label: `${p.name} starts`, link: `/projects/${p._id}`, tone: 'primary' });
      add(p.dueDate, { kind: 'project', label: `${p.name} due`, link: `/projects/${p._id}`, tone: 'primary' });
    }
    for (const t of await load('tasks')) {
      if (t.status === 'done') continue;
      add(t.dueDate, {
        kind: 'task',
        label: t.title,
        link: t.projectId ? `/projects/${t.projectId}` : '/dashboard',
        tone: 'neutral',
      });
    }
  }
  if (canView(user.role, 'procurement')) {
    for (const po of await load('purchaseorders')) {
      add(po.expectedDelivery, {
        kind: 'po',
        label: `${po.number} delivery expected`,
        link: '/procurement',
        tone: 'info',
      });
    }
  }
  if (canView(user.role, 'finance')) {
    for (const inv of await load('invoices')) {
      add(inv.dueDate, {
        kind: 'invoice',
        label: `${inv.number} due`,
        link: '/finance',
        tone: inv.status === 'paid' ? 'success' : 'warning',
      });
    }
  }
  if (canView(user.role, 'handover')) {
    const projects = canView(user.role, 'projects') ? await load('projects') : [];
    const nameOf = (id) => projects.find((p) => String(p._id) === String(id))?.name;
    for (const h of await load('handovers')) {
      add(h.date, {
        kind: 'handover',
        label: `Handover${nameOf(h.project) ? ` · ${nameOf(h.project)}` : ''}`,
        link: h.project ? `/projects/${h.project}` : '/handover',
        tone: 'accent',
      });
    }
  }

  return NextResponse.json({ month, days });
}
