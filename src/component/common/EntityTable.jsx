'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Badge from '@/ui/Badge';
import StageBadge from '@/ui/StageBadge';
import Progress from '@/ui/Progress';
import Empty from '@/ui/Empty';
import Skeleton from '@/ui/Skeleton';
import Icon from '@/ui/Icon';
import RecordForm from './forms/RecordForm';
import { UserContext } from './AppShell';
import { canEdit, canView } from '@/constants/permissions';
import { fmtDate, fmtMoney, tidy } from '@/utils/format';

/*
 * Reusable list page: table or cards, search, add/edit/delete with
 * permission checks. `fields` drive the create/edit form.
 */
export default function EntityTable({
  entity,
  module,
  title,
  subtitle,
  view = 'table',
  columns = [],
  fields = [],
  cardRender, rowIcon, rowImage,
  cardGrid = 'md:grid-cols-2 xl:grid-cols-3',
  defaultQuery = '',
  addLabel,
  linkTo, // (item) => href — makes card/first column a link
  emptyAction,
  rowActions, // (item) => extra icon actions (print, create login, …)
  summary, // (items) => optional chart/summary block above the list
}) {
  const user = useContext(UserContext);
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [options, setOptions] = useState({});
  const canE = user && canEdit(user.role, module);
  const canV = !module || (user && canView(user.role, module));

  // Load option lists for select fields referencing other entities
  useEffect(() => {
    const refs = [...new Set(fields.filter((f) => f.optionEntity).map((f) => f.optionEntity))];
    refs.forEach(async (ent) => {
      try {
        const res = await fetch(`/api/${ent}`);
        if (!res.ok) return;
        const data = await res.json();
        setOptions((o) => ({ ...o, [ent]: data.map((d) => ({ value: d._id, label: d.name || d.title || d.number || d._id })) }));
      } catch { /* ignore */ }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load() {
    try {
      const res = await fetch(`/api/${entity}${defaultQuery}`);
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    }
  }

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const shown = useMemo(() => {
    if (!items) return [];
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => JSON.stringify(i).toLowerCase().includes(s));
  }, [items, q]);

  if (!user) return null;
  if (!canV) {
    return (
      <div className="card">
        <Empty
          icon="lock"
          title="No access"
          message="Your role does not have access to this module. Ask the owner to grant permission."
        />
      </div>
    );
  }

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(item) {
    setEditing(item);
    setFormOpen(true);
  }
  async function remove(item) {
    if (!confirm('Delete this record? This cannot be undone.')) return;
    await fetch(`/api/${entity}/${item._id}`, { method: 'DELETE' });
    load();
  }

  function renderCell(item, col) {
    if (col.render) return col.render(item);
    const v = item[col.key];
    if (col.type === 'badge') return <Badge value={v} />;
    if (col.type === 'stage') return <StageBadge stage={v} />;
    if (col.type === 'money') return <span className="tabular-nums font-medium text-ink">{fmtMoney(v)}</span>;
    if (col.type === 'date') return <span className="whitespace-nowrap">{fmtDate(v)}</span>;
    if (col.type === 'option') {
      const found = (options[col.optionEntity] || []).find((o) => o.value === v);
      return <span className={`block ${col.optionEntity === 'projects' ? 'min-w-[136px]' : 'min-w-[84px]'}`}>{found ? tidy(found.label) : v || '—'}</span>;
    }
    return v == null || v === '' ? <span className="text-disabled">—</span> : tidy(String(v));
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          {title && <h2 className="text-2xl font-bold text-ink tracking-tight">{title}</h2>}
          {subtitle && <p className="text-sm text-secondary mt-1">{subtitle}</p>}
          {items && (
            <span className="badge bg-primary-100 text-primary-800 mt-2.5">
              {items.length} {items.length === 1 ? 'record' : 'records'}
            </span>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search…"
              aria-label={`Search ${title || 'records'}`}
              className="input sm:w-64 pl-9 rounded-full bg-surface shadow-card"
            />
          </div>
          {canE && (
            <button onClick={openAdd} className="btn btn-primary">
              <Icon name="plus" size={18} />
              {addLabel ? `New ${addLabel}` : 'New'}
            </button>
          )}
        </div>
      </div>

      {summary && items && items.length > 0 && summary(items)}

      {/* Body */}
      {!items ? (
        view === 'cards' ? (
          <div className={`grid ${cardGrid} gap-4`}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="card p-4 space-y-3">
                <Skeleton className="h-28 w-full rounded-md" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="card p-4 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-4 w-1/5 hidden sm:block" />
                <Skeleton className="h-4 w-1/6 hidden md:block" />
                <Skeleton className="h-4 w-16 ml-auto" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            ))}
          </div>
        )
      ) : shown.length === 0 ? (
        <div className="card">
          {q ? (
            <Empty
              icon="search"
              title="No matches"
              message={`Nothing matches “${q}”. Try a different search term.`}
            />
          ) : (
            <Empty
              title="No records yet"
              message={canE ? `Get started by adding your first ${addLabel || 'record'}.` : 'Nothing has been added here yet.'}
              action={
                canE && emptyAction !== false ? (
                  <button onClick={openAdd} className="btn btn-primary mt-1">
                    <Icon name="plus" size={18} />
                    {addLabel ? `New ${addLabel}` : 'New'}
                  </button>
                ) : null
              }
            />
          )}
        </div>
      ) : view === 'cards' ? (
        <div className={`grid ${cardGrid} gap-4`}>
          {shown.map((item) => {
            const inner = cardRender ? cardRender(item, { Badge, StageBadge, Progress, Icon }) : null;
            const body = linkTo ? <Link href={linkTo(item)} className="block h-full rounded-lg">{inner}</Link> : inner;
            return (
              <div key={item._id} className="group/card relative h-full">
                {body}
                {(canE || rowActions) && (
                  <div className="absolute top-2.5 right-2.5 flex gap-1 md:opacity-0 pointer-coarse:opacity-100 group-hover/card:opacity-100 focus-within:opacity-100 transition-opacity">
                    {rowActions && rowActions(item)}
                    {canE && (<>
                    <button
                      onClick={() => openEdit(item)}
                      aria-label="Edit"
                      title="Edit"
                      className="h-10 w-10 md:h-9 md:w-9 inline-flex items-center justify-center rounded-full bg-surface/95 cursor-pointer backdrop-blur border border-line text-secondary hover:text-primary-800 hover:border-primary-400 transition-colors shadow-dropdown"
                    >
                      <Icon name="pencil" size={16} />
                    </button>
                    <button
                      onClick={() => remove(item)}
                      aria-label="Delete"
                      title="Delete"
                      className="h-10 w-10 md:h-9 md:w-9 inline-flex items-center justify-center rounded-full bg-surface/95 cursor-pointer backdrop-blur border border-line text-secondary hover:text-danger hover:border-danger/40 transition-colors shadow-dropdown"
                    >
                      <Icon name="trash" size={16} />
                    </button>
                    </>)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className={`w-full table-pin ${canE || rowActions ? 'table-actions' : ''}`} style={{ minWidth: Math.max(680, (columns.length + 1) * 100) }}>
              <thead className="bg-bg-inner/95 backdrop-blur border-b border-line sticky top-0 z-10">
                <tr>
                  {columns.map((c) => <th key={c.key} scope="col" className={`th ${isRight(c) ? 'text-right' : ''}`}>{c.label}</th>)}
                  {(canE || rowActions) && <th scope="col" className="th text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {shown.map((item) => {
                  const nameCell = renderCell(item, columns[0]);
                  const firstCell = linkTo
                    ? <Link href={linkTo(item)} className="font-semibold text-primary-800 hover:text-primary-700 hover:underline underline-offset-2">{nameCell}</Link>
                    : <span className="font-semibold text-ink">{nameCell}</span>;
                  return (
                    <tr key={item._id} className="hover:bg-primary-100/50 transition-colors">
                      <td className="td">
                        {rowIcon || rowImage ? (
                          <div className="flex items-center gap-3">
                            {rowImage?.(item) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={rowImage(item)} alt="" className="w-9 h-9 rounded-full shrink-0" />
                            ) : (
                              <span className="w-9 h-9 rounded-md icon-tile flex items-center justify-center shrink-0">
                                <Icon name={rowIcon?.(item) || 'package'} size={20} />
                              </span>
                            )}
                            {firstCell}
                          </div>
                        ) : firstCell}
                      </td>
                      {columns.slice(1).map((c) => (
                        <td key={c.key} className={`td ${isRight(c) ? 'text-right tabular-nums' : ''}`}>{renderCell(item, c)}</td>
                      ))}
                      {(canE || rowActions) && (
                        <td className="td text-right whitespace-nowrap">
                          {rowActions && rowActions(item)}
                          {canE && (<>
                          <button
                            onClick={() => openEdit(item)}
                            aria-label="Edit"
                            title="Edit"
                            className="icon-btn hover:text-primary-800"
                          >
                            <Icon name="pencil" size={16} />
                          </button>
                          <button
                            onClick={() => remove(item)}
                            aria-label="Delete"
                            title="Delete"
                            className="icon-btn hover:text-danger"
                          >
                            <Icon name="trash" size={16} />
                          </button>
                          </>)}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-line-soft bg-bg-inner rounded-b-[20px] text-xs text-muted flex items-center justify-between">
            <span>Showing {shown.length} of {items.length} records</span>
            {q && shown.length !== items.length && (
              <span className="text-secondary">filtered by “{q}”</span>
            )}
          </div>
        </div>
      )}

      {formOpen && (
        <RecordForm
          entity={entity}
          fields={fields}
          options={options}
          record={editing}
          title={editing ? `Edit ${addLabel || 'record'}` : `New ${addLabel || 'record'}`}
          onClose={() => setFormOpen(false)}
          onSaved={() => { setFormOpen(false); load(); }}
        />
      )}
    </div>
  );
}

// Figures line up on the right, under a right-aligned heading.
const isRight = (c) => c.type === 'money' || c.align === 'right';
