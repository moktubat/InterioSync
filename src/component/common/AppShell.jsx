'use client';

import { createContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MODULES, canView } from '@/constants/permissions';
import { ROLE_LIST } from '@/constants/roles';
import { ROLE_ICONS } from '@/constants/icon-map';
import Icon from '@/ui/Icon';
import { ProfileDialog, ChangePasswordDialog } from './forms/AccountDialogs';

export const UserContext = createContext(null);

// Sidebar navigation groups — sections make 14 modules scannable.
const NAV_GROUPS = [
  {
    label: 'Overview',
    keys: ['dashboard', 'messages'],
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

function SidebarContent({ user, pathname, onNavigate }) {
  const roleInfo = ROLE_LIST.find((r) => r.id === user.role);
  // Messages is available to every signed-in role — who can message whom is
  // enforced inside the messaging API by role, not by module permissions.
  const nav = MODULES.filter((m) => m.key === 'dashboard' || m.key === 'messages' || canView(user.role, m.key));

  return (
    <div className="flex flex-col h-full w-full">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-line shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.svg" alt="" className="w-8 h-8" />
        <div className="min-w-0">
          <div className="font-bold text-ink text-base leading-5 tracking-tight truncate">InterioSync</div>
          <div className="text-xs text-muted leading-tight">Interior Studio OS</div>
        </div>
      </div>

      {/* Grouped navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const items = group.keys
            .map((k) => nav.find((m) => m.key === k))
            .filter(Boolean);
          if (items.length === 0) return null;
          return (
            <div key={group.label} className="mb-3 space-y-0.5">
              <div className="text-xs font-semibold text-muted px-3 pt-1.5 pb-1">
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
                    {active && <span className="absolute left-1 top-1/2 -translate-y-1/2 h-4 w-1 rounded-full bg-accent" aria-hidden="true" />}
                    <Icon name={m.icon} size={20} className={active ? 'text-primary-800' : 'text-muted'} />
                    <span className="truncate">{m.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User card */}
      <div className="p-3 border-t border-line shrink-0">
        <div className="flex items-center gap-2.5 rounded-md p-1.5 hover:bg-bg-hover transition-colors">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={user.avatar || '/images/av-1.png'} alt="" className="w-8 h-8 rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-ink truncate leading-5">{user.name}</div>
            <div className="text-xs text-muted truncate">{roleInfo?.name}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AppShell({ user, mode, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(user);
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
      <div className="flex h-dvh overflow-hidden bg-bg-main">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex w-sidebar shrink-0 bg-surface border-r border-line">
          <SidebarContent user={currentUser} pathname={pathname} />
        </aside>

        {/* Mobile drawer */}
        {navOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={() => setNavOpen(false)} />
            <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-surface shadow-overlay">
              <SidebarContent user={currentUser} pathname={pathname} onNavigate={() => setNavOpen(false)} />
            </aside>
          </div>
        )}

        {/* Right column */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Topbar */}
          <header className="h-16 shrink-0 bg-surface border-b border-line flex items-center gap-3 px-4 md:px-6">
            <button
              className="icon-btn md:hidden -ml-2"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
              aria-expanded={navOpen}
            >
              <Icon name="menu" size={20} />
            </button>

            {activeModule && (
              <span className="hidden sm:flex w-8 h-8 rounded-md icon-tile items-center justify-center">
                <Icon name={activeModule.icon} size={18} />
              </span>
            )}
            <h1 className="text-md font-semibold text-ink truncate">{title}</h1>

            <div className="ml-auto flex items-center gap-2">
              {/* Backend mode indicator */}
              {mode === 'memory' ? (
                <span className="badge bg-warning-soft text-warning hidden sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  Demo mode
                </span>
              ) : (
                <span className="badge bg-success-soft text-success hidden sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  MongoDB connected
                </span>
              )}

              {/* User menu */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-md p-1 pr-2 hover:bg-bg-hover transition-colors"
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
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium text-ink hover:bg-bg-hover transition-colors"
                      >
                        <Icon name="id-card" size={18} className="text-muted" />
                        Profile settings
                      </button>
                      <button
                        onClick={() => { setMenuOpen(false); setPasswordOpen(true); }}
                        role="menuitem"
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium text-ink hover:bg-bg-hover transition-colors"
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
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium text-danger hover:bg-danger-soft transition-colors"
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
            <div className="p-4 md:p-6">{children}</div>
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
