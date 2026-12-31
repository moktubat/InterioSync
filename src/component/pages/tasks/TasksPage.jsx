'use client';

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import RecordForm from '@/component/common/forms/RecordForm';
import { UserContext } from '@/component/common/AppShell';
import Badge from '@/ui/Badge';
import Empty from '@/ui/Empty';
import Skeleton from '@/ui/Skeleton';
import StatCard from '@/ui/StatCard';
import Icon from '@/ui/Icon';
import { canEdit, canView } from '@/constants/permissions';
import { fmtDate, tidy } from '@/utils/format';

/*
 * Tasks hub: every project task in one place. Data comes from the generic
 * tasks entity (module 'projects'), so view/edit rights and the client
 * 403 are enforced server-side exactly as on the project detail page.
 * Deep links: /tasks?assignee=me (dashboard "My tasks"), ?scope=all.
 */

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };

const KANBAN_COLUMNS = [
  { key: 'pending', label: 'Pending', dot: 'bg-warning', head: 'bg-warning-soft text-warning' },
  { key: 'in_progress', label: 'In progress', dot: 'bg-info', head: 'bg-info-soft text-info' },
  { key: 'done', label: 'Done', dot: 'bg-success', head: 'bg-success-soft text-success' },
];

const STATUS_FILTERS = [
  { key: 'open', label: 'Open' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
  { key: 'all', label: 'All statuses' },
];

async function safeFetch(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function notifyTasksChanged() {
  window.dispatchEvent(new Event('interiosync:tasks-changed'));
}

export default function TasksPage() {
  const user = useContext(UserContext);
  const searchParams = useSearchParams();
  const initialScope = searchParams.get('scope') === 'all' ? 'all' : 'mine';
  const [data, setData] = useState(null); // { tasks, projects, users } | { forbidden: true }
  const [scope, setScope] = useState(initialScope);
  const [statusFilter, setStatusFilter] = useState('open');
  const [dueFilter, setDueFilter] = useState(null); // null | 'overdue' | 'today'
  const [search, setSearch] = useState('');
  const [taskForm, setTaskForm] = useState(null); // 'new' | task object
  const [view, setView] = useState('list'); // 'list' | 'kanban'
  const [dragId, setDragId] = useState(null);
  const [dropCol, setDropCol] = useState(null);
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('interiosync:tasks-view');
      if (saved === 'kanban' || saved === 'list') setView(saved);
    } catch { /* private mode · list default */ }
  }, []);

  function switchView(next) {
    setView(next);
    try { window.localStorage.setItem('interiosync:tasks-view', next); } catch { /* ignore */ }
  }
  const lastLoadRef = useRef(0);

  const canE = user && canEdit(user.role, 'projects');
  const today = new Date().toISOString().slice(0, 10);

  const load = useCallback(async () => {
    lastLoadRef.current = Date.now();
    const [tasksRes, projects, users] = await Promise.all([
      fetch('/api/tasks').catch(() => null),
      safeFetch('/api/projects'),
      safeFetch('/api/users'),
    ]);
    if (tasksRes && tasksRes.status === 403) {
      setData({ forbidden: true });
      return;
    }
    const tasks = tasksRes && tasksRes.ok ? await tasksRes.json().catch(() => []) : [];
    setData({
      tasks: Array.isArray(tasks) ? tasks : [],
      projects,
      users,
    });
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // Refresh when returning to the tab (throttled) · no aggressive polling.
  useEffect(() => {
    function onVisible() {
      if (!document.hidden && Date.now() - lastLoadRef.current > 30000) load();
    }
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [load]);

  const tasks = data?.tasks || [];
  const projects = data?.projects || [];
  const users = data?.users || [];
  const projectById = useMemo(
    () => new Map(projects.map((p) => [String(p._id), p])),
    [projects],
  );
  const userById = useMemo(
    () => new Map(users.map((u) => [String(u._id), u])),
    [users],
  );

  const isMine = useCallback(
    (t) => String(t.assignee) === String(user?._id),
    [user],
  );
  const scoped = useMemo(
    () => (scope === 'mine' ? tasks.filter(isMine) : tasks),
    [tasks, scope, isMine],
  );

  const counts = useMemo(() => ({
    myOpen: tasks.filter((t) => isMine(t) && t.status !== 'done').length,
    overdue: scoped.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate < today).length,
    dueToday: scoped.filter((t) => t.status !== 'done' && t.dueDate === today).length,
    completed: scoped.filter((t) => t.status === 'done').length,
  }), [tasks, scoped, isMine, today]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scoped
      .filter((t) => {
        if (statusFilter === 'open' && t.status === 'done') return false;
        if (!['open', 'all'].includes(statusFilter) && t.status !== statusFilter) return false;
        if (dueFilter === 'overdue' && !(t.status !== 'done' && t.dueDate && t.dueDate < today)) return false;
        if (dueFilter === 'today' && !(t.status !== 'done' && t.dueDate === today)) return false;
        if (!q) return true;
        const haystack = [
          t.title,
          projectById.get(String(t.projectId))?.name,
          userById.get(String(t.assignee))?.name,
          t.notes,
        ].filter(Boolean).join(' ').toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        // Done last, then earliest due date (overdue naturally first,
        // no-date last), priority as the tiebreak.
        const doneDiff = (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0);
        if (doneDiff) return doneDiff;
        const dueDiff = String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
        if (dueDiff) return dueDiff;
        return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      });
  }, [scoped, statusFilter, dueFilter, search, projectById, userById, today]);

  // Kanban columns ARE the status filter, so the board applies scope,
  // search and due-date filters but not the list's status pills.
  const boardVisible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scoped
      .filter((t) => {
        if (dueFilter === 'overdue' && !(t.status !== 'done' && t.dueDate && t.dueDate < today)) return false;
        if (dueFilter === 'today' && !(t.status !== 'done' && t.dueDate === today)) return false;
        if (!q) return true;
        const haystack = [
          t.title,
          projectById.get(String(t.projectId))?.name,
          userById.get(String(t.assignee))?.name,
          t.notes,
        ].filter(Boolean).join(' ').toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const dueDiff = String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
        if (dueDiff) return dueDiff;
        return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      });
  }, [scoped, dueFilter, search, projectById, userById, today]);

  async function changeStatus(task, status) {
    // Optimistic update; the dedicated route lets the assignee change
    // their own task status even without project-edit rights.
    setData((d) => (d && d.tasks
      ? { ...d, tasks: d.tasks.map((t) => (t._id === task._id ? { ...t, status } : t)) }
      : d));
    try {
      const res = await fetch(`/api/tasks/${task._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('status update failed');
      notifyTasksChanged();
    } catch {
      setStatusError('Could not update that task status · it has been put back. Please try again.');
      load();
    }
  }

  function onDropColumn(status) {
    const task = tasks.find((t) => String(t._id) === String(dragId));
    setDragId(null);
    setDropCol(null);
    if (!task || task.status === status) return;
    if (!(canE || isMine(task))) return;
    setStatusError('');
    changeStatus(task, status);
  }

  async function deleteTask(task) {
    if (!confirm('Delete this task? This cannot be undone.')) return;
    await fetch(`/api/tasks/${task._id}`, { method: 'DELETE' });
    notifyTasksChanged();
    load();
  }

  if (!user) return null;

  if (data?.forbidden || !canView(user.role, 'tasks')) {
    return (
      <div className="card">
        <Empty
          icon="tasks"
          title="Tasks are not available for your role"
          message="Project tasks are visible to staff roles with project access."
        />
      </div>
    );
  }

  const summaryCards = [
    {
      label: 'My open tasks', value: counts.myOpen, icon: 'tasks', accent: 'forest',
      sub: 'Assigned to you',
      onClick: () => { setScope('mine'); setStatusFilter('open'); setDueFilter(null); },
    },
    {
      label: 'Overdue', value: counts.overdue, icon: 'calendar', accent: 'rose',
      sub: scope === 'mine' ? 'Your tasks past due' : 'All tasks past due',
      onClick: () => { setStatusFilter('open'); setDueFilter('overdue'); },
    },
    {
      label: 'Due today', value: counts.dueToday, icon: 'bell', accent: 'amber',
      sub: scope === 'mine' ? 'Your tasks due today' : 'All tasks due today',
      onClick: () => { setStatusFilter('open'); setDueFilter('today'); },
    },
    {
      label: 'Completed', value: counts.completed, icon: 'check', accent: 'green',
      sub: scope === 'mine' ? 'Your finished tasks' : 'All finished tasks',
      onClick: () => { setStatusFilter('done'); setDueFilter(null); },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold text-ink tracking-tight">Tasks</h2>
          <p className="text-sm text-secondary mt-1">
            Who does what by when, across every project · sorted by due date.
          </p>
        </div>
        {canE && (
          <button onClick={() => setTaskForm('new')} className="btn btn-primary">
            <Icon name="plus" size={16} /> Add task
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map((c) => (
          <button key={c.label} type="button" onClick={c.onClick} className="text-left cursor-pointer">
            <StatCard
              variant={c.label === 'Overdue' && c.value > 0 ? 'attention' : c.label === 'Completed' ? 'calm' : 'default'}
              attentionLabel="Needs attention"
              label={c.label}
              value={data ? c.value : '-'}
              sub={c.sub}
              accent={c.accent}
              icon={<Icon name={c.icon} size={22} />}
            />
          </button>
        ))}
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4 pb-3 border-b border-line-soft">
          <div className="seg" role="tablist" aria-label="Task scope">
            {[
              { key: 'mine', label: 'My tasks' },
              { key: 'all', label: 'All tasks' },
            ].map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={scope === tab.key}
                onClick={() => setScope(tab.key)}
                className={`seg-btn ${scope === tab.key ? 'seg-btn-active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {view === 'list' && (
          <div className="flex flex-wrap gap-1.5" aria-label="Status filter">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => { setStatusFilter(f.key); setDueFilter(null); }}
                aria-pressed={statusFilter === f.key && !dueFilter}
                className={`badge h-8 px-3 text-xs font-semibold transition-colors duration-500 cursor-pointer ${
                  statusFilter === f.key && !dueFilter
                    ? 'bg-primary-800 text-white hover:bg-primary-700'
                    : 'bg-neutral-soft text-neutral-strong hover:bg-bg-hover'
                }`}
              >
                {f.label}
              </button>
            ))}
            {dueFilter && (
              <button
                onClick={() => setDueFilter(null)}
                className="badge h-7 px-2.5 text-xs font-semibold bg-danger-soft text-danger"
                title="Clear due-date filter"
              >
                {dueFilter === 'overdue' ? 'Overdue only' : 'Due today only'}
                <Icon name="x" size={12} />
              </button>
            )}
          </div>
          )}
          {view === 'kanban' && (
            <span className="text-xs text-muted hidden md:inline">Drag a card to another column to change its status.</span>
          )}

          <div className="seg ml-auto" role="tablist" aria-label="Task view">
            {[
              { key: 'list', label: 'List', icon: 'tasks' },
              { key: 'kanban', label: 'Kanban', icon: 'projects' },
            ].map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={view === tab.key}
                onClick={() => switchView(tab.key)}
                className={`seg-btn ${view === tab.key ? 'seg-btn-active' : ''}`}
              >
                <Icon name={tab.icon} size={15} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Icon
              name="search"
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
            />
            <input
              className="input pl-9"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, project, assignee…"
              aria-label="Search tasks"
            />
          </div>
        </div>

        {statusError && (
          <div role="alert" className="mx-5 mt-3 flex items-center gap-2 rounded-md bg-danger-soft text-danger px-3.5 py-2.5 text-sm font-medium">
            <Icon name="x" size={16} className="shrink-0" />
            {statusError}
            <button className="ml-auto font-semibold underline underline-offset-2 cursor-pointer" onClick={() => setStatusError('')}>
              Dismiss
            </button>
          </div>
        )}

        {view === 'kanban' && data && (
          <div key={`kanban-${scope}-${dueFilter || ''}`} className="px-5 py-4 fade-swap">
            {boardVisible.length === 0 ? (
              <Empty
                icon="tasks"
                title={search || dueFilter ? 'No tasks match' : 'No tasks on the board'}
                message={search ? 'Try a different search, or clear the filters.' : 'Tasks will appear here in Pending, In progress and Done columns.'}
                action={canE && !search ? (
                  <button onClick={() => setTaskForm('new')} className="btn btn-primary btn-sm">
                    <Icon name="plus" size={14} /> Add task
                  </button>
                ) : null}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                {KANBAN_COLUMNS.map((col) => {
                  const colTasks = boardVisible.filter((t) => (t.status || 'pending') === col.key);
                  return (
                    <section
                      key={col.key}
                      aria-label={`${col.label} column, ${colTasks.length} tasks`}
                      onDragOver={(e) => { e.preventDefault(); setDropCol(col.key); }}
                      onDragLeave={() => setDropCol((c) => (c === col.key ? null : c))}
                      onDrop={(e) => { e.preventDefault(); onDropColumn(col.key); }}
                      className={`kanban-col rounded-lg border border-line bg-bg-inner/70 p-3 min-h-40 ${dropCol === col.key ? 'kanban-col-drop' : ''}`}
                    >
                      <header className="flex items-center gap-2 px-1.5 pb-3">
                        <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} aria-hidden="true" />
                        <h3 className="text-sm font-bold text-ink">{col.label}</h3>
                        <span className={`badge ml-auto ${col.head}`}>{colTasks.length}</span>
                      </header>
                      <div className="space-y-2.5">
                        {colTasks.map((t) => {
                          const assignee = userById.get(String(t.assignee));
                          const project = projectById.get(String(t.projectId));
                          const overdue = t.dueDate && t.status !== 'done' && t.dueDate < today;
                          const dueToday = t.dueDate && t.status !== 'done' && t.dueDate === today;
                          const canDrag = canE || isMine(t);
                          return (
                            <article
                              key={t._id}
                              draggable={canDrag}
                              onDragStart={(e) => {
                                setDragId(t._id);
                                e.dataTransfer.effectAllowed = 'move';
                                try { e.dataTransfer.setData('text/plain', String(t._id)); } catch { /* Safari */ }
                              }}
                              onDragEnd={() => { setDragId(null); setDropCol(null); }}
                              className={`kanban-card card p-3.5 ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''} ${dragId === t._id ? 'kanban-card-dragging' : ''} ${overdue ? 'border-danger/40' : ''}`}
                            >
                              <div className={`text-sm font-semibold leading-snug ${t.status === 'done' ? 'text-muted line-through' : 'text-ink'}`}>
                                {tidy(t.title)}
                              </div>
                              {t.notes && <p className="text-xs text-secondary mt-1 line-clamp-2">{tidy(t.notes)}</p>}
                              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                                <Badge value={t.priority} />
                                {t.dueDate && (
                                  <span className={`badge ${overdue ? 'bg-danger-soft text-danger' : dueToday ? 'bg-warning-soft text-warning' : 'bg-neutral-soft text-neutral-strong'}`}>
                                    <Icon name="calendar" size={12} />
                                    {fmtDate(t.dueDate)}{overdue ? ' · overdue' : dueToday ? ' · today' : ''}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-line-soft">
                                {assignee ? (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={assignee.avatar || '/images/av-1.png'} alt="" className="w-7 h-7 rounded-full shrink-0" />
                                    <span className="text-xs font-medium text-secondary truncate">{assignee.name}</span>
                                  </>
                                ) : (
                                  <span className="text-xs text-muted">Unassigned</span>
                                )}
                                {project && (
                                  <Link href={`/projects/${project._id}`} className="ml-auto text-xs font-semibold text-primary-800 hover:text-primary-700 truncate max-w-[45%]">
                                    {tidy(project.name)}
                                  </Link>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-2.5">
                                {canDrag ? (
                                  <select
                                    className="input h-8 text-xs flex-1"
                                    value={t.status || 'pending'}
                                    aria-label={`Status of ${t.title}`}
                                    onChange={(e) => changeStatus(t, e.target.value)}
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
                                    <button className="icon-btn shrink-0" title="Edit task" aria-label="Edit task" onClick={() => setTaskForm(t)}>
                                      <Icon name="pencil" size={15} />
                                    </button>
                                    <button className="icon-btn shrink-0 hover:text-danger" title="Delete task" aria-label="Delete task" onClick={() => deleteTask(t)}>
                                      <Icon name="trash" size={15} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </article>
                          );
                        })}
                        {colTasks.length === 0 && (
                          <p className="text-xs text-muted text-center py-6 px-2">
                            Drop tasks here to mark them {col.label.toLowerCase()}.
                          </p>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div key={`list-${scope}-${statusFilter}-${dueFilter || ''}`} className={`px-5 py-2 fade-swap ${view === 'kanban' && data ? 'hidden' : ''}`}>
          {!data ? (
            <div className="py-2 space-y-3" aria-label="Loading tasks">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 py-1">
                  <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <Empty
              icon="tasks"
              title={search || dueFilter || statusFilter !== 'open' ? 'No tasks match' : 'No open tasks'}
              message={
                search
                  ? 'Try a different search, or clear the filters.'
                  : scope === 'mine'
                    ? 'Tasks assigned to you will appear here, sorted by due date.'
                    : 'No tasks yet · assign who does what by when from a project, or add one here.'
              }
              action={canE && !search ? (
                <button onClick={() => setTaskForm('new')} className="btn btn-primary btn-sm">
                  <Icon name="plus" size={14} /> Add task
                </button>
              ) : null}
            />
          ) : (
            visible.map((t) => {
              const assignee = userById.get(String(t.assignee));
              const project = projectById.get(String(t.projectId));
              const overdue = t.dueDate && t.status !== 'done' && t.dueDate < today;
              const dueToday = t.dueDate && t.status !== 'done' && t.dueDate === today;
              const canChangeStatus = canE || isMine(t);
              return (
                <div
                  key={t._id}
                  className="flex flex-wrap items-center gap-3 py-3 px-2 -mx-2 rounded-md border-b border-line-soft last:border-0 hover:bg-bg-hover transition-colors duration-500"
                >
                  {assignee ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={assignee.avatar || '/images/av-1.png'} alt="" className="w-9 h-9 rounded-full shrink-0" />
                  ) : (
                    <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                      <Icon name="tasks" size={20} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 basis-56">
                    <div className={`text-sm font-medium line-clamp-2 ${t.status === 'done' ? 'text-muted line-through' : 'text-ink'}`}>
                      {tidy(t.title)}
                    </div>
                    <div className="text-xs text-muted mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      {project ? (
                        <Link href={`/projects/${project._id}`} className="font-semibold text-primary-800 hover:text-primary-700">
                          {tidy(project.name)}
                        </Link>
                      ) : (
                        <span>No project</span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{assignee ? assignee.name : 'Unassigned'}</span>
                      {t.dueDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={overdue ? 'text-danger font-semibold' : dueToday ? 'text-warning font-semibold' : ''}>
                            Due {fmtDate(t.dueDate)}
                            {overdue ? ' · overdue' : dueToday ? ' · today' : ''}
                          </span>
                        </>
                      )}
                    </div>
                    {t.notes && (
                      <div className="text-xs text-secondary mt-1 line-clamp-2">{tidy(t.notes)}</div>
                    )}
                  </div>
                  <Badge value={t.priority} />
                  {canChangeStatus ? (
                    <select
                      className="input w-36"
                      value={t.status || 'pending'}
                      aria-label={`Status of ${t.title}`}
                      onChange={(e) => changeStatus(t, e.target.value)}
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
        </div>
      </div>

      {taskForm && (
        <RecordForm
          entity="tasks"
          fields={[
            { key: 'title', label: 'Task title', required: true },
            {
              key: 'projectId', label: 'Project', type: 'select', optionEntity: 'projects',
              ...(projects[0] ? { default: projects[0]._id } : {}),
            },
            { key: 'assignee', label: 'Assignee', type: 'select', optionEntity: 'users', default: user._id },
            { key: 'dueDate', label: 'Due date', type: 'date' },
            { key: 'status', label: 'Status', type: 'select', options: ['pending', 'in_progress', 'done'], default: 'pending' },
            { key: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'], default: 'medium' },
            { key: 'notes', label: 'Notes', type: 'textarea' },
          ]}
          options={{
            projects: projects.map((p) => ({ value: p._id, label: p.name })),
            users: users
              .filter((u) => u.role !== 'client')
              .map((u) => ({ value: u._id, label: u.name })),
          }}
          record={taskForm === 'new' ? null : taskForm}
          title={taskForm === 'new' ? 'New task' : 'Edit task'}
          onClose={() => setTaskForm(null)}
          onSaved={() => { setTaskForm(null); notifyTasksChanged(); load(); }}
        />
      )}
    </div>
  );
}
