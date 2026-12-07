import type { ComponentType } from 'react';
import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ADMIN_NAV, CUSTOMER_NAV, PARTNER_NAV } from '@/layouts/navigation';
import { PublicLayout } from '@/layouts/PublicLayout';
import { NotFoundPage, RouteErrorPage } from '@/pages/public/StatusPages';
import { RequireAuth, RequirePermission } from './guards';
import type { Permission } from '@/config/permissions';

/** Code-split page loader. */
const page = (load: () => Promise<{ default: ComponentType }>): Pick<RouteObject, 'lazy'> => ({
  lazy: async () => ({ Component: (await load()).default }),
});

/** Page that also requires a permission. */
const guarded = (permission: Permission, load: () => Promise<{ default: ComponentType }>): Pick<RouteObject, 'lazy'> => ({
  lazy: async () => {
    const C = (await load()).default;
    return { Component: () => <RequirePermission permission={permission}><C /></RequirePermission> };
  },
});

const Boundary = () => <ErrorBoundary><Outlet /></ErrorBoundary>;

export const routes: RouteObject[] = [
  {
    element: <Boundary />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, ...page(() => import('@/pages/public/HomePage')) },
          { path: 'spaces', ...page(() => import('@/pages/public/ExplorePage')) },
          { path: 'spaces/:slug', ...page(() => import('@/pages/public/PropertyDetailPage')) },
          { path: 'spaces/:slug/availability', ...page(() => import('@/pages/public/AvailabilityPage')) },
          { path: 'about', ...page(() => import('@/pages/public/AboutPage')) },
          { path: 'contact', ...page(() => import('@/pages/public/ContactPage')) },
          { path: 'login', ...page(() => import('@/pages/public/LoginPage')) },
          { path: 'register', ...page(() => import('@/pages/public/RegisterPage')) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: 'portal',
        element: <RequireAuth area="customer"><DashboardLayout nav={CUSTOMER_NAV} portalLabel="Resident portal" profilePath="/portal/profile" /></RequireAuth>,
        children: [
          { index: true, ...page(() => import('@/pages/portal/CustomerDashboard')) },
          { path: 'book', ...page(() => import('@/pages/portal/BookingWizardPage')) },
          { path: 'bookings', ...page(() => import('@/pages/portal/MyBookingsPage')) },
          { path: 'bookings/:id', ...page(() => import('@/pages/portal/MyBookingDetailPage')) },
          { path: 'payments', ...page(() => import('@/pages/portal/MyPaymentsPage')) },
          { path: 'documents', ...page(() => import('@/pages/portal/MyDocumentsPage')) },
          { path: 'check-in', ...page(() => import('@/pages/portal/CheckInInfoPage')) },
          { path: 'house-rules', ...page(() => import('@/pages/portal/HouseRulesPage')) },
          { path: 'support', ...page(() => import('@/pages/portal/MySupportPage')) },
          { path: 'support/:id', ...page(() => import('@/pages/portal/MyTicketDetailPage')) },
          { path: 'feedback', ...page(() => import('@/pages/portal/FeedbackPage')) },
          { path: 'renewals', ...page(() => import('@/pages/portal/RenewalsPage')) },
          { path: 'profile', ...page(() => import('@/pages/portal/ProfilePage')) },
        ],
      },
      {
        path: 'admin',
        element: <RequireAuth area="staff"><DashboardLayout nav={ADMIN_NAV} portalLabel="Operations" showSearch /></RequireAuth>,
        children: [
          { index: true, ...guarded('dashboard:view', () => import('@/pages/admin/AdminDashboard')) },
          { path: 'properties', ...guarded('property:read', () => import('@/pages/admin/properties/PropertiesPage')) },
          { path: 'properties/new', ...guarded('property:write', () => import('@/pages/admin/properties/PropertyFormPage')) },
          { path: 'properties/:id', ...guarded('property:read', () => import('@/pages/admin/properties/PropertyAdminDetailPage')) },
          { path: 'properties/:id/edit', ...guarded('property:write', () => import('@/pages/admin/properties/PropertyFormPage')) },
          { path: 'partner-onboarding', ...guarded('partnerOnboarding:read', () => import('@/pages/admin/partnerOnboarding/PartnerOnboardingPage')) },
          { path: 'partner-onboarding/:id', ...guarded('partnerOnboarding:read', () => import('@/pages/admin/partnerOnboarding/PartnerLeadDetailPage')) },
          { path: 'partners', ...guarded('partners:read', () => import('@/pages/admin/partners/PartnersPage')) },
          { path: 'partners/:id', ...guarded('partners:read', () => import('@/pages/admin/partners/PartnerAdminDetailPage')) },
          { path: 'sales', ...guarded('sales:read', () => import('@/pages/admin/sales/SalesPage')) },
          { path: 'sales/:id', ...guarded('sales:read', () => import('@/pages/admin/sales/LeadDetailPage')) },
          { path: 'bookings', ...guarded('bookings:read', () => import('@/pages/admin/bookings/BookingsAdminPage')) },
          { path: 'bookings/new', ...guarded('bookings:write', () => import('@/pages/admin/bookings/BookingCreatePage')) },
          { path: 'bookings/:id', ...guarded('bookings:read', () => import('@/pages/admin/bookings/BookingAdminDetailPage')) },
          { path: 'onboarding', ...guarded('onboarding:read', () => import('@/pages/admin/onboarding/OnboardingPage')) },
          { path: 'onboarding/:id', ...guarded('onboarding:read', () => import('@/pages/admin/onboarding/OnboardingDetailPage')) },
          { path: 'support', ...guarded('tickets:read', () => import('@/pages/admin/support/SupportPage')) },
          { path: 'support/:id', ...guarded('tickets:read', () => import('@/pages/admin/support/TicketAdminDetailPage')) },
          { path: 'customers', ...guarded('bookings:read', () => import('@/pages/admin/CustomersPage')) },
          { path: 'payments', ...guarded('payments:read', () => import('@/pages/admin/payments/PaymentsAdminPage')) },
          { path: 'reports', ...guarded('reports:read', () => import('@/pages/admin/ReportsPage')) },
          { path: 'users', ...guarded('users:read', () => import('@/pages/admin/UsersPage')) },
        ],
      },
      {
        path: 'partner',
        element: <RequireAuth area="partner"><DashboardLayout nav={PARTNER_NAV} portalLabel="Partner portal" profilePath="/partner/profile" /></RequireAuth>,
        children: [
          { index: true, ...page(() => import('@/pages/partner/PartnerDashboard')) },
          { path: 'properties', ...page(() => import('@/pages/partner/PartnerPropertiesPage')) },
          { path: 'properties/:id', ...page(() => import('@/pages/partner/PartnerPropertyDetailPage')) },
          { path: 'availability', ...page(() => import('@/pages/partner/PartnerAvailabilityPage')) },
          { path: 'pricing', ...page(() => import('@/pages/partner/PartnerPricingPage')) },
          { path: 'bookings', ...page(() => import('@/pages/partner/PartnerBookingsPage')) },
          { path: 'statements', ...page(() => import('@/pages/partner/PartnerStatementsPage')) },
          { path: 'performance', ...page(() => import('@/pages/partner/PartnerPerformancePage')) },
          { path: 'support', ...page(() => import('@/pages/partner/PartnerSupportPage')) },
          { path: 'agreements', ...page(() => import('@/pages/partner/PartnerAgreementsPage')) },
          { path: 'profile', ...page(() => import('@/pages/partner/PartnerProfilePage')) },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
