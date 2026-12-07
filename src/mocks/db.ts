/**
 * In-memory development database. Lives only for the browser session
 * (reload = fresh sample data). Never used when VITE_USE_MOCKS=false.
 */
import type {
  AppNotification, AvailabilityUpdate, Booking, CommissionStatement, Customer, Lead, OnboardingCase, Page,
  Partner, PartnerIssue, PartnerLead, Payment, Property, RenewalRequest, Room, Ticket, User,
} from '@/types';
import { buildSeed } from './seed';

export interface MockDb {
  properties: Property[];
  rooms: Room[];
  partners: Partner[];
  customers: Customer[];
  users: User[];
  bookings: Booking[];
  payments: Payment[];
  statements: CommissionStatement[];
  partnerLeads: PartnerLead[];
  leads: Lead[];
  onboarding: OnboardingCase[];
  tickets: Ticket[];
  renewals: RenewalRequest[];
  availabilityUpdates: (AvailabilityUpdate & { partnerId: string })[];
  issues: (PartnerIssue & { partnerId: string })[];
  notifications: (AppNotification & { userId: string })[];
}

export const db: MockDb = buildSeed();

let counter = 1000;
export const nextId = (prefix: string) => `${prefix}-${(++counter).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const nextNumber = (prefix: string) => `${prefix}-${new Date().getFullYear()}-${String(++counter).padStart(5, '0')}`;
export const nowIso = () => new Date().toISOString();

export function paginate<T>(items: T[], page = 0, size = 20): Page<T> {
  const totalElements = items.length;
  const start = page * size;
  return {
    content: items.slice(start, start + size),
    page,
    size,
    totalElements,
    totalPages: Math.max(1, Math.ceil(totalElements / size)),
  };
}

/** Applies "field,asc|desc" sorting on plain fields. */
export function sortBy<T>(items: T[], sort?: string): T[] {
  if (!sort) return items;
  const [field, dir = 'asc'] = sort.split(',');
  const mul = dir === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const av = (a as Record<string, unknown>)[field!];
    const bv = (b as Record<string, unknown>)[field!];
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * mul;
    return String(av).localeCompare(String(bv)) * mul;
  });
}

export function matchesText(q: string | undefined, ...fields: (string | undefined | null)[]) {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  return fields.some((f) => f?.toLowerCase().includes(needle));
}
