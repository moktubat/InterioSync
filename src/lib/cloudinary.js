/*
 * Cloudinary storage management — signed REST API via fetch (no SDK needed).
 *
 * Lifecycle rules enforced here:
 *  - upload:   server-side signed upload into the "interiosync" folder
 *  - replace:  when a record's image public id (or its URL) changes, the old
 *              asset is deleted (see callers in app/api/[entity]/[id])
 *  - delete:   when a record is deleted, every uploaded asset referenced by
 *              that record is deleted (assets are tracked via `<field>PublicId`)
 *
 * Behaviour without CLOUDINARY_* env vars: every helper is a safe no-op /
 * throws a clear error on upload, so demo mode keeps working unchanged.
 * Storage failures never break database operations — callers log and continue.
 */
import crypto from 'crypto';

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;
export const DEFAULT_FOLDER = 'interiosync';

export function cloudinaryConfigured() {
  return !!(CLOUD_NAME && API_KEY && API_SECRET);
}

// Cloudinary signature: sha1(sorted "k=v&..." + api_secret), excluding file/api_key.
function signParams(params = {}) {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&') + API_SECRET;
  return crypto.createHash('sha1').update(base).digest('hex');
}

async function signedForm(params) {
  const timestamp = Math.round(Date.now() / 1000);
  const signature = signParams({ ...params, timestamp });
  const form = new FormData();
  form.append('api_key', API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  for (const [k, v] of Object.entries(params)) form.append(k, String(v));
  return form;
}

export async function uploadImage({ buffer, filename = 'upload', mimeType = 'image/jpeg', folder = DEFAULT_FOLDER }) {
  if (!cloudinaryConfigured()) throw new Error('Cloudinary is not configured (set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)');
  const timestamp = Math.round(Date.now() / 1000);
  const signature = signParams({ folder, timestamp });
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), filename);
  form.append('api_key', API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || `Cloudinary upload failed (${res.status})`);
  }
  return { url: data.secure_url, publicId: data.public_id };
}

export async function deleteImage(publicId) {
  if (!cloudinaryConfigured()) return { ok: false, skipped: true };
  if (!publicId) return { ok: false, skipped: true };
  const form = await signedForm({ public_id: publicId });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/destroy`, { method: 'POST', body: form });
  const data = await res.json().catch(() => null);
  // "not found" is treated as success — the asset is gone either way.
  if (!res.ok || (data?.result !== 'ok' && data?.result !== 'not found')) {
    throw new Error(data?.error?.message || `Cloudinary delete failed for ${publicId} (${res.status})`);
  }
  return { ok: true, result: data.result };
}

// Every public id tracked on a record (keys named `<field>PublicId`).
export function publicIdsOf(record = {}) {
  return Object.entries(record)
    .filter(([k, v]) => k.endsWith('PublicId') && v)
    .map(([k, v]) => String(v));
}

// Delete a batch of assets; individual failures are logged, never thrown.
export async function cleanupImages(publicIds = []) {
  if (!cloudinaryConfigured() || publicIds.length === 0) return { deleted: 0 };
  let deleted = 0;
  await Promise.allSettled(
    publicIds.map(async (id) => {
      await deleteImage(id);
      deleted += 1;
    })
  ).then((results) => {
    results.forEach((r, i) => {
      if (r.status === 'rejected') console.error(`[cloudinary] cleanup failed for ${publicIds[i]}:`, r.reason?.message);
    });
  });
  return { deleted };
}
