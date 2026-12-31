import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';
import { isClient, clientProjectIds } from '@/lib/client-scope';

/*
 * Notification centre (Feature A) · dedicated route, never generic CRUD.
 *   GET              → { items (latest 50, newest first), unread }
 *   POST { ids }     → mark those read        POST { all: true } → all read
 *   DELETE ?id=…     → remove one (owner only)
 *
 * Overdue invoice / PO reminders are computed on read (no cron): they are
 * synthesized fresh each GET, flagged `computed: true`, and have no read
 * action · they disappear when the invoice is paid / PO delivered.
 */

const today = () => new Date().toISOString().slice(0, 10);

async function computedReminders(user) {
  const now = today();
  const wantInvoices = canView(user.role, 'finance');
  const wantPos = !isClient(user) && canView(user.role, 'procurement');

  // Independent lookups run in parallel, and the database does the
  // overdue filtering (status + dueDate indexes) instead of shipping
  // every invoice/PO to the server on each 30 s poll.
  const [invoices, own, pos] = await Promise.all([
    wantInvoices
      ? getCollection('invoices').then((col) =>
          col.find({ status: { $ne: 'paid' }, dueDate: { $lt: now } }))
      : [],
    wantInvoices && isClient(user) ? clientProjectIds(user) : null,
    wantPos
      ? getCollection('purchaseorders').then((col) =>
          col.find({ status: { $ne: 'delivered' }, expectedDelivery: { $lt: now } }))
      : [],
  ]);

  const items = [];
  for (const inv of plain(invoices)) {
    if (!inv.dueDate) continue;
    // Clients only ever see reminders for their own projects.
    if (own && !own.includes(String(inv.project))) continue;
    items.push({
      _id: `computed:invoice:${inv._id}`,
      userId: String(user._id),
      type: 'invoice',
      title: `Invoice ${inv.number || ''} is overdue`.trim(),
      body: `Due ${inv.dueDate} · still unpaid.`,
      link: '/finance',
      readAt: null,
      at: `${inv.dueDate}T00:00:00.000Z`,
      computed: true,
    });
  }
  for (const po of plain(pos)) {
    if (!po.expectedDelivery) continue;
    items.push({
      _id: `computed:po:${po._id}`,
      userId: String(user._id),
      type: 'po',
      title: `Purchase order ${po.number || ''} is late`.trim(),
      body: `Expected ${po.expectedDelivery} · not delivered yet.`,
      link: '/procurement',
      readAt: null,
      at: `${po.expectedDelivery}T00:00:00.000Z`,
      computed: true,
    });
  }
  return items;
}

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const [stored, computed] = await Promise.all([
    getCollection('notifications')
      .then((col) => col.find({ userId: String(user._id) }))
      .then(plain),
    computedReminders(user),
  ]);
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
  const targets = ids.filter((id) => allowed.has(String(id)));
  await Promise.all(targets.map((id) => col.findByIdAndUpdate(id, { readAt: now })));
  const updated = targets.length;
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
