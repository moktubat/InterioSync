'use client';

import { useContext, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import RecordForm from '@/component/common/forms/RecordForm';
import RecordDiscussion from '@/component/common/RecordDiscussion';
import { UserContext } from '@/component/common/AppShell';
import Badge from '@/ui/Badge';
import StageBadge from '@/ui/StageBadge';
import StageTimeline from '@/ui/StageTimeline';
import Progress from '@/ui/Progress';
import Empty from '@/ui/Empty';
import Skeleton from '@/ui/Skeleton';
import Icon from '@/ui/Icon';
import { canEdit, canView } from '@/constants/permissions';
import { STAGES, STAGE_LABELS } from '@/constants/roles';
import { TRADE_ICONS, INVOICE_ICONS, PROJECT_TYPE_ICONS } from '@/constants/icon-map';
import { fmtMoney, fmtShort, fmtDate, titleCase, tidy } from '@/utils/format';

async function safeFetch(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

function Section({ icon, title, count, children, action }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-line-soft">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-9 h-9 rounded-md bg-primary-100 text-primary-800 inline-flex items-center justify-center shrink-0">
            <Icon name={icon} size={18} />
          </span>
          <h3 className="text-md font-bold text-ink truncate">{title}</h3>
          {count != null && (
            <span className="badge bg-neutral-soft text-neutral-strong shrink-0">{count}</span>
          )}
        </div>
        {action && <div className="text-xs font-semibold text-secondary tabular-nums shrink-0">{action}</div>}
      </div>
      <div className="px-5 py-2">{children}</div>
    </div>
  );
}

function Row({ icon, main, meta, right, badge }) {
  return (
    <div className="flex items-center gap-3 py-3 px-2 -mx-2 rounded-lg border-b border-line-soft last:border-0 hover:bg-primary-100/40 transition-colors duration-500">
      {icon && (
        <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
          <Icon name={icon} size={20} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-ink line-clamp-2">{tidy(main)}</div>
        {meta && <div className="text-xs text-muted mt-0.5 truncate">{meta}</div>}
      </div>
      {right && <span className="text-sm font-bold text-ink tabular-nums shrink-0">{right}</span>}
      {badge && <span className="flex justify-end gap-1.5 shrink-0 sm:min-w-[84px]">{badge}</span>}
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const user = useContext(UserContext);
  const [data, setData] = useState(null);
  const [taskForm, setTaskForm] = useState(null); // 'new' | task object
  const [discussion, setDiscussion] = useState(null); // '<entity>:<id>'
  const canE = user && canEdit(user.role, 'projects');
  const isClient = user?.role === 'client';

  async function load() {
    const p = await safeFetch(`/api/projects/${id}`);
    if (!p || !p._id) { setData({ missing: true }); return; }
    if (user.role === 'client') {
      // Client variant (Feature F): scoped designs/handover/invoices only.
      const [designs, handovers, invoices] = await Promise.all([
        safeFetch(`/api/designs?project=${id}`),
        safeFetch(`/api/handovers?project=${id}`),
        safeFetch(`/api/invoices?project=${id}`),
      ]);
      setData({
        project: p, designs, handovers, invoices,
        proposals: [], boq: [], pos: [], logs: [], tickets: [], tasks: [], users: [], budgetReport: null,
      });
      return;
    }
    const [proposals, designs, boq, pos, logs, handovers, tickets, invoices, tasks, users, budgetReport] = await Promise.all([
      safeFetch(`/api/proposals?project=${id}`), safeFetch(`/api/designs?project=${id}`),
      safeFetch(`/api/boqitems?project=${id}`), safeFetch(`/api/purchaseorders?project=${id}`),
      safeFetch(`/api/sitelogs?project=${id}`), safeFetch(`/api/handovers?project=${id}`),
      safeFetch(`/api/tickets?project=${id}`), safeFetch(`/api/invoices?project=${id}`),
      safeFetch(`/api/tasks?projectId=${id}`), safeFetch('/api/users'),
      safeFetch(`/api/reports/budget?projectId=${id}`),
    ]);
    setData({
      project: p, proposals, designs, boq, pos, logs, handovers, tickets, invoices,
      tasks: Array.isArray(tasks) ? tasks : [],
      users: Array.isArray(users) ? users : [],
      budgetReport: budgetReport && !Array.isArray(budgetReport) ? budgetReport : null,
    });
  }

  useEffect(() => { if (user) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user]);

  async function advanceStage() {
    const idx = STAGES.indexOf(data.project.stage);
    const next = STAGES[Math.min(idx + 1, STAGES.length - 1)];
    await fetch(`/api/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: next }),
    });
    load();
  }

  async function changeTaskStatus(task, status) {
    await fetch(`/api/tasks/${task._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    window.dispatchEvent(new Event('interiosync:tasks-changed'));
    load();
  }

  async function deleteTask(task) {
    if (!confirm('Delete this task? This cannot be undone.')) return;
    await fetch(`/api/tasks/${task._id}`, { method: 'DELETE' });
    window.dispatchEvent(new Event('interiosync:tasks-changed'));
    load();
  }

  if (!data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-4 w-32" />
        <div className="card overflow-hidden">
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="p-5 space-y-4">
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-md" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (data.missing) {
    return (
      <div className="card">
        <Empty
          icon="inbox"
          title="Project not found"
          message="It may have been deleted, or you don't have access to it."
          action={
            <button onClick={() => router.push('/projects')} className="btn btn-secondary">
              <Icon name="arrow-left" size={16} />
              Back to projects
            </button>
          }
        />
      </div>
    );
  }

  const p = data.project;
  const boqTotal = data.boq.reduce((s, b) => s + (Number(b.qty) || 0) * (Number(b.rate) || 0), 0);
  const poTotal = data.pos.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const invoiced = data.invoices.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const outstanding = data.invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + ((Number(i.amount) || 0) - (Number(i.paid) || 0)), 0);
  const nextStage = STAGES[Math.min(STAGES.indexOf(p.stage) + 1, STAGES.length - 1)];

  return (
    <div className="space-y-5">
      <button onClick={() => router.push('/projects')} className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:text-ink transition-colors duration-500">
        <Icon name="arrow-left" size={18} />
        Back to projects
      </button>

      {/* Hero */}
      <div className="card overflow-hidden">
        <div className="relative h-48 lg:h-64">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.coverImage || '/images/cover-living.webp'} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/15 via-transparent to-transparent" aria-hidden="true" />
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start gap-x-4 gap-y-4">
            <div className="min-w-0 flex-1 basis-full sm:basis-64">
              <h2 className="text-xl sm:text-2xl font-bold text-ink leading-tight">{tidy(p.name)}</h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-secondary mt-2">
                {p.location && (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="map-pin" size={16} className="text-muted" />
                    {p.location}
                  </span>
                )}
                <span className="text-disabled">·</span>
                <span className="inline-flex items-center gap-1">
                  <Icon name={PROJECT_TYPE_ICONS[p.type] || 'house'} size={16} className="text-muted" />
                  {p.type}
                </span>
                <span className="text-disabled">·</span>
                <span className="badge bg-neutral-soft text-neutral-strong font-mono">{p.code}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StageBadge stage={p.stage} />
              {canE && p.stage !== 'completed' && (
                <button onClick={advanceStage} className="btn btn-primary btn-sm">
                  Advance to {STAGE_LABELS[nextStage]}
                  <Icon name="arrow-right" size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="mt-6"><StageTimeline stage={p.stage} /></div>

          <div className={`grid grid-cols-2 ${isClient ? 'lg:grid-cols-2' : 'lg:grid-cols-4'} gap-3 sm:gap-4 mt-5`}>
            {!isClient && (
              <>
                <div className="bg-primary-800 rounded-lg px-4 py-3.5 text-white">
                  <div className="text-sm font-medium text-white/70">Budget</div>
                  <div className="text-xl font-bold tabular-nums mt-0.5">{fmtShort(p.budget)}</div>
                </div>
                <div className="rounded-lg bg-bg-inner border border-line-soft px-4 py-3.5 hover:border-primary-300 transition-colors duration-500">
                  <div className="text-sm font-medium text-secondary">Spent</div>
                  <div className="text-lg font-bold text-ink tabular-nums mt-0.5">{fmtShort(p.spent)}</div>
                </div>
              </>
            )}
            <div className="rounded-lg bg-bg-inner border border-line-soft px-4 py-3.5 hover:border-primary-300 transition-colors duration-500">
              <div className="text-sm font-medium text-secondary">Timeline</div>
              <div className="text-sm font-semibold text-ink mt-1.5 flex flex-wrap gap-x-1.5"><span className="whitespace-nowrap">{fmtDate(p.startDate)} →</span><span className="whitespace-nowrap">{fmtDate(p.dueDate)}</span></div>
            </div>
            <div className="rounded-lg bg-bg-inner border border-line-soft px-4 py-3.5 hover:border-primary-300 transition-colors duration-500">
              <div className="text-sm font-medium text-secondary">Progress</div>
              <div className="flex items-center gap-3 mt-1.5">
                <div className="flex-1"><Progress value={p.progress} /></div>
                <span className="text-sm font-bold text-ink tabular-nums shrink-0">{p.progress || 0}%</span>
              </div>
            </div>
          </div>
          {p.description && <p className="text-base text-secondary mt-5 max-w-[70ch]">{p.description}</p>}
        </div>
      </div>

      {/* Lifecycle sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {canView(user.role, 'proposals') && (
          <Section icon="proposal" title="Proposals" count={data.proposals.length}>
            {data.proposals.length === 0 ? <Empty /> : (
              data.proposals.map((x) => (
                <Row key={x._id} icon="proposal" main={x.title} meta={`${x.version} · ${fmtDate(x.date)}`} right={fmtShort(x.amount)} badge={<Badge value={x.status} />} />
              ))
            )}
          </Section>
        )}

        {canView(user.role, 'designs') && (
          <Section icon="design" title="2D / 3D Designs" count={data.designs.length}>
            {data.designs.length === 0 ? <Empty /> : (
              <div className="grid grid-cols-2 gap-3 py-3">
                {data.designs.map((d) => (
                  <div key={d._id} className="rounded-md border border-line overflow-hidden hover:border-line-strong transition-colors duration-500">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.image || '/images/design-moodboard.webp'} alt="" className="h-28 w-full object-cover" />
                    <div className="p-3">
                      <div className="text-sm font-semibold text-ink line-clamp-2">{tidy(d.title)}</div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mt-2">
                        <span className="badge bg-primary-100 text-primary-800">{d.type}</span>
                        <span className="flex items-center gap-1">
                          <Badge value={d.status} />
                          {!isClient && (
                            <button
                              className="icon-btn w-7 h-7"
                              title="Discussion"
                              aria-label={`Discussion on ${d.title}`}
                              onClick={() => setDiscussion(discussion === `designs:${d._id}` ? null : `designs:${d._id}`)}
                            >
                              <Icon name="comment" size={15} />
                            </button>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!isClient && discussion?.startsWith('designs:') && (
              <div className="-mx-5 -mb-2 mt-1">
                <RecordDiscussion
                  entity="designs"
                  recordId={discussion.split(':')[1]}
                  title={data.designs.find((d) => String(d._id) === discussion.split(':')[1])?.title}
                />
              </div>
            )}
          </Section>
        )}

        {canView(user.role, 'boq') && (
          <Section
            icon="calculator"
            title="BOQ"
            count={data.boq.length}
            action={(
              <span className="inline-flex items-center gap-2">
                <span>Total: {fmtShort(boqTotal)}</span>
                <Link href={`/print/boq/${id}`} target="_blank" className="icon-btn w-7 h-7" title="Print BOQ" aria-label="Print BOQ">
                  <Icon name="printer" size={15} />
                </Link>
              </span>
            )}
          >
            {data.boq.length === 0 ? <Empty /> : (
              data.boq.slice(0, 6).map((b) => (
                <Row
                  key={b._id}
                  icon={TRADE_ICONS[b.category] || 'package'}
                  main={b.item}
                  meta={`${b.category} · ${b.qty} ${b.unit} × ${fmtMoney(b.rate)}`}
                  right={fmtShort((Number(b.qty) || 0) * (Number(b.rate) || 0))}
                  badge={<Badge value={b.status} />}
                />
              ))
            )}
          </Section>
        )}

        {canView(user.role, 'procurement') && (
          <Section icon="truck" title="Purchase Orders" count={data.pos.length} action={`Total: ${fmtShort(poTotal)}`}>
            {data.pos.length === 0 ? <Empty /> : (
              data.pos.map((x) => (
                <Row key={x._id} icon="truck" main={x.number} meta={x.items} right={fmtShort(x.amount)} badge={<Badge value={x.status} />} />
              ))
            )}
          </Section>
        )}

        {canView(user.role, 'construction') && (
          <Section icon="hard-hat" title="Construction Logs" count={data.logs.length}>
            {data.logs.length === 0 ? <Empty /> : (
              [...data.logs]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .slice(0, 5)
                .map((l) => (
                  <div key={l._id} className="py-3 border-b border-line-soft last:border-0">
                    {l.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.image} alt="Site progress" className="h-40 w-full object-cover rounded-md border border-line mb-3" />
                    )}
                    <Row
                      icon={TRADE_ICONS[l.trade] || 'hard-hat'}
                      main={l.summary}
                      meta={`${fmtDate(l.date)} · ${l.workers} workers${l.issues && l.issues !== 'None' ? ' · issues reported' : ''}`}
                      badge={l.issues && l.issues !== 'None' ? <Badge value="high" /> : null}
                    />
                  </div>
                ))
            )}
          </Section>
        )}

        {canView(user.role, 'handover') && (
          <Section icon="key" title="Handover" count={data.handovers.length}>
            {data.handovers.length === 0 ? (
              <Empty title="Handover not started" message="The handover record appears once the walkthrough begins." />
            ) : data.handovers.map((h) => (
              <Row key={h._id} icon="key" main={h.checklist || 'Handover checklist'} meta={`${fmtDate(h.date)}${h.signedBy ? ` · signed by ${h.signedBy}` : ''}`} badge={<Badge value={h.status} />} />
            ))}
          </Section>
        )}

        {canView(user.role, 'service') && (
          <Section icon="wrench" title="After-sales Tickets" count={data.tickets.length}>
            {data.tickets.length === 0 ? <Empty /> : (
              data.tickets.map((t) => (
                <Row key={t._id} icon={TRADE_ICONS[t.category] || 'wrench'} main={t.title} meta={`${fmtDate(t.openedDate)} · ${t.assignee}`} badge={<><Badge value={t.priority} /><Badge value={t.status} /></>} />
              ))
            )}
          </Section>
        )}

        {canView(user.role, 'finance') && (
          <Section icon="wallet" title="Finance" count={data.invoices.length} action={`Outstanding: ${fmtShort(outstanding)}`}>
            {data.invoices.length === 0 ? <Empty /> : (
              data.invoices.map((i) => (
                <Row
                  key={i._id}
                  icon={INVOICE_ICONS[i.type] || 'banknote'}
                  main={i.number}
                  meta={`${titleCase(i.type)} · due ${fmtDate(i.dueDate)}`}
                  right={fmtShort(i.amount)}
                  badge={(
                    <>
                      <Badge value={i.status} />
                      <Link href={`/print/invoice/${i._id}`} target="_blank" className="icon-btn w-7 h-7" title="Print invoice" aria-label="Print invoice">
                        <Icon name="printer" size={15} />
                      </Link>
                      {!isClient && (
                        <button
                          className="icon-btn w-7 h-7"
                          title="Discussion"
                          aria-label={`Discussion on ${i.number}`}
                          onClick={() => setDiscussion(discussion === `invoices:${i._id}` ? null : `invoices:${i._id}`)}
                        >
                          <Icon name="comment" size={15} />
                        </button>
                      )}
                    </>
                  )}
                />
              ))
            )}
            {!isClient && discussion?.startsWith('invoices:') && (
              <div className="-mx-5 -mb-2 mt-1">
                <RecordDiscussion
                  entity="invoices"
                  recordId={discussion.split(':')[1]}
                  title={data.invoices.find((i) => String(i._id) === discussion.split(':')[1])?.number}
                />
              </div>
            )}
          </Section>
        )}
      </div>

      {/* Tasks (Feature B) · staff only; clients never see tasks */}
      {!isClient && canView(user.role, 'projects') && (
        <Section
          icon="clipboard-check"
          title="Tasks"
          count={data.tasks.length}
          action={canE ? (
            <button onClick={() => setTaskForm('new')} className="btn btn-primary btn-sm">
              <Icon name="plus" size={14} /> Add task
            </button>
          ) : null}
        >
          {data.tasks.length === 0 ? (
            <Empty icon="clipboard-check" title="No tasks yet" message="Assign who does what by when for this project." />
          ) : (
            [...data.tasks]
              .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')))
              .map((t) => {
                const assignee = data.users.find((u) => String(u._id) === String(t.assignee));
                const overdue = t.dueDate && t.status !== 'done' && t.dueDate < new Date().toISOString().slice(0, 10);
                const canChangeStatus = canE || String(t.assignee) === String(user._id);
                return (
                  <div key={t._id} className="flex flex-wrap items-center gap-3 py-3 border-b border-line-soft last:border-0">
                    {assignee ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={assignee.avatar || '/images/av-1.png'} alt="" className="w-9 h-9 rounded-full shrink-0" />
                    ) : (
                      <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                        <Icon name="clipboard-check" size={20} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1 basis-48">
                      <div className="text-sm font-medium text-ink line-clamp-2">{tidy(t.title)}</div>
                      <div className="text-xs text-muted mt-0.5">
                        {assignee ? assignee.name : 'Unassigned'}
                        {t.dueDate && (
                          <>
                            {' · '}
                            <span className={overdue ? 'text-danger font-semibold' : ''}>
                              Due {fmtDate(t.dueDate)}{overdue ? ' · overdue' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <Badge value={t.priority} />
                    {canChangeStatus ? (
                      <select
                        className="input w-36"
                        value={t.status || 'pending'}
                        aria-label={`Status of ${t.title}`}
                        onChange={(e) => changeTaskStatus(t, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In progress</option>
                        <option value="done">Done</option>
                      </select>
                    ) : (
                      <Badge value={t.status} />
                    )}
                    {canE && (
                      <>
                        <button className="icon-btn" title="Edit task" aria-label="Edit task" onClick={() => setTaskForm(t)}>
                          <Icon name="pencil" size={16} />
                        </button>
                        <button className="icon-btn hover:text-danger" title="Delete task" aria-label="Delete task" onClick={() => deleteTask(t)}>
                          <Icon name="trash" size={16} />
                        </button>
                      </>
                    )}
                  </div>
                );
              })
          )}
        </Section>
      )}

      {/* Cost tracking (Feature D) · staff only */}
      {!isClient && (
        <div id="cost-tracking">
          <Section icon="calculator" title="Cost tracking">
            {!data.budgetReport ? (
              <Empty icon="calculator" title="Cost tracking unavailable" message="BOQ, purchase orders and invoices feed this report." />
            ) : (
              <div className="py-2">
                <p className="text-sm text-secondary mb-3">
                  Budget <strong className="text-ink tabular-nums">{fmtMoney(data.budgetReport.project.budget)}</strong>
                  {' · '}committed <strong className="text-ink tabular-nums">{fmtMoney(data.budgetReport.totals.committed)}</strong>
                  {' · '}invoiced <strong className="text-ink tabular-nums">{fmtMoney(data.budgetReport.totals.invoiced)}</strong>
                  {' · '}paid <strong className="text-ink tabular-nums">{fmtMoney(data.budgetReport.totals.paid)}</strong>
                </p>
                {/* Budget vs actual · estimated (track) vs committed (fill) */}
                <div className="space-y-3 mb-5 rounded-lg bg-bg-inner border border-line-soft p-4">
                  {data.budgetReport.categories.map((c) => {
                    const pct = c.estimated > 0 ? Math.min(100, Math.round((c.committed / c.estimated) * 100)) : 0;
                    const over = c.committed > c.estimated;
                    return (
                      <div key={`bar-${c.category}`}>
                        <div className="flex items-baseline justify-between gap-3 text-sm mb-1.5">
                          <span className="font-medium text-ink truncate">{c.category}</span>
                          <span className={`tabular-nums font-semibold shrink-0 ${over ? 'text-danger' : 'text-secondary'}`}>
                            {fmtShort(c.committed)} / {fmtShort(c.estimated)} · {pct}%{over ? ' · over budget' : ''}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-neutral-soft overflow-hidden" role="img" aria-label={`${c.category}: ${pct}% of estimate committed`}>
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ${over ? 'bg-danger' : 'bg-primary-700'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {data.budgetReport.categories.length === 0 && (
                    <p className="text-sm text-muted">Category bars will appear once BOQ items exist.</p>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full" style={{ minWidth: 520 }}>
                    <thead className="bg-bg-inner border-b border-line">
                      <tr>
                        <th scope="col" className="th">Category</th>
                        <th scope="col" className="th text-right">Estimated</th>
                        <th scope="col" className="th text-right">Committed</th>
                        <th scope="col" className="th text-right">Δ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {data.budgetReport.categories.map((c) => {
                        const over = c.committed > c.estimated;
                        const near = !over && c.estimated > 0 && c.committed >= c.estimated * 0.95;
                        const tone = over ? 'text-danger' : near ? 'text-warning' : 'text-secondary';
                        return (
                          <tr key={c.category} className="hover:bg-bg-hover transition-colors duration-500">
                            <td className="td font-medium text-ink">{c.category}</td>
                            <td className="td text-right tabular-nums">{fmtMoney(c.estimated)}</td>
                            <td className="td text-right tabular-nums">{fmtMoney(c.committed)}</td>
                            <td className={`td text-right tabular-nums font-semibold ${tone}`}>
                              {c.variance > 0 ? '+' : ''}{fmtMoney(c.variance)}
                              {c.variancePct == null ? ' (n/a)' : ` (${c.variancePct > 0 ? '+' : ''}${c.variancePct.toFixed(1)}%)`}
                            </td>
                          </tr>
                        );
                      })}
                      {data.budgetReport.unmatched.committed > 0 && (
                        <tr className="hover:bg-bg-hover transition-colors duration-500">
                          <td className="td font-medium text-ink">
                            Unmatched purchase orders
                            <span className="text-xs text-muted"> ({data.budgetReport.unmatched.count})</span>
                          </td>
                          <td className="td text-right tabular-nums">-</td>
                          <td className="td text-right tabular-nums">{fmtMoney(data.budgetReport.unmatched.committed)}</td>
                          <td className="td text-right tabular-nums font-semibold text-secondary">
                            +{fmtMoney(data.budgetReport.unmatched.variance)} (n/a)
                          </td>
                        </tr>
                      )}
                      <tr className="border-t-2 border-line">
                        <td className="td font-bold text-ink">Total</td>
                        <td className="td text-right tabular-nums font-bold text-ink">{fmtMoney(data.budgetReport.totals.estimated)}</td>
                        <td className="td text-right tabular-nums font-bold text-ink">{fmtMoney(data.budgetReport.totals.committed)}</td>
                        <td className="td text-right tabular-nums font-bold text-ink">
                          {fmtMoney(data.budgetReport.totals.committed - data.budgetReport.totals.estimated)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Section>
        </div>
      )}

      {taskForm && (
        <RecordForm
          entity="tasks"
          fields={[
            { key: 'title', label: 'Task title', required: true },
            { key: 'projectId', label: 'Project', type: 'select', options: [{ value: id, label: p.name }], default: id },
            { key: 'assignee', label: 'Assignee', type: 'select', optionEntity: 'users' },
            { key: 'dueDate', label: 'Due date', type: 'date' },
            { key: 'status', label: 'Status', type: 'select', options: ['pending', 'in_progress', 'done'], default: 'pending' },
            { key: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'], default: 'medium' },
            { key: 'notes', label: 'Notes', type: 'textarea' },
          ]}
          options={{
            users: data.users
              .filter((u) => u.role !== 'client')
              .map((u) => ({ value: u._id, label: u.name })),
          }}
          record={taskForm === 'new' ? null : taskForm}
          title={taskForm === 'new' ? 'New task' : 'Edit task'}
          onClose={() => setTaskForm(null)}
          onSaved={() => { setTaskForm(null); window.dispatchEvent(new Event('interiosync:tasks-changed')); load(); }}
        />
      )}
    </div>
  );
}
