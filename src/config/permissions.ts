/**
 * Frontend role → permission matrix.
 * IMPORTANT: this only hides navigation and actions. The backend must enforce
 * the same rules (see docs/03-roles-permissions.md).
 */
import type { Role, User } from '@/types';

export const PERMISSIONS = [
  'dashboard:view',
  'property:read', 'property:write', 'property:archive',
  'partnerOnboarding:read', 'partnerOnboarding:write',
  'sales:read', 'sales:write', 'sales:assign',
  'onboarding:read', 'onboarding:write',
  'tickets:read', 'tickets:write', 'tickets:assign',
  'partners:read', 'partners:write',
  'bookings:read', 'bookings:write', 'bookings:confirm', 'bookings:cancel',
  'payments:read', 'payments:verify', 'payments:refund', 'payments:payout',
  'reports:read', 'reports:export',
  'users:read', 'users:write',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL: Permission[] = [...PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL.filter((p) => p !== 'users:write'),
  OPERATIONS_MANAGER: [
    'dashboard:view', 'property:read', 'property:write',
    'partnerOnboarding:read', 'partnerOnboarding:write',
    'sales:read', 'onboarding:read', 'onboarding:write',
    'tickets:read', 'tickets:write', 'tickets:assign',
    'partners:read', 'partners:write',
    'bookings:read', 'bookings:write', 'bookings:confirm', 'bookings:cancel',
    'payments:read', 'reports:read', 'reports:export',
  ],
  SALES_MANAGER: [
    'dashboard:view', 'property:read', 'partnerOnboarding:read', 'partnerOnboarding:write',
    'sales:read', 'sales:write', 'sales:assign',
    'onboarding:read', 'bookings:read', 'bookings:write', 'bookings:confirm',
    'payments:read', 'partners:read', 'reports:read', 'reports:export',
  ],
  SALES_EXECUTIVE: [
    'dashboard:view', 'property:read', 'partnerOnboarding:read', 'partnerOnboarding:write',
    'sales:read', 'sales:write', 'bookings:read', 'bookings:write',
  ],
  CUSTOMER_SUPPORT: [
    'dashboard:view', 'property:read', 'onboarding:read', 'onboarding:write',
    'tickets:read', 'tickets:write', 'bookings:read', 'partners:read',
  ],
  FINANCE_MANAGER: [
    'dashboard:view', 'property:read', 'bookings:read', 'partners:read',
    'payments:read', 'payments:verify', 'payments:refund', 'payments:payout',
    'reports:read', 'reports:export',
  ],
  PROPERTY_MANAGER: [
    'dashboard:view', 'property:read', 'property:write',
    'onboarding:read', 'onboarding:write', 'tickets:read', 'tickets:write',
    'bookings:read', 'partners:read',
  ],
  PARTNER_USER: [],
  CUSTOMER: [],
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  OPERATIONS_MANAGER: 'Operations Manager',
  SALES_MANAGER: 'Sales Manager',
  SALES_EXECUTIVE: 'Sales Executive',
  CUSTOMER_SUPPORT: 'Customer Support',
  FINANCE_MANAGER: 'Finance Manager',
  PROPERTY_MANAGER: 'Property Manager',
  PARTNER_USER: 'Partner User',
  CUSTOMER: 'Customer',
};

export const STAFF_ROLES: Role[] = [
  'SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES_MANAGER', 'SALES_EXECUTIVE',
  'CUSTOMER_SUPPORT', 'FINANCE_MANAGER', 'PROPERTY_MANAGER',
];

export function isStaff(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}

export function can(user: Pick<User, 'role'> | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

/** Where each kind of user lands after login. */
export function homePathFor(role: Role): string {
  if (role === 'CUSTOMER') return '/portal';
  if (role === 'PARTNER_USER') return '/partner';
  return '/admin';
}
