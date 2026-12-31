import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canEdit } from '@/constants/permissions';
import { plain } from '@/lib/notifications';

/*
 * Task status change (Feature B). The assignee can always move their own
 * task (pending → in_progress → done) even without project-edit rights;
 * anyone with canEdit('projects') can move any task. Clients never can.
 * PATCH { status } → updated task
 */
const STATUSES = new Set(['pending', 'in_progress', 'done']);

export async function PATCH(req, { params }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (user.role === 'client') {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (!STATUSES.has(body.status)) {
    return NextResponse.json({ error: 'status must be pending, in_progress or done' }, { status: 400 });
  }

  const col = await getCollection('tasks');
  const task = plain([await col.findById(id)])[0];
  if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const mine = String(task.assignee || '') === String(user._id);
  if (!mine && !canEdit(user.role, 'projects')) {
    return NextResponse.json({ error: 'Only the assignee can change this task' }, { status: 403 });
  }

  await col.findByIdAndUpdate(id, { status: body.status });
  const fresh = plain([await col.findById(id)])[0];
  return NextResponse.json(fresh);
}
