// @vitest-environment jsdom
/**
 * Route smoke test: renders every route for each kind of user against the
 * mock backend and fails on render crashes, load errors or React errors.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { db } from '@/mocks/db';
import { api, initServices } from '@/services';
import { routes } from './router';

// jsdom gaps used by Radix and Recharts.
beforeAll(async () => {
  Object.defineProperty(window, 'matchMedia', { value: (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }) });
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  await initServices();
});

const reactErrors: string[] = [];
const origError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    const msg = args.map(String).join(' ');
    // Recharts warns about zero-size containers in jsdom; not a page bug.
    if (!/width\(0\) and height\(0\)|The width\(-?\d+\)/.test(msg)) reactErrors.push(msg);
  };
});
afterAll(() => { console.error = origError; });
afterEach(async () => { cleanup(); reactErrors.length = 0; await api.auth.logout(); });

async function visit(path: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<QueryClientProvider client={qc}><AuthProvider><RouterProvider router={router} /></AuthProvider></QueryClientProvider>);
  // Every page renders an h1 once loaded (including error pages, which we reject below).
  await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 });
  await waitFor(() => expect(document.querySelector('[class*="animate-pulse"]')).toBeNull(), { timeout: 8000 }).catch(() => undefined);
  const headings = screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent ?? '');
  expect(headings, `${path}: crashed / not found / forbidden`).not.toContainEqual(expect.stringMatching(/Something went wrong|Page not found|No access/));
  expect(document.body.textContent, `${path}: error boundary`).not.toMatch(/Something went wrong/);
  expect(screen.queryByText("We couldn't load this"), `${path}: load error`).toBeNull();
  expect(reactErrors, `${path}: React errors`).toEqual([]);
  expect(router.state.location.pathname, `${path}: redirected`).toBe(path.split('?')[0]);
}

const login = (email: string) => api.auth.login({ email, password: 'x' });

describe('public website', () => {
  const slug = db.properties.find((p) => p.salesReady)!.slug;
  it.each(['/', '/spaces', `/spaces/${slug}`, `/spaces/${slug}/availability`, '/about', '/contact', '/login', '/register'])('%s', (p) => visit(p));
});

describe('resident portal', () => {
  const customer = db.users.find((u) => u.role === 'CUSTOMER')!;
  const booking = db.bookings.find((b) => b.customerId === customer.customerId)!;
  const ticket = db.tickets.find((t) => t.customerId === customer.customerId)!;
  const paths = ['/portal', '/portal/book', '/portal/bookings', `/portal/bookings/${booking.id}`, '/portal/payments', '/portal/documents', '/portal/check-in',
    '/portal/house-rules', '/portal/support', `/portal/support/${ticket.id}`, '/portal/feedback', '/portal/renewals', '/portal/profile'];
  it.each(paths)('%s', async (p) => { await login(customer.email); await visit(p); });
});

describe('admin dashboard', () => {
  const admin = db.users.find((u) => u.role === 'SUPER_ADMIN')!;
  const paths = ['/admin', '/admin/properties', '/admin/properties/new', `/admin/properties/${db.properties[0]!.id}`, `/admin/properties/${db.properties[0]!.id}/edit`,
    '/admin/partner-onboarding', '/admin/partner-onboarding?view=table', `/admin/partner-onboarding/${db.partnerLeads[0]!.id}`,
    '/admin/partners', `/admin/partners/${db.partners[0]!.id}`, '/admin/sales', '/admin/sales?view=table', `/admin/sales/${db.leads[0]!.id}`,
    '/admin/bookings', '/admin/bookings?tab=renewals', '/admin/bookings/new', `/admin/bookings/${db.bookings[0]!.id}`,
    '/admin/onboarding', `/admin/onboarding/${db.onboarding[0]!.id}`, '/admin/support', `/admin/support/${db.tickets[0]!.id}`,
    '/admin/customers', '/admin/payments', '/admin/payments?tab=statements', '/admin/reports', '/admin/users', '/admin/users?tab=roles'];
  it.each(paths)('%s', async (p) => { await login(admin.email); await visit(p); });

  it.each(['/admin/reports?key=revenue', '/admin/reports?key=sales-conversion', '/admin/reports?key=support'])('%s', async (p) => { await login(admin.email); await visit(p); });
});

describe('partner portal', () => {
  const partner = db.users.find((u) => u.role === 'PARTNER_USER')!;
  const prop = db.properties.find((p) => p.partnerId === partner.partnerId)!;
  const paths = ['/partner', '/partner/properties', `/partner/properties/${prop.id}`, '/partner/availability', '/partner/pricing', '/partner/bookings',
    '/partner/statements', '/partner/performance', '/partner/support', '/partner/agreements', '/partner/profile'];
  it.each(paths)('%s', async (p) => { await login(partner.email); await visit(p); });
});

describe('role guards', () => {
  it('blocks a sales executive from Users & Roles', async () => {
    await login(db.users.find((u) => u.role === 'SALES_EXECUTIVE')!.email);
    const qc = new QueryClient();
    const router = createMemoryRouter(routes, { initialEntries: ['/admin/users'] });
    render(<QueryClientProvider client={qc}><AuthProvider><RouterProvider router={router} /></AuthProvider></QueryClientProvider>);
    await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 });
    await waitFor(() => expect(screen.queryByText('Users & Roles', { selector: 'h1' })).toBeNull());
  });
  it('sends a resident away from the admin area', async () => {
    await login(db.users.find((u) => u.role === 'CUSTOMER')!.email);
    const router = createMemoryRouter(routes, { initialEntries: ['/admin'] });
    render(<QueryClientProvider client={new QueryClient()}><AuthProvider><RouterProvider router={router} /></AuthProvider></QueryClientProvider>);
    await waitFor(() => expect(router.state.location.pathname).not.toBe('/admin'), { timeout: 8000 });
  });
});

vi.setConfig({ testTimeout: 30_000 });
