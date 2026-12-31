import { getCollection } from './store';
import { canView } from '@/constants/permissions';
import { plain } from './notifications';

/*
 * Record discussions (Feature G) access rule, shared by the messages
 * routes: staff-only threads on designs, invoices and handovers.
 * Access = canView of the record's module; the client role is always 403
 * so internal discussion can never leak through notifications.
 */
export const RECORD_MODULES = { designs: 'designs', invoices: 'finance', handovers: 'handover' };

export async function recordAccess(me, entity, recordId) {
  const moduleKey = RECORD_MODULES[entity];
  if (!moduleKey) return { error: 'Unknown record type', status: 400 };
  if (me.role === 'client' || !canView(me.role, moduleKey)) {
    return { error: 'No access to this discussion', status: 403 };
  }
  const col = await getCollection(entity);
  const record = plain([await col.findById(recordId)])[0];
  if (!record) return { error: 'Record not found', status: 404 };
  return { record };
}

export function recordLink(entity, record) {
  if (record?.project) return `/projects/${record.project}`;
  if (entity === 'designs') return '/designs';
  if (entity === 'invoices') return '/finance';
  return '/handover';
}
