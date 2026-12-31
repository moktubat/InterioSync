import crypto from 'node:crypto';
import { getCollection } from './store';

/*
 * Server-side notification creation (Feature A).
 *
 * One stored notification per event per recipient. Dedup rule: skip
 * creating a notification when the recipient already has an UNREAD one
 * with the same type + link · a busy thread therefore produces a single
 * bell entry until it is read, not one per message.
 *
 * Notification failures must never break the action that caused them
 * (sending a message, assigning a task…), so every helper here swallows
 * and logs its own errors.
 */

export const plain = (items) =>
  (items || []).map((i) => (i && typeof i.toObject === 'function' ? i.toObject() : i));

export async function notifyUsers(userIds, { type, title, body = '', link = '/', exceptId = null }) {
  try {
    const recipients = [...new Set((userIds || []).map(String).filter(Boolean))]
      .filter((id) => String(id) !== String(exceptId ?? ''));
    if (!recipients.length) return;
    const col = await getCollection('notifications');
    const now = new Date().toISOString();
    for (const userId of recipients) {
      const existing = plain(await col.find({ userId, type, link }));
      if (existing.some((n) => !n.readAt)) continue; // dedup: unread twin exists
      await col.create({
        _id: 'ntf_' + crypto.randomBytes(10).toString('hex'),
        userId,
        type,
        title,
        body,
        link,
        readAt: null,
        at: now,
      });
    }
  } catch (err) {
    console.error('[notifications] create failed:', err.message);
  }
}

export async function allUsers() {
  const col = await getCollection('users');
  return plain(await col.find({}));
}

// Resolve an assignee stored either as a user id (tasks) or as a display
// name (legacy service tickets) to a user record. Client-role users are
// never notification recipients for internal events.
export function resolveAssignee(users, assignee) {
  if (!assignee) return null;
  const found =
    users.find((u) => String(u._id) === String(assignee)) ||
    users.find((u) => u.name === assignee);
  return found && found.role !== 'client' ? found : null;
}

// Notify the project manager of a project: the user whose name matches
// project.manager when there is one, otherwise every project_manager.
export async function notifyProjectManager(project, payload, exceptId = null) {
  try {
    const users = await allUsers();
    const named = project?.manager
      ? users.find((u) => u.name === project.manager && u.role !== 'client')
      : null;
    const recipients = named
      ? [named._id]
      : users.filter((u) => u.role === 'project_manager').map((u) => u._id);
    await notifyUsers(recipients, { ...payload, exceptId });
  } catch (err) {
    console.error('[notifications] PM notify failed:', err.message);
  }
}
