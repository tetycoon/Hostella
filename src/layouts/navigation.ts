import {
  BarChart3, BedDouble, Building2, CalendarCheck, ClipboardCheck, CreditCard, FileSignature, FileText, Handshake, HeartHandshake,
  Home, Inbox, KeyRound, LayoutDashboard, LifeBuoy, MessageSquareHeart, RefreshCcw, ScrollText, Settings2, Store, Target,
  TrendingUp, User, UserRoundCog, Users, Wallet, type LucideIcon,
} from 'lucide-react';
import type { Permission } from '@/config/permissions';

export interface NavItem { label: string; to: string; icon: LucideIcon; permission?: Permission; end?: boolean }
export interface NavGroup { label?: string; items: NavItem[] }

export const ADMIN_NAV: NavGroup[] = [
  { items: [{ label: 'Overview', to: '/admin', icon: LayoutDashboard, permission: 'dashboard:view', end: true }] },
  {
    label: 'Supply',
    items: [
      { label: 'Properties', to: '/admin/properties', icon: Building2, permission: 'property:read' },
      { label: 'Partner Onboarding', to: '/admin/partner-onboarding', icon: Handshake, permission: 'partnerOnboarding:read' },
      { label: 'Partners', to: '/admin/partners', icon: Store, permission: 'partners:read' },
    ],
  },
  {
    label: 'Customers',
    items: [
      { label: 'Sales CRM', to: '/admin/sales', icon: Target, permission: 'sales:read' },
      { label: 'Bookings', to: '/admin/bookings', icon: CalendarCheck, permission: 'bookings:read' },
      { label: 'Customer Onboarding', to: '/admin/onboarding', icon: ClipboardCheck, permission: 'onboarding:read' },
      { label: 'Support & CRM', to: '/admin/support', icon: LifeBuoy, permission: 'tickets:read' },
      { label: 'Customers', to: '/admin/customers', icon: Users, permission: 'bookings:read' },
    ],
  },
  {
    label: 'Finance & insight',
    items: [
      { label: 'Payments', to: '/admin/payments', icon: Wallet, permission: 'payments:read' },
      { label: 'Reports', to: '/admin/reports', icon: BarChart3, permission: 'reports:read' },
    ],
  },
  { label: 'Settings', items: [{ label: 'Users & Roles', to: '/admin/users', icon: UserRoundCog, permission: 'users:read' }] },
];

export const CUSTOMER_NAV: NavGroup[] = [
  { items: [{ label: 'Dashboard', to: '/portal', icon: Home, end: true }] },
  {
    label: 'My stay',
    items: [
      { label: 'My Bookings', to: '/portal/bookings', icon: BedDouble },
      { label: 'Payments & Receipts', to: '/portal/payments', icon: CreditCard },
      { label: 'Documents', to: '/portal/documents', icon: FileText },
      { label: 'Check-in Info', to: '/portal/check-in', icon: KeyRound },
      { label: 'House Rules', to: '/portal/house-rules', icon: ScrollText },
    ],
  },
  {
    label: 'Help',
    items: [
      { label: 'Support', to: '/portal/support', icon: LifeBuoy },
      { label: 'Feedback & Reviews', to: '/portal/feedback', icon: MessageSquareHeart },
      { label: 'Renewals', to: '/portal/renewals', icon: RefreshCcw },
    ],
  },
  { label: 'Account', items: [{ label: 'My Profile', to: '/portal/profile', icon: User }] },
];

export const PARTNER_NAV: NavGroup[] = [
  { items: [{ label: 'Dashboard', to: '/partner', icon: LayoutDashboard, end: true }] },
  {
    label: 'My properties',
    items: [
      { label: 'Properties', to: '/partner/properties', icon: Building2 },
      { label: 'Update Availability', to: '/partner/availability', icon: BedDouble },
      { label: 'Update Pricing', to: '/partner/pricing', icon: Settings2 },
    ],
  },
  {
    label: 'Business',
    items: [
      { label: 'Booking Requests', to: '/partner/bookings', icon: Inbox },
      { label: 'Payments & Commission', to: '/partner/statements', icon: Wallet },
      { label: 'Performance', to: '/partner/performance', icon: TrendingUp },
      { label: 'Support & Escalations', to: '/partner/support', icon: HeartHandshake },
      { label: 'Agreement & Renewal', to: '/partner/agreements', icon: FileSignature },
    ],
  },
  { label: 'Account', items: [{ label: 'Partner Profile', to: '/partner/profile', icon: User }] },
];
