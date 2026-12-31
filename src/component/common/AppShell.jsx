'use client';

import { createContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MODULES, canView } from '@/constants/permissions';
import { ROLE_LIST } from '@/constants/roles';
import { ROLE_ICONS } from '@/constants/icon-map';
import Icon from '@/ui/Icon';
import Logo from '@/ui/Logo';
import { ProfileDialog, ChangePasswordDialog } from './forms/AccountDialogs';
import Empty from '@/ui/Empty';
import { fmtDate } from '@/utils/format';

export const UserContext = createContext(null);

// Sidebar navigation groups — sections make 14 modules scannable.
const NAV_GROUPS = [
  {
    label: 'Overview',
    keys: ['dashboard', 'tasks', 'messages', 'calendar'],
  },
  {
    label: 'Sales & Design',
    keys: ['projects', 'proposals', 'designs'],
  },
  {
    label: 'Delivery',
    keys: ['boq', 'procurement', 'construction', 'handover', 'service'],
  },
  {
    label: 'Business',
    keys: ['finance', 'clients', 'vendors', 'team', 'resources'],
  },
];

function SidebarContent({ user, pathname, onNavigate, openTaskCount = 0 }) {
  const roleInfo = ROLE_LIST.find((r) => r.id === user.role);
  // Messages + Calendar are available to every STAFF role — who can
  // message whom is enforced inside the messaging API by role, not by
  // module permissions. The client role gets neither: only the modules
  // in its permission matrix (dashboard/projects/designs/finance/handover).
  const nav = user.role === 'client'
    ? MODULES.filter((m) => canView(user.role, m.key))
    : MODULES.filter((m) => ['dashboard', 'messages', 'calendar'].includes(m.key) || canView(user.role, m.key));

  return (
    <div className="flex flex-col h-full w-full">
      {/* Brand */}
      <div className="flex items-center px-5 h-[72px] shrink-0">
        <Logo size={40} sub="Studio workspace" />
        <span className="ml-auto badge bg-accent text-on-accent shrink-0">Pro</span>
      </div>

      {/* Grouped navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-2" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const items = group.keys
            .map((k) => nav.find((m) => m.key === k))
            .filter(Boolean);
          if (items.length === 0) return null;
          return (
            <div key={group.label} className="mb-3 space-y-0.5">
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted px-3.5 pt-2 pb-1.5">
                {group.label}
              </div>
              {items.map((m) => {
                const active = pathname === m.path || pathname.startsWith(m.path + '/');
                return (
                  <Link
                    key={m.key}
                    href={m.path}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`nav-item ${active ? 'nav-item-active' : ''}`}
                  >
                    <Icon name={m.icon} size={20} className={active ? 'text-accent' : 'text-muted'} />
                    <span className="truncate">{m.label}</span>
                    {m.key === 'tasks' && openTaskCount > 0 && (
                      <span
                        className="ml-auto min-w-5 h-5 px-1 rounded-full bg-accent text-on-accent text-xs font-semibold inline-flex items-center justify-center shrink-0"
                        aria-label={`${openTaskCount} open tasks assigned to you`}
                      >
                        {openTaskCount > 99 ? '99+' : openTaskCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User card */}
      <div className="p-3.5 shrink-0">
        <div className="pattern-dark flex items-center gap-2.5 rounded-[20px] p-3 text-white shadow-dropdown">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={user.avatar || '/images/av-1.png'} alt="" className="w-10 h-10 rounded-full ring-2 ring-accent/70" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate leading-5">{user.name}</div>
            <div className="text-xs text-white/65 truncate">{roleInfo?.name}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/*
 * Notification centre (Feature A): bell + unread badge in the topbar,
 * dropdown panel in the same pattern as the user menu, 30 s polling
 * while the tab is visible. Computed overdue reminders arrive flagged
 * `computed` and render without a read action.
 */
function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const bellRef = useRef(null);

  async function load() {
    try {
      const res = await fetch('/api/notifications');
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items || []);
      setUnread(data.unread || 0);
    } catch { /* transient — next poll retries */ }
  }

  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function markRead(ids) {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ids ? { ids } : { all: true }),
      });
    } catch { /* badge refreshes on next poll */ }
    load();
  }

  function openItem(n) {
    setOpen(false);
    if (!n.computed && !n.readAt) markRead([n._id]);
    if (n.link) router.push(n.link);
  }

  return (
    <div className="relative" ref={bellRef}>
      <button
        onClick={() => { setOpen((v) => !v); if (!open) load(); }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="icon-btn relative border border-line bg-surface"
      >
        <Icon name="bell" size={20} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-accent text-on-accent text-xs font-semibold inline-flex items-center justify-center">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+8px)] w-80 max-w-[calc(100vw-2rem)] card shadow-overlay! py-1.5 z-50">
          <div className="px-3.5 py-2.5 border-b border-line-soft flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Notifications</span>
            {unread > 0 && (
              <span className="badge bg-accent text-on-accent">{unread} unread</span>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <Empty icon="bell" title="All caught up" message="New messages, tasks and reminders will appear here." />
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  onClick={() => openItem(n)}
                  className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-bg-hover transition-colors cursor-pointer"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${n.readAt ? 'bg-transparent' : 'bg-accent'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm truncate ${n.readAt ? 'font-medium text-secondary' : 'font-semibold text-ink'}`}>
                      {n.title}
                    </span>
                    {n.body && <span className="block text-xs text-muted truncate mt-0.5">{n.body}</span>}
                    <span className="block text-[11px] text-muted mt-0.5">
                      {fmtDate(n.at)}{n.computed ? ' · reminder' : ''}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
          {items.some((n) => !n.computed && !n.readAt) && (
            <div className="border-t border-line-soft px-3.5 py-2">
              <button
                onClick={() => markRead(null)}
                className="text-sm font-semibold text-primary-800 hover:text-primary-700"
              >
                Mark all read
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AppShell({ user, mode, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(user);
  const [openTaskCount, setOpenTaskCount] = useState(0);
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const menuRef = useRef(null);
  const roleInfo = ROLE_LIST.find((r) => r.id === currentUser.role);
  const activeModule = [...MODULES].reverse().find((m) => pathname.startsWith(m.path));
  const title = activeModule ? activeModule.label : 'InterioSync';

  // Close the user menu on outside click / Escape
  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Close the mobile drawer on Escape
  useEffect(() => {
    if (!navOpen) return;
    function onKey(e) {
      if (e.key === 'Escape') setNavOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  // Close drawer on route change
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  // Keep the shell identity in sync with the server session. After a
  // logout → login as a different user, the client-side router cache may
  // briefly re-serve the previous session's layout payload; when a fresh
  // payload arrives (router.refresh below), update the shell immediately.
  useEffect(() => {
    if (user) setCurrentUser(user);
  }, [user]);

  // Open-task badge on the Tasks nav item. No extra polling: refresh on
  // mount, route change, tab refocus, and when a page reports a task
  // change via the 'interiosync:tasks-changed' window event.
  useEffect(() => {
    if (!currentUser || currentUser.role === 'client' || !canView(currentUser.role, 'tasks')) {
      setOpenTaskCount(0);
      return undefined;
    }
    let cancelled = false;
    async function loadCount() {
      try {
        const res = await fetch(`/api/tasks?assignee=${currentUser._id}`);
        if (!res.ok) return;
        const items = await res.json();
        if (!cancelled && Array.isArray(items)) {
          setOpenTaskCount(items.filter((t) => t.status !== 'done').length);
        }
      } catch { /* badge refreshes on next trigger */ }
    }
    loadCount();
    const onVisible = () => { if (!document.hidden) loadCount(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', loadCount);
    window.addEventListener('interiosync:tasks-changed', loadCount);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', loadCount);
      window.removeEventListener('interiosync:tasks-changed', loadCount);
    };
  }, [currentUser, pathname]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    // replace() avoids a stale back-button entry, and refresh() refetches
    // /login with empty cookies while wiping the client router cache —
    // otherwise the cached /dashboard payload (with the old user) is
    // re-served on the next login without a full browser reload.
    router.replace('/login');
    router.refresh();
  }

  return (
    <UserContext.Provider value={currentUser}>
      <div className="flex h-dvh overflow-hidden bg-bg-main pattern-soft">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex w-sidebar shrink-0 bg-surface/90 backdrop-blur border-r border-line">
          <SidebarContent user={currentUser} pathname={pathname} openTaskCount={openTaskCount} />
        </aside>

        {/* Mobile drawer */}
        {navOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={() => setNavOpen(false)} />
            <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-surface shadow-overlay">
              <SidebarContent user={currentUser} pathname={pathname} onNavigate={() => setNavOpen(false)} openTaskCount={openTaskCount} />
            </aside>
          </div>
        )}

        {/* Right column */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Topbar */}
          <header className="h-[72px] shrink-0 bg-surface/85 backdrop-blur border-b border-line flex items-center gap-3 px-4 md:px-6">
            <button
              className="icon-btn md:hidden -ml-2"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
              aria-expanded={navOpen}
            >
              <Icon name="menu" size={20} />
            </button>

            {activeModule && (
              <span className="hidden sm:flex w-10 h-10 rounded-full bg-primary-100 text-primary-800 items-center justify-center shrink-0">
                <Icon name={activeModule.icon} size={18} />
              </span>
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted leading-4">InterioSync</div>
              <h1 className="text-md font-bold text-ink truncate leading-5">{title}</h1>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {/* Only warn when data is NOT being saved. A healthy backend
                  needs no badge — infrastructure status is not product UI. */}
              {mode === 'memory' && (
                <span className="badge bg-warning-soft text-warning hidden sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  Demo mode
                </span>
              )}

              <NotificationBell />

              {/* User menu */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-full border border-line bg-surface p-1 pr-3 hover:bg-bg-hover hover:-translate-y-px active:scale-[0.98] transition-all"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={currentUser.avatar || '/images/av-1.png'} alt="" className="w-8 h-8 rounded-full" />
                  <span className="hidden lg:block text-sm font-semibold text-ink max-w-[120px] truncate">
                    {currentUser.name.split(' ')[0]}
                  </span>
                  <Icon name="chevron-down" size={16} className="text-muted" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+8px)] w-64 card shadow-overlay! py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2.5 border-b border-line-soft">
                      <div className="text-sm font-semibold text-ink truncate">{currentUser.name}</div>
                      <div className="text-xs text-secondary truncate mt-0.5">{currentUser.email}</div>
                      <span className="badge bg-primary-100 text-primary-800 mt-2">
                        <Icon name={ROLE_ICONS[currentUser.role]} size={14} />
                        {roleInfo?.name}
                      </span>
                    </div>
                    <div className="px-1.5 py-1.5">
                      <button
                        onClick={() => { setMenuOpen(false); setProfileOpen(true); }}
                        role="menuitem"
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-ink hover:bg-bg-hover transition-colors"
                      >
                        <Icon name="id-card" size={18} className="text-muted" />
                        Profile settings
                      </button>
                      <button
                        onClick={() => { setMenuOpen(false); setPasswordOpen(true); }}
                        role="menuitem"
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-ink hover:bg-bg-hover transition-colors"
                      >
                        <Icon name="lock" size={18} className="text-muted" />
                        Change password
                      </button>
                      <div className="flex items-start gap-2 px-2.5 py-2 rounded-md text-sm text-secondary">
                        <Icon name="help" size={18} className="text-muted mt-0.5" />
                        <span className="text-xs leading-4">{roleInfo?.desc}</span>
                      </div>
                      <button
                        onClick={logout}
                        role="menuitem"
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-danger hover:bg-danger-soft transition-colors"
                      >
                        <Icon name="log-out" size={18} />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page — full width on every screen size */}
          <main className="flex-1 overflow-y-auto">
            <div className="p-4 md:p-6 xl:p-7 max-w-[1600px] mx-auto w-full">{children}</div>
          </main>
        </div>
      </div>

      {profileOpen && (
        <ProfileDialog
          user={currentUser}
          onClose={() => setProfileOpen(false)}
          onSaved={(u) => { setCurrentUser((prev) => ({ ...prev, ...u })); setProfileOpen(false); }}
        />
      )}
      {passwordOpen && (
        <ChangePasswordDialog onClose={() => setPasswordOpen(false)} />
      )}
    </UserContext.Provider>
  );
}
