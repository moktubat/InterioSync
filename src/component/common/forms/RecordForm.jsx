'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Modal from '@/ui/Modal';
import ImageField from './ImageField';
import Icon from '@/ui/Icon';
import { buildRecordSchema } from '@/lib/validation';
import { titleCase } from '@/utils/format';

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
