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
import { fmtShort, fmtMoney, fmtDate, tidy } from '@/utils/format';
import Badge from '@/ui/Badge';
import { MiniBars, Sparkline, Donut, Legend } from '@/ui/Charts';
import MiniCalendar from '@/ui/MiniCalendar';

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
  const [tasks, setTasks] = useState([]);
  const [designs, setDesigns] = useState([]);
  const roleInfo = ROLE_LIST.find((r) => r.id === user.role);
  const quickLinks = MODULES.filter((m) => m.key !== 'dashboard' && canView(user.role, m.key)).slice(0, 4);

  const isClient = user.role === 'client';

  async function loadTasks() {
    if (isClient) return;
    setTasks(await safeFetch(`/api/tasks?assignee=${user._id}`));
  }

  useEffect(() => {
    (async () => {
      if (isClient) {
        // Client variant (Feature F): scoped APIs only — own projects,
        // designs awaiting review, invoices. No costs, no pipeline.
        const [p, d, inv] = await Promise.all([
          safeFetch('/api/projects'), safeFetch('/api/designs'), safeFetch('/api/invoices'),
        ]);
        setProjects(p); setDesigns(d); setInvoices(inv);
        return;
      }
      const [p, inv, t, l, myTasksData] = await Promise.all([
        safeFetch('/api/projects'), safeFetch('/api/invoices'), safeFetch('/api/tickets'),
        safeFetch('/api/sitelogs'), safeFetch(`/api/tasks?assignee=${user._id}`),
      ]);
      setProjects(p); setInvoices(inv); setTickets(t); setLogs(l); setTasks(myTasksData);
    })();
    // "My tasks" stays fresh within one poll cycle (Feature B).
    const timer = setInterval(() => { if (!document.hidden) loadTasks(); }, 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = (projects || []).filter((p) => p.stage !== 'completed');
  const pipeline = active.reduce((s, p) => s + (Number(p.budget) || 0), 0);
  const outstanding = invoices
    .filter((i) => i.status !== 'paid')
    .reduce((s, i) => s + ((Number(i.amount) || 0) - (Number(i.paid) || 0)), 0);
  const openTickets = tickets.filter((t) => t.status !== 'resolved');
  const highTickets = openTickets.filter((t) => t.priority === 'high').length;
  const invoiceTotal = invoices.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const paidTotal = invoices.reduce((s, i) => s + (Number(i.paid) || 0), 0);
  const collectionPct = invoiceTotal > 0 ? Math.round((paidTotal / invoiceTotal) * 100) : 100;
  const overdueInvoices = invoices.filter(
    (i) => i.status !== 'paid' && i.dueDate && i.dueDate < new Date().toISOString().slice(0, 10),
  ).length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'done' && t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10),
  ).length;
  const attentionCount = overdueInvoices + highTickets + overdueTasks;
  const budgetByProject = [...active]
    .sort((a, b) => (Number(b.budget) || 0) - (Number(a.budget) || 0))
    .slice(0, 7)
    .map((p) => Number(p.budget) || 0)
    .reverse();
  const avgProgress = active.length
    ? Math.round(active.reduce((s, p) => s + (Number(p.progress) || 0), 0) / active.length)
    : 0;
  const stageCounts = STAGES.map((s) => ({ s, n: (projects || []).filter((p) => p.stage === s).length }));
  const maxStage = Math.max(1, ...stageCounts.map((x) => x.n));
  const recent = [...logs]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 5);

  const today = new Date().toISOString().slice(0, 10);
  const myTasks = tasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));
  const projectName = (id) => (projects || []).find((p) => String(p._id) === String(id))?.name;

  if (isClient) {
    const reviewDesigns = designs.filter((d) => d.status === 'review');
    return (
      <div className="space-y-5">
        <div className="card pattern-soft p-5 sm:p-6 flex flex-wrap items-center gap-4 overflow-hidden">
          <div className="w-12 h-12 rounded-full pattern-dark text-accent flex items-center justify-center shrink-0">
            <Icon name={ROLE_ICONS[user.role]} size={26} />
          </div>
          <div className="min-w-[200px] flex-1">
            <h2 className="text-2xl font-bold text-ink tracking-tight">Welcome, {user.name.split(' ')[0]}</h2>
            <p className="text-sm text-secondary mt-0.5">
              Your project progress, designs awaiting your review, and invoices — all in one place.
            </p>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-md font-bold text-ink">My projects</h3>
            <span className="text-xs text-muted">{(projects || []).length} projects</span>
          </div>
          {projects === null ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {[0, 1].map((i) => <Skeleton key={i} className="h-44 rounded-lg" />)}
            </div>
          ) : projects.length === 0 ? (
            <Empty icon="projects" title="No projects yet" message="Your projects will appear here once the studio starts work." />
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {projects.map((p) => (
                <Link key={p._id} href={`/projects/${p._id}`} className="card hover-lift h-full flex flex-col overflow-hidden group">
                  <div className="h-36 w-full overflow-hidden bg-bg-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.coverImage || '/images/cover-living.webp'} alt="" className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-500" />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="text-base font-semibold text-ink leading-snug">{tidy(p.name)}</div>
                    <div className="flex items-center justify-between gap-2 mt-auto pt-2.5">
                      <StageBadge stage={p.stage} />
                      <span className="text-sm font-bold text-ink tabular-nums">{p.progress || 0}%</span>
                    </div>
                    <div className="mt-3"><Progress value={p.progress} /></div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-md font-bold text-ink">Designs to review</h3>
              <span className="badge bg-neutral-soft text-neutral-strong">{reviewDesigns.length}</span>
            </div>
            {reviewDesigns.length === 0 ? (
              <Empty icon="design" title="Nothing awaiting review" message="Designs the studio shares for your feedback will show up here." />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {reviewDesigns.map((d) => (
                  <Link key={d._id} href={d.project ? `/projects/${d.project}` : '/designs'} className="rounded-md border border-line overflow-hidden hover:border-line-strong transition-colors">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.image || '/images/design-moodboard.webp'} alt="" className="h-28 w-full object-cover" />
                    <div className="p-3">
                      <div className="text-sm font-semibold text-ink line-clamp-2">{tidy(d.title)}</div>
                      <div className="mt-2"><Badge value={d.status} /></div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-md font-bold text-ink">Invoices</h3>
              <Link href="/finance" className="text-sm font-semibold text-primary-800 hover:text-primary-700 inline-flex items-center gap-0.5">
                View all <Icon name="chevron-right" size={14} />
              </Link>
            </div>
            {invoices.length === 0 ? (
              <Empty icon="wallet" title="No invoices yet" message="Invoices for your projects will appear here." />
            ) : (
              <div>
                {invoices.map((i) => (
                  <div key={i._id} className="flex items-center gap-3 py-3 border-b border-line-soft last:border-0">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-ink">{i.number}</div>
                      <div className="text-xs text-muted mt-0.5">Due {fmtDate(i.dueDate)}</div>
                    </div>
                    <span className="text-sm font-bold text-ink tabular-nums">{fmtMoney(i.amount)}</span>
                    <Badge value={i.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Welcome strip */}
      <div className="card pattern-soft p-5 sm:p-6 flex flex-wrap items-center gap-4 overflow-hidden">
        <div className="w-12 h-12 rounded-full pattern-dark text-accent flex items-center justify-center shrink-0">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {projects === null ? (
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="card p-5 min-h-[172px] flex items-start gap-3">
              <Skeleton className="w-10 h-10 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-24" />
              </div>
            </div>
          ))
        ) : (
          <>
            <StatCard
              variant="hero"
              label="Active projects"
              value={active.length}
              sub={`of ${projects.length} total · avg ${avgProgress}% complete`}
              icon={<Icon name="projects" size={20} />}
              viz={<Sparkline values={stageCounts.map((x) => x.n)} />}
            />
            <StatCard
              label="Pipeline value"
              value={fmtShort(pipeline)}
              sub="Active project budgets, largest projects"
              icon={<Icon name="trending-up" size={20} />}
              viz={<MiniBars values={budgetByProject.length ? budgetByProject : [0]} tone="forest" />}
            />
            <StatCard
              variant={outstanding > 0 ? 'attention' : 'calm'}
              attentionLabel={overdueInvoices > 0 ? `${overdueInvoices} overdue` : 'Needs attention'}
              label="Outstanding"
              value={fmtShort(outstanding)}
              sub={outstanding > 0 ? 'Unpaid invoice balance — follow up' : 'Every invoice is settled'}
              icon={<Icon name="wallet" size={20} />}
              viz={
                <div>
                  <div className="flex justify-between text-xs text-muted mb-1.5">
                    <span>Collected</span>
                    <span className="font-bold text-ink tabular-nums">{collectionPct}%</span>
                  </div>
                  <Progress value={collectionPct} />
                </div>
              }
            />
            <StatCard
              variant={openTickets.length > 0 ? 'attention' : 'calm'}
              attentionLabel={highTickets > 0 ? `${highTickets} high priority` : 'Needs attention'}
              label="Open tickets"
              value={openTickets.length}
              sub={openTickets.length > 0 ? 'After-sales service waiting' : 'No service issues open'}
              icon={<Icon name="wrench" size={20} />}
              viz={
                <MiniBars
                  values={[
                    tickets.filter((t) => t.priority === 'low' && t.status !== 'resolved').length,
                    tickets.filter((t) => t.priority === 'medium' && t.status !== 'resolved').length,
                    highTickets,
                    tickets.filter((t) => t.status === 'resolved').length,
                  ]}
                  tone="rose"
                  highlightLast={false}
                />
              }
            />
          </>
        )}
      </div>

      {/* Attention strip — what needs focus today, at a glance */}
      {projects !== null && (
        <div className={`card p-4 sm:px-5 flex flex-wrap items-center gap-3 ${attentionCount > 0 ? 'border-warning/50 bg-warning-soft/40' : 'pattern-soft'}`}>
          <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${attentionCount > 0 ? 'bg-warning-soft text-warning' : 'bg-accent text-primary-900'}`}>
            <Icon name={attentionCount > 0 ? 'bell' : 'check'} size={20} />
          </span>
          <p className="text-sm text-secondary flex-1 min-w-[220px]">
            {attentionCount > 0 ? (
              <>
                <span className="font-bold text-ink">{attentionCount} item{attentionCount > 1 ? 's need' : ' needs'} attention</span>
                {' — '}
                {[overdueInvoices && `${overdueInvoices} overdue invoice${overdueInvoices > 1 ? 's' : ''}`,
                  highTickets && `${highTickets} high-priority ticket${highTickets > 1 ? 's' : ''}`,
                  overdueTasks && `${overdueTasks} overdue task${overdueTasks > 1 ? 's' : ''}`]
                  .filter(Boolean).join(' · ')}
              </>
            ) : (
              <><span className="font-bold text-ink">All clear.</span> No overdue invoices, high-priority tickets or overdue tasks right now.</>
            )}
          </p>
          {attentionCount > 0 && canView(user.role, 'tasks') && (
            <Link href="/tasks" className="btn btn-primary btn-sm shrink-0">
              Review tasks <Icon name="chevron-right" size={14} />
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        {/* Analytic view */}
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-md font-bold text-ink flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-800 inline-flex items-center justify-center">
                <Icon name="trending-up" size={16} />
              </span>
              Analytic view — project pipeline
            </h3>
            <span className="badge bg-neutral-soft text-neutral-strong">{(projects || []).length} projects</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Donut
              segments={stageCounts.filter((x) => x.n > 0).map(({ s, n }) => ({ label: STAGE_LABELS[s], value: n }))}
              centerValue={active.length}
              centerLabel="active"
            />
            <div className="flex-1 min-w-[220px]">
              <Legend segments={stageCounts.filter((x) => x.n > 0).map(({ s, n }) => ({ label: STAGE_LABELS[s], value: n }))} />
              {(projects || []).length === 0 && (
                <p className="text-sm text-muted">Projects will chart here by stage once created.</p>
              )}
            </div>
            <div className="hidden md:grid grid-cols-2 gap-3 w-44 shrink-0" aria-hidden="true">
              <div className="pattern-lime rounded-[20px] h-24 p-3 flex flex-col justify-end">
                <span className="text-lg font-bold text-primary-900 tabular-nums leading-5">{avgProgress}%</span>
                <span className="text-[11px] font-semibold text-primary-900/70">avg progress</span>
              </div>
              <div className="pattern-dark rounded-[20px] h-24 p-3 flex flex-col justify-end text-white">
                <span className="text-lg font-bold tabular-nums leading-5">{fmtShort(pipeline)}</span>
                <span className="text-[11px] font-semibold text-white/65">pipeline</span>
              </div>
            </div>
          </div>
          <div className="space-y-2.5 mt-5 border-t border-line-soft pt-4">
            {stageCounts.map(({ s, n }) => (
              <div key={s} className="flex items-center gap-3">
                <span className="text-sm font-medium text-secondary w-32 shrink-0 flex items-center gap-2"><Icon name={STAGE_ICONS[s]} size={18} className="text-primary-700" />{STAGE_LABELS[s]}</span>
                <div className="flex-1 h-2.5 rounded-full bg-neutral-soft overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary-700 to-accent transition-[width] duration-500"
                    style={{ width: n === 0 ? 0 : Math.max(4, (n / maxStage) * 100) + '%' }}
                  />
                </div>
                <span className="text-sm font-bold text-ink w-6 text-right tabular-nums">{n}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Calendar + agenda */}
        <div className="card p-5">
          <MiniCalendar />
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-4 items-start ${canView(user.role, 'projects') ? 'lg:grid-cols-2' : ''}`}>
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

      {/* My tasks (Feature B) */}
      {canView(user.role, 'projects') && (
        <div className="card p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-md font-bold text-ink">My tasks</h3>
            <span className="flex items-center gap-2">
              <span className="badge bg-neutral-soft text-neutral-strong">{myTasks.length} open</span>
              <Link href="/tasks?assignee=me" className="text-sm font-semibold text-primary-800 hover:text-primary-700 inline-flex items-center gap-0.5">
                View all <Icon name="chevron-right" size={14} />
              </Link>
            </span>
          </div>
          {myTasks.length === 0 ? (
            <Empty icon="clipboard-check" title="No open tasks" message="Tasks assigned to you will appear here, sorted by due date." />
          ) : (
            <div>
              {myTasks.map((t) => {
                const overdue = t.dueDate && t.dueDate < today;
                return (
                  <Link
                    key={t._id}
                    href={t.projectId ? `/projects/${t.projectId}` : '/dashboard'}
                    className="flex items-center gap-3 py-3 border-b border-line-soft last:border-0 hover:bg-bg-hover transition-colors rounded-md px-2 -mx-2"
                  >
                    <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                      <Icon name="clipboard-check" size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink line-clamp-2">{tidy(t.title)}</span>
                      <span className={`block text-xs mt-0.5 ${overdue ? 'text-danger font-semibold' : 'text-muted'}`}>
                        {projectName(t.projectId) ? `${tidy(projectName(t.projectId))} · ` : ''}
                        {t.dueDate ? `Due ${fmtDate(t.dueDate)}${overdue ? ' — overdue' : ''}` : 'No due date'}
                      </span>
                    </span>
                    <Badge value={t.priority} />
                    <Badge value={t.status} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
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
                  className="card hover-lift h-full flex flex-col overflow-hidden group"
                >
                  <div className="h-36 w-full overflow-hidden bg-bg-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.coverImage || '/images/cover-living.webp'}
                      alt=""
                      className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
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
