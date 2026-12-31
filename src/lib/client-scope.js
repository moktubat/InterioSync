import { getCollection } from './store';
import { plain } from './notifications';

/*
 * Client-role scoping (Feature F) · the mandatory server-side half.
 *
 * A client user carries `clientId` (their record in `clients`). They may
 * only ever see:
 *   projects   where project.client === clientId
 *   designs / invoices / handovers whose project is one of those
 * Everything else is denied, and confidential fields are stripped from
 * what remains. Query parameters supplied by the client can only narrow
 * this scope further, never widen it (callers filter AFTER scoping).
 */

export const CLIENT_ENTITIES = new Set(['projects', 'designs', 'invoices', 'handovers']);

const STRIP_FIELDS = {
  projects: ['budget', 'spent', 'notes'],
  designs: ['notes'],
  handovers: ['notes'],
  invoices: [],
};

export function isClient(user) {
  return user?.role === 'client';
}

export async function clientProjectIds(user) {
  if (!isClient(user) || !user.clientId) return [];
  const col = await getCollection('projects');
  const projects = plain(await col.find({ client: String(user.clientId) }));
  return projects.map((p) => String(p._id));
}

export function stripClientFields(entity, item) {
  if (!item) return item;
  const out = { ...item };
  (STRIP_FIELDS[entity] || []).forEach((k) => delete out[k]);
  return out;
}

// Is this record inside the client's scope? `projectIds` from above.
export function clientCanSeeRecord(entity, item, user, projectIds) {
  if (!item || !CLIENT_ENTITIES.has(entity)) return false;
  if (entity === 'projects') return String(item.client) === String(user.clientId);
  return projectIds.includes(String(item.project));
}

// Filter a list of records down to the client's scope, fields stripped.
export function scopeClientItems(entity, items, user, projectIds) {
  return (items || [])
    .filter((i) => clientCanSeeRecord(entity, i, user, projectIds))
    .map((i) => stripClientFields(entity, i));
}
