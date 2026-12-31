'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Modal from '@/ui/Modal';
import Icon from '@/ui/Icon';
import { buildRecordSchema } from '@/lib/validation';
import { titleCase } from '@/utils/format';

/*
 * Image field: upload to Cloudinary (via /api/uploads), paste a URL, or pick
 * a placeholder. The Cloudinary public id is kept alongside the URL so the
 * API can delete/replace the stored asset safely.
 */
function ImageField({ id, url, publicId, imageOptions, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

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
      onChange(data.url, data.publicId);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          className="h-28 w-full object-cover rounded-md border border-line bg-bg-inner"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className={`btn btn-secondary btn-sm ${uploading ? 'opacity-55 pointer-events-none' : ''}`}>
          <Icon name="image" size={16} />
          {uploading ? 'Uploading…' : 'Upload image'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Upload an image"
            disabled={uploading}
            onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }}
          />
        </label>
        {publicId && <span className="badge bg-neutral-soft text-neutral-strong font-normal">uploaded to Cloudinary</span>}
      </div>
      {uploadError && (
        <div role="alert" className="rounded-md bg-danger-soft text-danger px-3 py-2 text-xs">{uploadError}</div>
      )}
      <input id={id} className="input" placeholder="/images/cover-living.webp" value={url} onChange={(e) => onChange(e.target.value, null)} />
      <select className="input" value="" onChange={(e) => e.target.value && onChange(e.target.value, null)} aria-label="Pick a placeholder image">
        <option value="">Or pick a placeholder image…</option>
        {imageOptions.map((src) => <option key={src} value={src}>{src}</option>)}
      </select>
    </div>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return <p role="alert" className="text-xs text-danger mt-1.5">{message}</p>;
}

/*
 * Create/edit dialog driven by a `fields` definition, validated with
 * react-hook-form + a zod schema built from those fields (shared messages
 * with the backend, which re-validates every payload). Labels are
 * programmatically associated with their inputs (htmlFor/id).
 */
export default function RecordForm({ entity, fields, options, record, title, onClose, onSaved }) {
  const schema = useMemo(() => buildRecordSchema(fields), [fields]);

  const defaultValues = useMemo(() => {
    const v = {};
    fields.forEach((f) => {
      v[f.key] = record?.[f.key] ?? f.default ?? '';
      // Uploaded assets are tracked alongside their URL so the API can
      // clean up the previous Cloudinary file when the image changes.
      if (f.type === 'image') v[`${f.key}PublicId`] = record?.[`${f.key}PublicId`] ?? null;
    });
    return v;
  }, [fields, record]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues });

  const values = watch();
  const serverError = errors.root?.message;

  async function save(data) {
    setError('');
    const payload = { ...data };
    fields.forEach((f) => {
      if (f.type === 'image') payload[`${f.key}PublicId`] = data[`${f.key}PublicId`] ?? null;
    });
    try {
      const res = await fetch(record ? `/api/${entity}/${record._id}` : `/api/${entity}`, {
        method: record ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Save failed');
      onSaved();
    } catch (err) {
      setError('root', { message: err.message });
    }
  }

  function setImage(key, url, publicId) {
    setValue(key, url, { shouldValidate: false });
    setValue(`${key}PublicId`, publicId ?? null);
  }

  return (
    <Modal
      open
      title={title}
      subtitle="Fill in the details below — fields marked * are required."
      onClose={onClose}
      wide
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button type="submit" form="record-form" disabled={isSubmitting} className="btn btn-primary min-w-[92px]">
            {isSubmitting ? 'Saving…' : 'Save record'}
          </button>
        </div>
      }
    >
      <form id="record-form" onSubmit={handleSubmit(save)} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
        {fields.map((f) => {
          const inputId = `record-field-${f.key}`;
          const error = errors[f.key]?.message;
          return (
            <div key={f.key} className={f.type === 'textarea' || f.type === 'image' ? 'sm:col-span-2' : ''}>
              <label className="label" htmlFor={inputId}>{f.label}{f.required && <span className="text-danger"> *</span>}</label>
              {f.type === 'select' ? (
                <select
                  id={inputId}
                  className="input"
                  defaultValue={defaultValues[f.key]}
                  aria-invalid={!!error}
                  {...register(f.key)}
                >
                  <option value="">Select…</option>
                  {(f.optionEntity ? options[f.optionEntity] || [] : (f.options || []).map((o) => typeof o === 'string' ? { value: o, label: titleCase(o) } : o)).map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea
                  id={inputId}
                  className="input"
                  rows={3}
                  aria-invalid={!!error}
                  {...register(f.key)}
                />
              ) : f.type === 'image' ? (
                <ImageField
                  id={inputId}
                  url={values[f.key]}
                  publicId={values[`${f.key}PublicId`]}
                  imageOptions={f.imageOptions || []}
                  onChange={(url, publicId) => setImage(f.key, url, publicId)}
                />
              ) : (
                <input
                  id={inputId}
                  className="input"
                  type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                  step={f.type === 'number' ? 'any' : undefined}
                  aria-invalid={!!error}
                  {...register(f.key)}
                />
              )}
              <FieldError message={error} />
            </div>
          );
        })}
        {serverError && (
          <div role="alert" className="sm:col-span-2 flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
            <Icon name="x" size={16} className="mt-0.5 shrink-0" />
            {serverError}
          </div>
        )}
      </form>
    </Modal>
  );
}
