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
 * Long lists paginate client-side at 25 records per page (Round 5);
 * search always runs across the full dataset and resets to page 1.
 */
const PAGE_SIZE = 25;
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
  linkTo, // (item) => href · makes card/first column a link
  emptyAction,
  rowActions, // (item) => extra icon actions (print, create login, …)
  summary, // (items) => optional chart/summary block above the list
}) {
  const user = useContext(UserContext);
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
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

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = shown.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(shown.length, safePage * PAGE_SIZE);

  // Clamp the page when the dataset shrinks (delete / filter).
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  function pageNumbers() {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const windowPages = [1, safePage - 1, safePage, safePage + 1, totalPages]
      .filter((n, i, arr) => n >= 1 && n <= totalPages && arr.indexOf(n) === i)
      .sort((a, b) => a - b);
    const out = [];
    windowPages.forEach((n, i) => {
      if (i > 0 && n - windowPages[i - 1] > 1) out.push('…');
      out.push(n);
    });
    return out;
  }

  const pagination = (
    <div className="px-4 py-3 border-t border-line-soft bg-bg-inner text-xs text-muted flex flex-wrap items-center gap-3">
      <span aria-live="polite">
        Showing <span className="font-semibold text-secondary tabular-nums">{rangeStart}–{rangeEnd}</span> of{' '}
        <span className="font-semibold text-secondary tabular-nums">{shown.length}</span> records
        {q && shown.length !== (items || []).length && (
          <span className="text-secondary"> · filtered by “{q}”</span>
        )}
      </span>
      {totalPages > 1 && (
        <nav className="ml-auto flex items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            onClick={() => setPage((v) => Math.max(1, v - 1))}
            disabled={safePage === 1}
            aria-label="Previous page"
            className="btn btn-secondary btn-sm px-2.5 disabled:opacity-40"
          >
            <Icon name="arrow-left" size={14} /> Prev
          </button>
          {pageNumbers().map((n, i) =>
            n === '…' ? (
              <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                aria-label={`Page ${n}`}
                aria-current={n === safePage ? 'page' : undefined}
                className={`h-8 min-w-8 px-2 rounded-md text-xs font-semibold tabular-nums cursor-pointer transition-colors duration-500 ${
                  n === safePage
                    ? 'bg-primary-800 text-white hover:bg-primary-700'
                    : 'text-secondary hover:bg-bg-hover hover:text-ink'
                }`}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => setPage((v) => Math.min(totalPages, v + 1))}
            disabled={safePage === totalPages}
            aria-label="Next page"
            className="btn btn-secondary btn-sm px-2.5 disabled:opacity-40"
          >
            Next <Icon name="arrow-right" size={14} />
          </button>
        </nav>
      )}
    </div>
  );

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

  /*
   * CSV export (Round 8): downloads the currently filtered rows (all
   * pages, not just the visible 25) using the visible columns.
   * Option columns export their label, computed columns may provide
   * exportValue, and a UTF-8 BOM keeps Bengali text and the taka
   * sign correct in Excel. Only rows the API already returned for
   * this role are exported, so permissions and client scoping hold.
   */
  function exportCsv() {
    const cell = (item, col) => {
      let v;
      if (col.exportValue) v = col.exportValue(item);
      else if (col.optionEntity) {
        const found = (options[col.optionEntity] || []).find((o) => o.value === item[col.key]);
        v = found ? tidy(found.label) : item[col.key];
      } else v = item[col.key];
      if (v == null) return '';
      let text = String(v);
      // Neutralise spreadsheet formula injection from record text.
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    // Card-view pages pass no table columns; their form fields are
    // the record shape, so export those instead.
    const exportCols = columns.length ? columns : fields.filter((f) => f.key);
    const lines = [
      exportCols.map((c) => `"${String(c.label || c.key).replace(/"/g, '""')}"`).join(','),
      ...shown.map((item) => exportCols.map((c) => cell(item, c)).join(',')),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interiosync-${entity}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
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
    if (col.type === 'money') return <span className="tabular-nums text-ink whitespace-nowrap">{fmtMoney(v)}</span>;
    if (col.type === 'date') return <span className="whitespace-nowrap">{fmtDate(v)}</span>;
    if (col.type === 'option') {
      const found = (options[col.optionEntity] || []).find((o) => o.value === v);
      const label = found ? tidy(found.label) : v || '-';
      return <span className="block truncate max-w-[160px]" title={String(label).length > 22 ? String(label) : undefined}>{label}</span>;
    }
    if (v == null || v === '') return <span className="text-disabled">-</span>;
    const text = tidy(String(v));
    return (
      <span className="block truncate max-w-[220px]" title={text.length > 34 ? text : undefined}>
        {text}
      </span>
    );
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
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Search…"
              aria-label={`Search ${title || 'records'}`}
              className="input sm:w-64 pl-9 pr-9 bg-surface"
            />
            {q && (
              <button
                type="button"
                onClick={() => { setQ(''); setPage(1); }}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 icon-btn h-7 w-7"
              >
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!items || shown.length === 0}
            className="btn btn-secondary disabled:opacity-50"
            title="Download the filtered records as a CSV file"
          >
            <Icon name="download" size={16} />
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </button>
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
        <div>
        <div key={`${safePage}-${q}`} className={`grid ${cardGrid} gap-4 fade-swap`}>
          {paged.map((item) => {
            const inner = cardRender ? cardRender(item, { Badge, StageBadge, Progress, Icon }) : null;
            const body = linkTo ? <Link href={linkTo(item)} className="block h-full rounded-lg">{inner}</Link> : inner;
            return (
              <div key={item._id} className="group/card relative h-full">
                {body}
                {(canE || rowActions) && (
                  <div className="absolute top-2.5 right-2.5 flex gap-1 md:opacity-0 pointer-coarse:opacity-100 group-hover/card:opacity-100 focus-within:opacity-100 transition-opacity duration-500">
                    {rowActions && rowActions(item)}
                    {canE && (<>
                    <button
                      onClick={() => openEdit(item)}
                      aria-label="Edit"
                      title="Edit"
                      className="h-10 w-10 md:h-9 md:w-9 inline-flex items-center justify-center rounded-md bg-surface/95 cursor-pointer backdrop-blur border border-line text-secondary hover:text-primary-800 hover:border-primary-400 transition-colors duration-500 shadow-dropdown"
                    >
                      <Icon name="pencil" size={16} />
                    </button>
                    <button
                      onClick={() => remove(item)}
                      aria-label="Delete"
                      title="Delete"
                      className="h-10 w-10 md:h-9 md:w-9 inline-flex items-center justify-center rounded-md bg-surface/95 cursor-pointer backdrop-blur border border-line text-secondary hover:text-danger hover:border-danger/40 transition-colors duration-500 shadow-dropdown"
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
        <div className="card mt-4 overflow-hidden">{pagination}</div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table
              className={`w-full table-pin ${canE || rowActions ? 'table-actions' : ''}`}
              style={{
                tableLayout: 'fixed',
                minWidth: columns.reduce((sum, c) => sum + columnWidth(c), 0) + (canE || rowActions ? 64 : 0),
              }}
            >
              <colgroup>
                {columns.map((c) => <col key={c.key} style={{ width: columnWidth(c) }} />)}
                {(canE || rowActions) && <col style={{ width: 64 }} />}
              </colgroup>
              <thead className="bg-bg-inner border-b border-line sticky top-0 z-10">
                <tr>
                  {columns.map((c) => <th key={c.key} scope="col" className={`th ${isRight(c) ? 'text-right' : ''}`}>{c.label}</th>)}
                  {(canE || rowActions) && <th scope="col" className="th text-right">Actions</th>}
                </tr>
              </thead>
              <tbody key={`${safePage}-${q}`} className="divide-y divide-line-soft fade-swap">
                {paged.map((item) => {
                  const nameCell = renderCell(item, columns[0]);
                  const firstCell = linkTo
                    ? <Link href={linkTo(item)} className="font-medium text-primary-800 hover:text-primary-700 hover:underline underline-offset-2">{nameCell}</Link>
                    : <span className="font-medium text-ink">{nameCell}</span>;
                  return (
                    <tr key={item._id} className="hover:bg-bg-hover transition-colors duration-500">
                      <td className="td">
                        {rowIcon || rowImage ? (
                          <div className="flex items-center gap-2 min-w-0">
                            {rowImage?.(item) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={rowImage(item)} alt="" className="w-8 h-8 rounded-full shrink-0" />
                            ) : (
                              <span className="w-8 h-8 rounded-md icon-tile flex items-center justify-center shrink-0">
                                <Icon name={rowIcon?.(item) || 'package'} size={20} />
                              </span>
                            )}
                            <span className="min-w-0 flex-1 truncate">{firstCell}</span>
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
          {pagination}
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

/*
 * Compact column widths (Round 6): ID / name / type columns give up
 * space first so money, status and due columns stay visible on small
 * laptops instead of scrolling off the right edge.
 */
function columnWidth(c) {
  if (c.width) return c.width;
  const key = String(c.key || '').toLowerCase();
  if (['number', 'code'].includes(key)) return 138;
  if (key === 'project') return 128;
  if (['client', 'vendor', 'signedby', 'author', 'designer', 'manager'].includes(key)) return 104;
  if (['type', 'category', 'unit', 'status', 'stage', 'priority'].includes(key)) return 82;
  if (c.type === 'money' || ['amount', 'paid', 'balance', 'rate', 'budget', 'spent'].includes(key)) return 94;
  if (c.type === 'date' || key.includes('date') || key === 'expected') return 90;
  if (key === 'phone') return 118;
  if (key === 'email') return 150;
  if (['qty', 'quantity', 'workers', 'rating'].includes(key)) return 64;
  if (['item', 'items', 'title', 'name', 'summary', 'checklist', 'location'].includes(key)) return 164;
  return 118;
}
