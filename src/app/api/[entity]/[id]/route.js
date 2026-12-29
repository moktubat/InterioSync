import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { ENTITIES, canView, canEdit } from '@/constants/permissions';
import { cloudinaryConfigured, cleanupImages } from '@/lib/cloudinary';
import { sendProjectUpdateEmail } from '@/lib/email';
import { validateEntityInput } from '@/lib/validation';

// Users are readable for avatar/role display, but never expose credentials.
const SENSITIVE_USER_FIELDS = ['password', 'passwordResetTokenHash', 'passwordResetExpires', 'refreshTokenHash', 'refreshTokenExpires'];
function sanitizeUser(doc) {
  if (!doc) return doc;
  // toObject() first — a shallow spread of a mongoose document copies mongoose
  // internals ($__, _doc) instead of the schema fields and leaks the
  // credential hashes. Memory-mode users are already plain objects.
  const safe = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  SENSITIVE_USER_FIELDS.forEach((k) => delete safe[k]);
  return safe;
}

export async function GET(req, { params }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const { entity, id } = await params;
  const def = ENTITIES[entity];
  if (!def) return NextResponse.json({ error: 'Unknown entity' }, { status: 404 });
  if (def.module && !canView(user.role, def.module)) {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }
  const col = await getCollection(entity);
  const item = await col.findById(id);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(entity === 'users' ? sanitizeUser(item) : item);
}

export async function PATCH(req, { params }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const { entity, id } = await params;
  const def = ENTITIES[entity];
  if (!def) return NextResponse.json({ error: 'Unknown entity' }, { status: 404 });
  if (!def.module || !canEdit(user.role, def.module)) {
    return NextResponse.json({ error: 'Your role cannot edit this record' }, { status: 403 });
  }
  let body = await req.json().catch(() => ({}));
  delete body._id;
  delete body.password; // passwords change only via the auth flows

  // Schema validation (partial: PATCH fields are optional)
  const parsed = validateEntityInput(entity, body, { partial: true });
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
  body = parsed.data;

  const col = await getCollection(entity);
  const old = await col.findById(id);

  // --- Cloudinary lifecycle: replaced images must not orphan the old asset ---
  // A record tracks uploads as `<field>PublicId`. When the client sends a new
  // public id, or swaps the image URL without a new upload, the previous asset
  // is deleted after the database update succeeds.
  const staleAssets = [];
  if (old && cloudinaryConfigured()) {
    const plainOld = typeof old.toObject === 'function' ? old.toObject() : old;
    for (const key of Object.keys(plainOld)) {
      if (!key.endsWith('PublicId') || !plainOld[key]) continue;
      const urlKey = key.slice(0, -'PublicId'.length);
      const newId = body[key];
      const newUrl = body[urlKey];
      if (newId != null && String(newId) !== String(plainOld[key])) {
        staleAssets.push(String(plainOld[key])); // replaced by a fresh upload
      } else if ((newId == null || newId === '') && newUrl != null && String(newUrl) !== String(plainOld[urlKey] ?? '')) {
        staleAssets.push(String(plainOld[key])); // swapped to a URL (e.g. placeholder) — release the old asset
        body[key] = null;
      }
    }
  }

  const item = await col.findByIdAndUpdate(id, body);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (staleAssets.length) {
    try { await cleanupImages(staleAssets); }
    catch (err) { console.error('[entity] image cleanup failed:', err.message); }
  }

  // --- Project stage changes notify the client of record ---
  if (entity === 'projects' && body.stage && old && old.stage && old.stage !== body.stage) {
    try {
      const clients = await getCollection('clients');
      const client = item.client ? await clients.findById(item.client) : null;
      if (client?.email) {
        await sendProjectUpdateEmail({
          to: client.email,
          clientName: client.name,
          projectName: item.name,
          fromStage: old.stage,
          toStage: item.stage,
          studioUrl: process.env.APP_URL || undefined,
        });
      }
    } catch (err) {
      console.error('[entity] project update email failed:', err.message);
    }
  }

  return NextResponse.json(entity === 'users' ? sanitizeUser(item) : item);
}

export async function DELETE(req, { params }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const { entity, id } = await params;
  const def = ENTITIES[entity];
  if (!def) return NextResponse.json({ error: 'Unknown entity' }, { status: 404 });
  if (!def.module || !canEdit(user.role, def.module)) {
    return NextResponse.json({ error: 'Your role cannot delete this record' }, { status: 403 });
  }
  const col = await getCollection(entity);
  const item = await col.findByIdAndDelete(id);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // --- Cloudinary lifecycle: removing the record removes its uploaded assets ---
  if (cloudinaryConfigured()) {
    try { await cleanupImages(Object.entries(item).filter(([k, v]) => k.endsWith('PublicId') && v).map(([, v]) => String(v))); }
    catch (err) { console.error('[entity] image cleanup failed on delete:', err.message); }
  }

  return NextResponse.json({ ok: true });
}
