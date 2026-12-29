'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@/lib/validation';
import { ROLE_LIST, DEMO_PASSWORD } from '@/constants/roles';
import { ROLE_ICONS } from '@/constants/icon-map';
import Icon from '@/ui/Icon';

/*
 * `demo` is passed from the server route entry: true in EVERY mode (memory
 * AND MongoDB) unless explicitly disabled with ALLOW_DEMO_LOGIN=false.
 * Demo credentials and the one-click role login are therefore always
 * offered to visitors — the API route only ever resolves demo logins to
 * the dedicated demo accounts, never to real users.
 */
export default function LoginPage({ demo = false }) {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const [busyRole, setBusyRole] = useState('');
  const [exploreOpen, setExploreOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Login failed');
      router.push('/dashboard');
    } catch (err) {
      setServerError(err.message);
    }
  }

  async function demoLogin(role) {
    setServerError('');
    setBusyRole(role);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Login failed');
      router.push('/dashboard');
    } catch (err) {
      setServerError(err.message);
      setBusyRole('');
    }
  }

  const features = [
    'One shared record per project — proposal to after-sales',
    'Resource sharing, 2D/3D design, BOQ & procurement',
    'Construction logs, handover and service tickets',
    '10 roles, each seeing the record through its own permissions',
  ];

  return (
    <div className="min-h-dvh flex bg-bg-main">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] bg-primary-900 relative overflow-hidden p-10">
        {/* Ambient glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary-600/40 blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-24 -right-32 w-[28rem] h-[28rem] rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
        <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full bg-primary-500/20 blur-2xl" aria-hidden="true" />

        <div className="relative flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.svg" alt="" className="w-11 h-11 rounded-xl bg-white/10 p-1" />
          <div>
            <div className="text-lg font-bold text-white">InterioSync</div>
            <div className="text-sm text-white/60">Interior Studio Operations</div>
          </div>
        </div>

        <div className="relative">
          <h1 className="text-3xl font-bold text-white leading-tight mb-3">
            One shared record per project.
          </h1>
          <p className="text-white/80 text-md mb-8 max-w-[42ch]">
            From the first lead to after-sales — every module, every role, one source of truth.
          </p>
          <ul className="space-y-3.5">
            {features.map((t) => (
              <li key={t} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-accent text-primary-900 flex items-center justify-center shrink-0">
                  <Icon name="check" size={14} strokeWidth={2} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-white/70 text-xs">InterioSync interior studio · operating software</div>
      </div>

      {/* Login panel */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-[480px] py-8">
          <div className="flex items-center gap-3 mb-6 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.svg" alt="" className="w-10 h-10 rounded-xl bg-primary-100 p-1" />
            <div>
              <div className="text-lg font-bold text-ink">InterioSync</div>
              <div className="text-xs text-muted">Interior Studio Operations</div>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-ink">Sign in</h2>
          <p className="text-sm text-secondary mt-1 mb-5">Use your studio account to continue.</p>

          <div className="card shadow-dropdown p-5 sm:p-6">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input
                  id="email"
                  className="input"
                  type="email"
                  placeholder="owner@interiosync.app"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  {...register('email')}
                />
                {errors.email && (
                  <p role="alert" className="text-xs text-danger mt-1.5">{errors.email.message}</p>
                )}
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <input
                  id="password"
                  className="input"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                />
                {errors.password && (
                  <p role="alert" className="text-xs text-danger mt-1.5">{errors.password.message}</p>
                )}
              </div>
              <div className="flex justify-end -mt-1">
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-primary-800 hover:text-primary-700 hover:underline underline-offset-2"
                >
                  Forgot password?
                </Link>
              </div>
              {serverError && (
                <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
                  <Icon name="x" size={16} className="mt-0.5 shrink-0" />
                  {serverError}
                </div>
              )}
              <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full h-11">
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </button>
              {demo && (
                <p className="text-xs text-muted text-center leading-5">
                  Demo: <code className="bg-bg-inner border border-line-soft rounded px-1 py-0.5 text-secondary">owner@interiosync.app</code> · password{' '}
                  <code className="bg-bg-inner border border-line-soft rounded px-1 py-0.5 text-secondary">{DEMO_PASSWORD}</code>
                </p>
              )}
            </form>
          </div>

          {demo && (
            <>
              <div className="flex items-center gap-3 my-5">
                <div className="h-px bg-line flex-1" />
                <span className="text-xs text-muted font-medium whitespace-nowrap">or look around first</span>
                <div className="h-px bg-line flex-1" />
              </div>

              <button
                onClick={() => setExploreOpen((v) => !v)}
                aria-expanded={exploreOpen}
                className="btn btn-secondary w-full"
              >
                <Icon name="play" size={18} className="text-primary-700" />
                Explore the live demo
                <Icon name="chevron-down" size={16} className={`ml-1 text-muted transition-transform duration-150 ${exploreOpen ? 'rotate-180' : ''}`} />
              </button>

              {exploreOpen && (
                <div className="card shadow-dropdown p-4 mt-3">
                  <div className="text-xs font-semibold text-secondary mb-3">
                    Pick any role — no password needed
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ROLE_LIST.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => demoLogin(r.id)}
                        disabled={isSubmitting || !!busyRole}
                        className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-left hover:border-primary-400 hover:bg-primary-100/60 transition-colors disabled:opacity-50"
                      >
                        <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                          <Icon name={ROLE_ICONS[r.id]} size={20} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-ink leading-[18px]">{r.name}</span>
                          <span className="block text-xs text-muted mt-0.5">{r.desc}</span>
                        </span>
                        {busyRole === r.id && (
                          <span className="ml-auto text-xs font-semibold text-primary-800 shrink-0">…</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
