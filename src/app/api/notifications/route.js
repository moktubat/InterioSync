import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';
import { isClient, clientProjectIds } from '@/lib/client-scope';

/*
 * Notification centre (Feature A) — dedicated route, never generic CRUD.
 *   GET              → { items (latest 50, newest first), unread }
 *   POST { ids }     → mark those read        POST { all: true } → all read
 *   DELETE ?id=…     → remove one (owner only)
 *
 * Overdue invoice / PO reminders are computed on read (no cron): they are
 * synthesized fresh each GET, flagged `computed: true`, and have no read
 * action — they disappear when the invoice is paid / PO delivered.
 */

const today = () => new Date().toISOString().slice(0, 10);

async function computedReminders(user) {
  const items = [];
  const now = today();

  if (canView(user.role, 'finance')) {
    const invoices = plain(await (await getCollection('invoices')).find({}));
    // Clients only ever see reminders for their own projects.
    const own = isClient(user) ? await clientProjectIds(user) : null;
    for (const inv of invoices) {
      if (inv.status === 'paid' || !inv.dueDate || inv.dueDate >= now) continue;
      if (own && !own.includes(String(inv.project))) continue;
      items.push({
        _id: `computed:invoice:${inv._id}`,
        userId: String(user._id),
        type: 'invoice',
        title: `Invoice ${inv.number || ''} is overdue`.trim(),
        body: `Due ${inv.dueDate} — still unpaid.`,
        link: '/finance',
        readAt: null,
        at: `${inv.dueDate}T00:00:00.000Z`,
        computed: true,
      });
    }
  }

  if (!isClient(user) && canView(user.role, 'procurement')) {
    const pos = plain(await (await getCollection('purchaseorders')).find({}));
    for (const po of pos) {
      if (po.status === 'delivered' || !po.expectedDelivery || po.expectedDelivery >= now) continue;
      items.push({
        _id: `computed:po:${po._id}`,
        userId: String(user._id),
        type: 'po',
        title: `Purchase order ${po.number || ''} is late`.trim(),
        body: `Expected ${po.expectedDelivery} — not delivered yet.`,
        link: '/procurement',
        readAt: null,
        at: `${po.expectedDelivery}T00:00:00.000Z`,
        computed: true,
      });
    }
  }

  return items;
}

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const col = await getCollection('notifications');
  const stored = plain(await col.find({ userId: String(user._id) }));
  const computed = await computedReminders(user);
  const items = [...stored, ...computed]
    .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
    .slice(0, 50);
  const unread = stored.filter((n) => !n.readAt).length + computed.length;
  return NextResponse.json({ items, unread });
}

export async function POST(req) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const col = await getCollection('notifications');
  const mine = plain(await col.find({ userId: String(user._id) }));
  const ids = body.all
    ? mine.filter((n) => !n.readAt).map((n) => n._id)
    : (Array.isArray(body.ids) ? body.ids.map(String) : []);
  const allowed = new Set(mine.map((n) => String(n._id)));
  const now = new Date().toISOString();
  let updated = 0;
  for (const id of ids) {
    if (!allowed.has(String(id))) continue; // never touch another user's
    await col.findByIdAndUpdate(id, { readAt: now });
    updated += 1;
  }
  return NextResponse.json({ ok: true, updated });
}

export async function DELETE(req) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const url = new URL(req.url);
  let id = url.searchParams.get('id');
  if (!id) {
    const body = await req.json().catch(() => ({}));
    id = body.id;
  }
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  const col = await getCollection('notifications');
  const item = plain([await col.findById(id)])[0];
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (String(item.userId) !== String(user._id)) {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }
  await col.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
