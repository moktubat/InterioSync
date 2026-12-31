'use client';

import { useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { UserContext } from '@/component/common/AppShell';
import StatCard from '@/ui/StatCard';
import StageBadge from '@/ui/StageBadge';
import Progress from '@/ui/Progress';
import Empty from '@/ui/Empty';
import Skeleton from '@/ui/Skeleton';
import Icon from '@/ui/Icon';
import { MODULES, canView } from '@/constants/permissions';
import { ROLE_LIST, STAGES, STAGE_LABELS } from '@/constants/roles';
import { ROLE_ICONS, STAGE_ICONS, TRADE_ICONS } from '@/constants/icon-map';
import { fmtShort, fmtDate, tidy } from '@/utils/format';

async function safeFetch(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export default function DashboardPage() {
  const user = useContext(UserContext);
  const [projects, setProjects] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [logs, setLogs] = useState([]);
  const roleInfo = ROLE_LIST.find((r) => r.id === user.role);
  const quickLinks = MODULES.filter((m) => m.key !== 'dashboard' && canView(user.role, m.key)).slice(0, 4);

  useEffect(() => {
    (async () => {
      const [p, inv, t, l] = await Promise.all([
        safeFetch('/api/projects'), safeFetch('/api/invoices'), safeFetch('/api/tickets'), safeFetch('/api/sitelogs'),
      ]);
      setProjects(p); setInvoices(inv); setTickets(t); setLogs(l);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = (projects || []).filter((p) => p.stage !== 'completed');
  const pipeline = active.reduce((s, p) => s + (Number(p.budget) || 0), 0);
  const outstanding = invoices
    .filter((i) => i.status !== 'paid')
    .reduce((s, i) => s + ((Number(i.amount) || 0) - (Number(i.paid) || 0)), 0);
  const openTickets = tickets.filter((t) => t.status !== 'resolved');
  const stageCounts = STAGES.map((s) => ({ s, n: (projects || []).filter((p) => p.stage === s).length }));
  const maxStage = Math.max(1, ...stageCounts.map((x) => x.n));
  const recent = [...logs]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 5);

  return (
    <div className="space-y-5">
      {/* Welcome strip */}
      <div className="card p-5 sm:p-6 flex flex-wrap items-center gap-4 bg-gradient-to-r from-primary-100/80 via-surface to-surface">
        <div className="w-12 h-12 rounded-lg icon-tile flex items-center justify-center shrink-0">
          <Icon name={ROLE_ICONS[user.role]} size={26} />
        </div>
        <div className="min-w-[200px] flex-1">
          <h2 className="text-2xl font-bold text-ink tracking-tight">Welcome back, {user.name.split(' ')[0]}</h2>
          <p className="text-sm text-secondary mt-0.5">
            Viewing as <span className="font-semibold text-primary-800">{roleInfo?.name}</span> — {roleInfo?.desc.toLowerCase()}.
          </p>
        </div>
        <div className="hidden sm:flex flex-wrap gap-2 lg:justify-end">
          {quickLinks.map((m) => (
            <Link key={m.key} href={m.path} className="btn btn-secondary btn-sm">
              <Icon name={m.icon} size={16} className="text-primary-700" />
              {m.label}
            </Link>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {projects === null ? (
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="card p-4 flex items-start gap-3">
              <Skeleton className="w-10 h-10 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-24" />
              </div>
            </div>
          ))
        ) : (
          <>
            <StatCard label="Active projects" value={active.length} sub={`of ${projects.length} total`} icon={<Icon name="projects" size={20} />} accent="forest" />
            <StatCard label="Pipeline value" value={fmtShort(pipeline)} sub="active project budgets" icon={<Icon name="trending-up" size={20} />} accent="sky" />
            <StatCard label="Outstanding" value={fmtShort(outstanding)} sub="unpaid invoices" icon={<Icon name="wallet" size={20} />} accent="amber" />
            <StatCard label="Open tickets" value={openTickets.length} sub="after-sales service" icon={<Icon name="wrench" size={20} />} accent="rose" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pipeline */}
        <div className="card p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-md font-bold text-ink">Project pipeline</h3>
            <span className="text-xs text-muted">{(projects || []).length} projects</span>
          </div>
          <div className="space-y-3">
            {stageCounts.map(({ s, n }) => (
              <div key={s} className="flex items-center gap-3">
                <span className="text-sm font-medium text-secondary w-32 shrink-0 flex items-center gap-2"><Icon name={STAGE_ICONS[s]} size={18} className="text-primary-700" />{STAGE_LABELS[s]}</span>
                <div className="flex-1 h-2.5 rounded-full bg-neutral-soft overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-600 transition-[width] duration-200"
                    style={{ width: n === 0 ? 0 : Math.max(4, (n / maxStage) * 100) + '%' }}
                  />
                </div>
                <span className="text-sm font-bold text-ink w-6 text-right tabular-nums">{n}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Activity */}
        <div className="card p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-md font-bold text-ink">Latest site activity</h3>
            {canView(user.role, 'construction') && (
              <Link href="/construction" className="text-sm font-semibold text-primary-800 hover:text-primary-700 inline-flex items-center gap-0.5">
                All logs <Icon name="chevron-right" size={14} />
              </Link>
            )}
          </div>
          {projects === null ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <Empty icon="hard-hat" title="No site logs yet" message="Daily progress will appear here once the crew starts logging work." />
          ) : (
            <div className="space-y-3.5">
              {recent.map((l) => (
                <div key={l._id} className="flex gap-3">
                  <div className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                    <Icon name={TRADE_ICONS[l.trade] || 'hard-hat'} size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink line-clamp-2">{l.summary}</div>
                    <div className="text-xs text-muted mt-0.5">{fmtDate(l.date)} · by {l.author}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Projects in progress */}
      {canView(user.role, 'projects') && (
        <div className="card p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-md font-bold text-ink">Projects in progress</h3>
            <Link href="/projects" className="text-sm font-semibold text-primary-800 hover:text-primary-700 inline-flex items-center gap-0.5">
              View all <Icon name="chevron-right" size={14} />
            </Link>
          </div>
          {projects === null ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="card overflow-hidden">
                  <Skeleton className="h-28 w-full rounded-none" />
                  <div className="p-3.5 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {active.slice(0, 6).map((p) => (
                <Link
                  key={p._id}
                  href={`/projects/${p._id}`}
                  className="card h-full flex flex-col overflow-hidden group hover:border-line-strong hover:shadow-dropdown transition-all"
                >
                  <div className="h-36 w-full overflow-hidden bg-bg-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.coverImage || '/images/cover-living.webp'}
                      alt=""
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="text-base font-semibold text-ink leading-snug">{tidy(p.name)}</div>
                    <div className="flex items-center justify-between gap-2 mt-auto pt-2.5">
                      <StageBadge stage={p.stage} />
                      <span className="text-sm font-bold text-ink tabular-nums">{fmtShort(p.budget)}</span>
                    </div>
                    <div className="mt-3"><Progress value={p.progress} /></div>
                  </div>
                </Link>
              ))}
              {active.length === 0 && <Empty title="No active projects" message="New projects will show up here as soon as they're created." />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
