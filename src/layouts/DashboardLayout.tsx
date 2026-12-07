import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronsLeft, ChevronsRight, ExternalLink, LogOut, Menu, Search, User as UserIcon, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, SheetContent } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/misc';
import { env } from '@/config/env';
import { ROLE_LABELS } from '@/config/permissions';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import { cn } from '@/utils/cn';
import { formatRelative } from '@/utils/format';
import { DevModeBanner } from './DevModeBanner';
import type { NavGroup } from './navigation';

interface Props { nav: NavGroup[]; portalLabel: string; profilePath?: string; showSearch?: boolean }

function SidebarNav({ nav, collapsed, onNavigate }: { nav: NavGroup[]; collapsed?: boolean; onNavigate?: () => void }) {
  const { can } = useAuth();
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main">
      {nav.map((g, gi) => {
        const items = g.items.filter((i) => !i.permission || can(i.permission));
        if (!items.length) return null;
        return (
          <div key={gi}>
            {g.label && !collapsed && <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-navy-300 uppercase">{g.label}</p>}
            <ul className="space-y-0.5">
              {items.map((i) => (
                <li key={i.to}>
                  <NavLink
                    to={i.to}
                    end={i.end}
                    onClick={onNavigate}
                    title={collapsed ? i.label : undefined}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      collapsed && 'justify-center px-0',
                      isActive ? 'bg-white/10 text-white shadow-[inset_3px_0_0_var(--color-brand-600)]' : 'text-navy-100 hover:bg-white/5 hover:text-white',
                    )}
                  >
                    <i.icon className="size-[18px] shrink-0" aria-hidden />
                    {!collapsed && <span className="truncate">{i.label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 250);
  const navigate = useNavigate();
  const { data, isFetching } = useQuery({ queryKey: ['search', dq], queryFn: () => api.reports.search(dq), enabled: dq.trim().length >= 2 });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex h-10 w-full max-w-md cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-muted hover:border-navy-300">
        <Search className="size-4" /> <span className="flex-1 truncate text-left">Search properties, bookings, leads…</span>
        <kbd className="hidden rounded border border-line bg-white px-1.5 text-[10px] font-semibold sm:inline">Ctrl K</kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg" className="sm:top-24 sm:translate-y-0">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <div className="relative mr-8">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type at least 2 characters…" className="pl-9" aria-label="Search" />
          </div>
          <ul className="mt-3 max-h-[50vh] divide-y divide-line overflow-y-auto">
            {isFetching && <li className="py-3 text-sm text-muted">Searching…</li>}
            {!isFetching && dq.length >= 2 && !data?.length && <li className="py-3 text-sm text-muted">No results for “{dq}”.</li>}
            {data?.map((r) => (
              <li key={`${r.type}-${r.id}`}>
                <button type="button" className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left hover:bg-navy-50/60" onClick={() => { setOpen(false); setQ(''); navigate(r.link); }}>
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold text-navy-900">{r.title}</span><span className="block truncate text-xs text-muted">{r.subtitle}</span></span>
                  <span className="shrink-0 rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-700 capitalize">{r.type}</span>
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Notifications() {
  const navigate = useNavigate();
  const { data = [] } = useQuery({ queryKey: qk.notifications, queryFn: () => api.notifications.list(), refetchInterval: 60_000 });
  const unread = data.filter((n) => !n.read).length;
  const markAll = useAction(() => api.notifications.markAllRead(), { invalidate: [qk.notifications] });
  const markOne = useAction((id: string) => api.notifications.markRead(id), { invalidate: [qk.notifications] });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`} className="relative">
          <Bell className="size-5" />
          {unread > 0 && <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(92vw,22rem)] p-0">
        <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
          <span className="text-sm font-semibold">Notifications</span>
          {unread > 0 && <button type="button" className="cursor-pointer text-xs font-semibold text-brand-700 hover:underline" onClick={() => markAll.mutate(undefined)}>Mark all read</button>}
        </div>
        <div className="max-h-96 overflow-y-auto p-1">
          {!data.length && <p className="px-3 py-6 text-center text-sm text-muted">You're all caught up.</p>}
          {data.map((n) => (
            <DropdownMenuItem key={n.id} className="items-start" onSelect={() => { if (!n.read) markOne.mutate(n.id); if (n.link) navigate(n.link); }}>
              <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-600')} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-navy-900">{n.title}</span>
                <span className="block text-xs text-muted">{n.body}</span>
                <span className="block text-[11px] text-muted/80">{formatRelative(n.at)}</span>
              </span>
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DashboardLayout({ nav, portalLabel, profilePath, showSearch }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  const sidebarHeader = (isCollapsed?: boolean) => (
    <div className={cn('flex h-16 items-center border-b border-white/10 px-5', isCollapsed && 'justify-center px-0')}>
      <Link to="/" aria-label="Hostella home" className="text-[15px]">{isCollapsed ? <span className="text-xl font-extrabold text-brand-500">H</span> : <Logo variant="light" compact />}</Link>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      {env.useMocks && <DevModeBanner />}
      <div className="flex flex-1">
        <aside className={cn('brand-pattern sticky top-0 hidden h-dvh shrink-0 flex-col transition-[width] lg:flex', collapsed ? 'w-[72px]' : 'w-64')}>
          {sidebarHeader(collapsed)}
          {!collapsed && <p className="px-5 pt-4 text-[11px] font-bold tracking-[0.2em] text-brand-400 uppercase">{portalLabel}</p>}
          <SidebarNav nav={nav} collapsed={collapsed} />
          <button type="button" onClick={() => setCollapsed((c) => !c)} className="m-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-navy-100 hover:bg-white/5" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" /> Collapse</>}
          </button>
        </aside>

        <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent className="brand-pattern">
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <div className="flex items-center justify-between pr-3">{sidebarHeader()}<DialogPrimitive.Close className="cursor-pointer rounded-lg p-2 text-white hover:bg-white/10" aria-label="Close menu"><X className="size-5" /></DialogPrimitive.Close></div>
            <p className="px-5 pt-4 text-[11px] font-bold tracking-[0.2em] text-brand-400 uppercase">{portalLabel}</p>
            <SidebarNav nav={nav} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </DialogPrimitive.Root>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu className="size-5" /></Button>
            <div className="min-w-0 flex-1">{showSearch ? <GlobalSearch /> : <span className="text-sm font-semibold text-navy-900 lg:hidden">{portalLabel}</span>}</div>
            <Notifications />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="flex cursor-pointer items-center gap-2 rounded-xl p-1 pr-2 hover:bg-navy-50" aria-label="Account menu">
                  <Avatar name={user?.name ?? '?'} />
                  <span className="hidden text-left md:block">
                    <span className="block max-w-36 truncate text-sm font-semibold text-navy-900">{user?.name}</span>
                    <span className="block text-xs text-muted">{user && ROLE_LABELS[user.role]}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel className="truncate">{user?.email}</DropdownMenuLabel>
                {profilePath && <DropdownMenuItem onSelect={() => navigate(profilePath)}><UserIcon /> Profile</DropdownMenuItem>}
                <DropdownMenuItem onSelect={() => navigate('/')}><ExternalLink /> Public website</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={async () => { await logout(); navigate('/login'); }}><LogOut /> Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl animate-fade-in">
              <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
