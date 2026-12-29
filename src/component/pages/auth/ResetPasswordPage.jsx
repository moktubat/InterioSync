'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordFormSchema } from '@/lib/validation';
import Icon from '@/ui/Icon';

export default function ResetPasswordPage() {
  const token = useSearchParams().get('token') || '';
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { token, password: '', confirmPassword: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: values.token, password: values.password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not reset your password');
      setDone(true);
    } catch (err) {
      setServerError(err.message);
    }
  }

  const invalidLink = !token;

  return (
    <div className="min-h-dvh flex items-center justify-center bg-bg-main p-6">
      <div className="w-full max-w-[440px] py-8">
        <div className="flex items-center gap-3 mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.svg" alt="" className="w-10 h-10 rounded-xl bg-primary-100 p-1" />
          <div>
            <div className="text-lg font-bold text-ink">InterioSync</div>
            <div className="text-xs text-muted">Interior Studio Operations</div>
          </div>
        </div>

        <div className="card shadow-dropdown p-5 sm:p-6">
          {invalidLink ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-lg bg-danger-soft text-danger flex items-center justify-center mx-auto mb-3">
                <Icon name="x" size={22} />
              </div>
              <h2 className="text-lg font-bold text-ink">Link missing its token</h2>
              <p className="text-sm text-secondary mt-2">Open the reset link from your email, or request a new one.</p>
              <Link href="/forgot-password" className="btn btn-primary w-full mt-5">Request a new link</Link>
            </div>
          ) : done ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-lg bg-primary-100 text-primary-800 flex items-center justify-center mx-auto mb-3">
                <Icon name="check" size={22} />
              </div>
              <h2 className="text-lg font-bold text-ink">Password updated</h2>
              <p className="text-sm text-secondary mt-2">You can now sign in with your new password.</p>
              <Link href="/login" className="btn btn-primary w-full mt-5">Sign in</Link>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-ink">Choose a new password</h2>
              <p className="text-sm text-secondary mt-1 mb-5">At least 8 characters.</p>
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div>
                  <label className="label" htmlFor="rp-password">New password</label>
                  <input
                    id="rp-password"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={!!errors.password}
                    {...register('password')}
                  />
                  {errors.password && (
                    <p role="alert" className="text-xs text-danger mt-1.5">{errors.password.message}</p>
                  )}
                </div>
                <div>
                  <label className="label" htmlFor="rp-confirm">Confirm new password</label>
                  <input
                    id="rp-confirm"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={!!errors.confirmPassword}
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword && (
                    <p role="alert" className="text-xs text-danger mt-1.5">{errors.confirmPassword.message}</p>
                  )}
                </div>
                {serverError && (
                  <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
                    <Icon name="x" size={16} className="mt-0.5 shrink-0" />
                    {serverError}
                  </div>
                )}
                <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full h-11">
                  {isSubmitting ? 'Updating…' : 'Update password'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
