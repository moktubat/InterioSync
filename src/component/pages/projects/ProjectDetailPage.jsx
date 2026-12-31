'use client';

import { useContext, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
          <Icon name={icon} size={20} className="text-primary-700" />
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
    <div className="flex items-center gap-3 py-3 border-b border-line-soft last:border-0">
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
  const canE = user && canEdit(user.role, 'projects');

  async function load() {
    const p = await safeFetch(`/api/projects/${id}`);
    if (!p || !p._id) { setData({ missing: true }); return; }
    const [proposals, designs, boq, pos, logs, handovers, tickets, invoices] = await Promise.all([
      safeFetch(`/api/proposals?project=${id}`), safeFetch(`/api/designs?project=${id}`),
      safeFetch(`/api/boqitems?project=${id}`), safeFetch(`/api/purchaseorders?project=${id}`),
      safeFetch(`/api/sitelogs?project=${id}`), safeFetch(`/api/handovers?project=${id}`),
      safeFetch(`/api/tickets?project=${id}`), safeFetch(`/api/invoices?project=${id}`),
    ]);
    setData({ project: p, proposals, designs, boq, pos, logs, handovers, tickets, invoices });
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
      <button onClick={() => router.push('/projects')} className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:text-ink transition-colors">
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

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-5">
            <div className="rounded-md bg-bg-inner border border-line-soft px-4 py-3">
              <div className="text-sm font-medium text-secondary">Budget</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-0.5">{fmtShort(p.budget)}</div>
            </div>
            <div className="rounded-md bg-bg-inner border border-line-soft px-4 py-3">
              <div className="text-sm font-medium text-secondary">Spent</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-0.5">{fmtShort(p.spent)}</div>
            </div>
            <div className="rounded-md bg-bg-inner border border-line-soft px-4 py-3">
              <div className="text-sm font-medium text-secondary">Timeline</div>
              <div className="text-sm font-semibold text-ink mt-1.5 flex flex-wrap gap-x-1.5"><span className="whitespace-nowrap">{fmtDate(p.startDate)} →</span><span className="whitespace-nowrap">{fmtDate(p.dueDate)}</span></div>
            </div>
            <div className="rounded-md bg-bg-inner border border-line-soft px-4 py-3">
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
                  <div key={d._id} className="rounded-md border border-line overflow-hidden hover:border-line-strong transition-colors">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.image || '/images/design-moodboard.webp'} alt="" className="h-28 w-full object-cover" />
                    <div className="p-3">
                      <div className="text-sm font-semibold text-ink line-clamp-2">{tidy(d.title)}</div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mt-2">
                        <span className="badge bg-primary-100 text-primary-800">{d.type}</span>
                        <Badge value={d.status} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}

        {canView(user.role, 'boq') && (
          <Section icon="calculator" title="BOQ" count={data.boq.length} action={`Total: ${fmtShort(boqTotal)}`}>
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
                  <Row
                    key={l._id}
                    icon={TRADE_ICONS[l.trade] || 'hard-hat'}
                    main={l.summary}
                    meta={`${fmtDate(l.date)} · ${l.workers} workers${l.issues && l.issues !== 'None' ? ' · issues reported' : ''}`}
                    badge={l.issues && l.issues !== 'None' ? <Badge value="high" /> : null}
                  />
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
                <Row key={i._id} icon={INVOICE_ICONS[i.type] || 'banknote'} main={i.number} meta={`${titleCase(i.type)} · due ${fmtDate(i.dueDate)}`} right={fmtShort(i.amount)} badge={<Badge value={i.status} />} />
              ))
            )}
          </Section>
        )}
      </div>
    </div>
  );
}
