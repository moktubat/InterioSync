import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { cloudinaryConfigured, uploadImage } from '@/lib/cloudinary';

/*
 * Server-side image upload to Cloudinary (signed, so API secrets never
 * reach the browser). Any signed-in user with record-edit rights in the UI
 * reaches this; the generic entity API still enforces per-module permissions.
 */
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = /^image\/(jpeg|png|webp|gif|avif|svg\+xml)$/;

export async function POST(req) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (!cloudinaryConfigured()) {
    return NextResponse.json(
      { error: 'Image storage is not configured. Set the CLOUDINARY_* environment variables.' },
      { status: 503 }
    );
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided (expected multipart form field "file")' }, { status: 400 });
  }
  if (!ALLOWED_TYPES.test(file.type)) {
    return NextResponse.json({ error: 'Unsupported file type. Use JPG, PNG, WebP, GIF, AVIF or SVG.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadImage({ buffer, filename: file.name || 'upload', mimeType: file.type });
    return NextResponse.json(result, { status: 201 }); // { url, publicId }
  } catch (err) {
    console.error('[uploads] Cloudinary upload failed:', err.message);
    return NextResponse.json({ error: 'Image upload failed. Please try again.' }, { status: 502 });
  }
}
