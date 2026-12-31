'use client';

import { useState } from 'react';
import Icon from '@/ui/Icon';

/*
 * Professional image picker (shared by record forms and the profile
 * dialog): preview first, upload/replace/remove as the primary actions.
 * The stored value is a URL string (Cloudinary upload, a pasted URL, or a
 * built-in placeholder) · the raw path is never shown as editable text by
 * default; pasting a URL lives behind a discreet secondary toggle, and
 * placeholder choices are labelled by name, not by file path.
 *
 * onChange(url, publicId): publicId is set only for Cloudinary uploads so
 * the API can clean up the replaced asset; it is null for URLs/placeholders.
 */

function placeholderLabel(src) {
  const file = String(src).split('/').pop() || '';
  const name = file.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim();
  return name ? name.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Placeholder image';
}

export default function ImageField({ id, url, publicId, imageOptions = [], onChange, compact = false }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showUrl, setShowUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [broken, setBroken] = useState(false);

  async function upload(file) {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Image upload failed');
      setBroken(false);
      onChange(data.url, data.publicId);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function applyUrl() {
    const value = urlDraft.trim();
    if (!value) return;
    setBroken(false);
    onChange(value, null);
    setUrlDraft('');
    setShowUrl(false);
  }

  const hasImage = Boolean(url) && !broken;

  return (
    <div className="space-y-2">
      <div
        className={`relative overflow-hidden rounded-md border border-line bg-bg-inner ${
          compact ? 'h-24 w-24 rounded-full' : 'h-36 w-full'
        }`}
      >
        {hasImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setBroken(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted">
            <Icon name="image" size={compact ? 22 : 26} />
            {!compact && <span className="text-xs">No image yet</span>}
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/70 text-sm font-semibold text-ink">
            Uploading…
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label
          className={`btn btn-secondary btn-sm cursor-pointer ${uploading ? 'opacity-55 pointer-events-none' : ''}`}
        >
          <Icon name="image" size={16} />
          {uploading ? 'Uploading…' : hasImage ? 'Replace image' : 'Upload image'}
          <input
            id={id}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={hasImage ? 'Replace image' : 'Upload an image'}
            disabled={uploading}
            onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }}
          />
        </label>

        {url && (
          <button
            type="button"
            className="btn btn-ghost btn-sm text-danger"
            disabled={uploading}
            onClick={() => { setBroken(false); onChange('', null); }}
          >
            <Icon name="trash" size={15} />
            Remove
          </button>
        )}

        {imageOptions.length > 0 && (
          <select
            className="input w-auto max-w-[220px] py-1.5 text-sm"
            value=""
            disabled={uploading}
            onChange={(e) => {
              if (!e.target.value) return;
              setBroken(false);
              onChange(e.target.value, null);
            }}
            aria-label="Choose a built-in image"
          >
            <option value="">Built-in images…</option>
            {imageOptions.map((src) => (
              <option key={src} value={src}>{placeholderLabel(src)}</option>
            ))}
          </select>
        )}

        <button
          type="button"
          className="text-xs font-semibold text-primary-800 hover:text-primary-700 underline-offset-2 hover:underline"
          onClick={() => setShowUrl((v) => !v)}
          aria-expanded={showUrl}
        >
          {showUrl ? 'Hide URL option' : 'Use image URL instead'}
        </button>
      </div>

      {showUrl && (
        <div className="flex gap-2">
          <input
            className="input flex-1"
            type="url"
            inputMode="url"
            placeholder="https://example.com/image.jpg"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyUrl(); } }}
            aria-label="Image URL"
          />
          <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={applyUrl} disabled={!urlDraft.trim()}>
            Apply
          </button>
        </div>
      )}

      {broken && url && (
        <p className="text-xs text-warning">The current image could not be loaded. Upload a replacement or remove it.</p>
      )}
      {uploadError && (
        <div role="alert" className="rounded-md bg-danger-soft text-danger px-3 py-2 text-xs">{uploadError}</div>
      )}
    </div>
  );
}
