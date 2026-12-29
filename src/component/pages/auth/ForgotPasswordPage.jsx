'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@/lib/validation';
import Icon from '@/ui/Icon';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [sentEmail, setSentEmail] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setSentEmail(values.email);
      setSent(true);
    } catch (err) {
      setServerError(err.message);
    }
  }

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
          {sent ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-lg bg-primary-100 text-primary-800 flex items-center justify-center mx-auto mb-3">
                <Icon name="check" size={22} />
              </div>
              <h2 className="text-lg font-bold text-ink">Check your inbox</h2>
              <p className="text-sm text-secondary mt-2 leading-6">
                If an account exists for <span className="font-semibold text-ink">{sentEmail}</span>, a password-reset link is on
                its way. The link expires in 60 minutes.
              </p>
              <Link href="/login" className="btn btn-secondary w-full mt-5">
                Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-ink">Forgot password?</h2>
              <p className="text-sm text-secondary mt-1 mb-5">
                Enter your account email and we'll send you a reset link.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div>
                  <label className="label" htmlFor="fp-email">Email</label>
                  <input
                    id="fp-email"
                    className="input"
                    type="email"
                    placeholder="you@interiosync.app"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    {...register('email')}
                  />
                  {errors.email && (
                    <p role="alert" className="text-xs text-danger mt-1.5">{errors.email.message}</p>
                  )}
                </div>
                {serverError && (
                  <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
                    <Icon name="x" size={16} className="mt-0.5 shrink-0" />
                    {serverError}
                  </div>
                )}
                <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full h-11">
                  {isSubmitting ? 'Sending…' : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-sm text-secondary mt-5">
          <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-primary-800 hover:text-primary-700 hover:underline underline-offset-2">
            <Icon name="arrow-left" size={16} />
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
