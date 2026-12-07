import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Mail, Menu, Phone, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { SheetContent } from '@/components/ui/dialog';
import { env } from '@/config/env';
import { homePathFor } from '@/config/permissions';
import { useAuth } from '@/features/auth/AuthProvider';
import { cn } from '@/utils/cn';
import { DevModeBanner } from './DevModeBanner';

const LINKS = [
  { to: '/spaces', label: 'Explore Spaces' },
  { to: '/about', label: 'About Hostella' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [location.pathname]);
  const isHome = location.pathname === '/';

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      {env.useMocks && <DevModeBanner />}
      <header className={cn('sticky top-0 z-40 border-b', isHome ? 'border-white/10 bg-navy-900/95 text-white backdrop-blur' : 'border-line bg-white/95 backdrop-blur')}>
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" className="text-[15px]" aria-label="Hostella home"><Logo variant={isHome ? 'light' : 'dark'} /></Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => cn('rounded-lg px-3 py-2 text-sm font-medium transition-colors', isHome ? 'text-navy-100 hover:text-white' : 'text-muted hover:text-navy-900', isActive && (isHome ? 'text-white' : 'text-navy-900'))}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Button asChild variant={isHome ? 'inverse' : 'secondary'}><Link to={homePathFor(user.role)}>My dashboard</Link></Button>
            ) : (
              <>
                <Button asChild variant={isHome ? 'inverse' : 'ghost'}><Link to="/login">Sign in</Link></Button>
                <Button asChild><Link to="/spaces">Find your stay</Link></Button>
              </>
            )}
          </div>
          <Button variant={isHome ? 'inverse' : 'ghost'} size="icon" className="md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></Button>
        </div>
      </header>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="bg-white p-5">
          <div className="mb-6 flex items-center justify-between">
            <DialogPrimitive.Title asChild><span className="text-sm"><Logo /></span></DialogPrimitive.Title>
            <DialogPrimitive.Close className="cursor-pointer rounded-lg p-2 hover:bg-navy-50" aria-label="Close menu"><X className="size-5" /></DialogPrimitive.Close>
          </div>
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {LINKS.map((l) => <NavLink key={l.to} to={l.to} className="rounded-xl px-3 py-3 text-base font-medium text-navy-900 hover:bg-navy-50">{l.label}</NavLink>)}
          </nav>
          <div className="mt-auto flex flex-col gap-2">
            {user ? <Button asChild size="lg"><Link to={homePathFor(user.role)}>My dashboard</Link></Button> : (
              <>
                <Button asChild size="lg"><Link to="/spaces">Find your stay</Link></Button>
                <Button asChild size="lg" variant="secondary"><Link to="/login">Sign in</Link></Button>
              </>
            )}
          </div>
        </SheetContent>
      </DialogPrimitive.Root>

      <main id="main" className="flex-1">
        <Suspense fallback={<div className="container-page py-10"><PageSkeleton /></div>}><Outlet /></Suspense>
      </main>

      <footer className="brand-pattern text-navy-100">
        <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo variant="light" className="text-[15px]" />
            <p className="mt-4 text-sm">Live. Share. Belong.<br />Affordable · Community-Driven · Scalable</p>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-white">Within · Hostella-owned</p>
            <ul className="space-y-2 text-sm"><li>Hostella Select — Premium</li><li>Hostella Go — Budget</li><li>Hostella Chapters — Signature</li></ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-white">Beyond · Partner properties</p>
            <ul className="space-y-2 text-sm"><li>Hostella Circle</li><li>Hostella Collective</li><li>Hostella Concierge — one service layer</li></ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-white">Get in touch</p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><Mail className="size-4 text-brand-400" /> <a href={`mailto:${env.supportEmail}`} className="hover:text-white">{env.supportEmail}</a></li>
              <li className="flex items-center gap-2"><Phone className="size-4 text-brand-400" /> {env.supportPhone}</li>
              <li><Link to="/contact" className="font-semibold text-white hover:underline">Contact form →</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-page flex flex-col gap-2 py-5 text-xs sm:flex-row sm:justify-between">
            <span>© {new Date().getFullYear()} Hostella Living Spaces. One Brand. Many Spaces. One Seamless Experience.</span>
            <span><Link to="/login" className="hover:text-white">Staff & partner sign-in</Link></span>
          </div>
        </div>
      </footer>
    </div>
  );
}

