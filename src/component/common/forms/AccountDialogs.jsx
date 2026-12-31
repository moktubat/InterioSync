'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Modal from '@/ui/Modal';
import Icon from '@/ui/Icon';
import ImageField from './ImageField';
import { changePasswordFormSchema, profileSchema } from '@/lib/validation';

/*
 * Account dialogs opened from the user menu. Both validate with the shared
 * zod schemas (the backend re-validates) and show field-level errors.
 */

export function ProfileDialog({ user, onClose, onSaved }) {
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name || '', avatar: user.avatar || '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update your profile');
      onSaved(data.user);
    } catch (err) {
      setServerError(err.message);
    }
  }

  return (
    <Modal open title="Profile settings" subtitle="Update how your name appears across the studio." onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label className="label" htmlFor="profile-name">Display name</label>
          <input
            id="profile-name"
            className="input"
            type="text"
            aria-invalid={!!errors.name}
            {...register('name')}
          />
          {errors.name && <p role="alert" className="text-xs text-danger mt-1.5">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="profile-avatar">Profile photo</label>
          <ImageField
            id="profile-avatar"
            compact
            url={watch('avatar')}
            onChange={(url) => setValue('avatar', url, { shouldValidate: true })}
          />
          {errors.avatar && <p role="alert" className="text-xs text-danger mt-1.5">{errors.avatar.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input bg-bg-inner" type="email" value={user.email || ''} disabled readOnly />
          <p className="text-xs text-muted mt-1">Your email is managed by the studio owner and cannot be changed here.</p>
        </div>
        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
            <Icon name="x" size={16} className="mt-0.5 shrink-0" />
            {serverError}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary min-w-[92px]">
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ChangePasswordDialog({ onClose, onChanged }) {
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not change your password');
      reset();
      setDone(true);
      onChanged?.();
    } catch (err) {
      setServerError(err.message);
    }
  }

  if (done) {
    return (
      <Modal open title="Password changed" onClose={onClose}>
        <div className="text-center py-4">
          <div className="w-12 h-12 rounded-lg bg-primary-100 text-primary-800 flex items-center justify-center mx-auto mb-3">
            <Icon name="check" size={22} />
          </div>
          <p className="text-sm text-secondary">Your password has been updated. A confirmation email is on its way.</p>
          <button onClick={onClose} className="btn btn-primary w-full mt-5">Done</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open title="Change password" subtitle="Other devices will be signed out once the password changes." onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label className="label" htmlFor="cp-current">Current password</label>
          <input
            id="cp-current"
            className="input"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.currentPassword}
            {...register('currentPassword')}
          />
          {errors.currentPassword && <p role="alert" className="text-xs text-danger mt-1.5">{errors.currentPassword.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="cp-new">New password</label>
          <input
            id="cp-new"
            className="input"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            {...register('newPassword')}
          />
          {errors.newPassword && <p role="alert" className="text-xs text-danger mt-1.5">{errors.newPassword.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="cp-confirm">Confirm new password</label>
          <input
            id="cp-confirm"
            className="input"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && <p role="alert" className="text-xs text-danger mt-1.5">{errors.confirmPassword.message}</p>}
        </div>
        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
            <Icon name="x" size={16} className="mt-0.5 shrink-0" />
            {serverError}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary min-w-[92px]">
            {isSubmitting ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
