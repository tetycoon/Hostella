/**
 * Shared helpers for the development mock backend. The mock imitates the
 * backend's responsibilities (validation, scoping, derived fields) so the UI
 * behaves the same way it will against the real API.
 */
import { env } from '@/config/env';
import { customerOnboardingProcess } from '@/config/processes';
import { db, nextId, nextNumber, nowIso } from '@/mocks/db';
import { buildStages } from '@/mocks/seed';
import type { Booking, Property, PropertyDetail, PropertySummary, Room, User } from '@/types';
import { deriveBookingStatus, findBedConflicts, holdsBed } from '@/utils/bookingRules';
import { ApiError } from '../api/http';

/* ---------------- latency + cloning ---------------- */
export async function respond<T>(fn: () => T | Promise<T>): Promise<T> {
  await new Promise((r) => setTimeout(r, env.mockLatencyMs * (0.6 + Math.random() * 0.8)));
  const value = await fn();
  return value === undefined ? value : structuredClone(value);
}

export const notFound = (what: string) => new ApiError(404, `${what} not found`, 'NOT_FOUND');
export const forbidden = () => new ApiError(403, 'You do not have permission to perform this action.', 'FORBIDDEN');
export const badRequest = (message: string, code = 'VALIDATION') => new ApiError(400, message, code);
export const conflict = (message: string, code = 'CONFLICT') => new ApiError(409, message, code);

export function findOr404<T extends { id: string }>(list: T[], id: string, what: string): T {
  const item = list.find((x) => x.id === id);
  if (!item) throw notFound(what);
  return item;
}

/* ---------------- mock session ---------------- */
const SESSION_KEY = 'hostella.mock.session';
let currentUserId: string | null = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SESSION_KEY) : null;

export const mockSession = {
  /** Dev-only: remembers WHICH demo account is signed in (no token, no password) so reloads keep you signed in. */
  set(userId: string | null) {
    currentUserId = userId;
    if (typeof sessionStorage === 'undefined') return;
    if (userId) sessionStorage.setItem(SESSION_KEY, userId);
    else sessionStorage.removeItem(SESSION_KEY);
  },
  user(): User | null {
    return currentUserId ? (db.users.find((u) => u.id === currentUserId) ?? null) : null;
  },
};

export function requireUser(): User {
  const u = mockSession.user();
  if (!u) throw new ApiError(401, 'Please sign in to continue.', 'UNAUTHENTICATED');
  return u;
}

export function requireStaff(): User {
  const u = requireUser();
  if (u.role === 'CUSTOMER' || u.role === 'PARTNER_USER') throw forbidden();
  return u;
}

export function requireCustomerId(): string {
  const u = requireUser();
  if (!u.customerId) throw forbidden();
  return u.customerId;
}

/** Staff may access any partner; partner users only their own. */
export function assertPartnerAccess(partnerId: string): User {
  const u = requireUser();
  if (u.role === 'PARTNER_USER' && u.partnerId !== partnerId) throw forbidden();
  if (u.role === 'CUSTOMER') throw forbidden();
  return u;
}

/* ---------------- property read models ---------------- */
export function roomsOf(propertyId: string): Room[] {
  return db.rooms.filter((r) => r.propertyId === propertyId);
}

function bedCounts(rooms: Room[]) {
  let total = 0, available = 0, occupied = 0;
  for (const r of rooms) for (const b of r.beds) {
    total++;
    if (b.status === 'AVAILABLE') available++;
    if (b.status === 'OCCUPIED' || b.status === 'RESERVED') occupied++;
  }
  return { total, available, occupied };
}

export function toSummary(p: Property): PropertySummary {
  const rooms = roomsOf(p.id);
  const c = bedCounts(rooms);
  const prices = rooms.map((r) => r.monthlyRent);
  const { description: _d, documents: _doc, houseRules: _h, facilities: _f, nearbyLandmarks: _n, ...rest } = p;
  return {
    ...rest,
    startingPrice: prices.length ? Math.min(...prices) : null,
    totalRooms: rooms.length,
    totalBeds: c.total,
    availableBeds: c.available,
    occupiedBeds: c.occupied,
    sharingOptions: [...new Set(rooms.map((r) => r.sharing))].sort(),
    tiers: [...new Set(rooms.map((r) => r.tier))],
  };
}

export function toDetail(p: Property): PropertyDetail {
  const s = toSummary(p);
  return { ...p, rooms: roomsOf(p.id), startingPrice: s.startingPrice, totalRooms: s.totalRooms, totalBeds: s.totalBeds, availableBeds: s.availableBeds, occupiedBeds: s.occupiedBeds };
}

/** Is a bed free for a move-in on `date` (no overlapping holding booking, not blocked)? */
export function bedFreeOn(bedId: string, status: string, date: string, excludeBookingId?: string): boolean {
  if (status === 'MAINTENANCE' || status === 'BLOCKED') return false;
  return findBedConflicts(db.bookings, bedId, date, undefined, excludeBookingId).length === 0;
}

/** Recompute the live status of every bed from bookings (backend responsibility). */
export function syncBedStatuses() {
  const today = new Date().toISOString().slice(0, 10);
  for (const room of db.rooms) for (const bed of room.beds) {
    if (bed.status === 'MAINTENANCE' || bed.status === 'BLOCKED') continue;
    const holding = db.bookings.find((b) => b.bedId === bed.id && holdsBed(b.status));
    if (!holding) { bed.status = 'AVAILABLE'; bed.currentBookingId = undefined; bed.availableFrom = undefined; continue; }
    bed.currentBookingId = holding.id;
    bed.status = holding.status === 'CHECKED_IN' || holding.moveInDate <= today ? 'OCCUPIED' : 'RESERVED';
    bed.availableFrom = holding.moveOutDate;
  }
}

/* ---------------- booking lifecycle (backend responsibility) ---------------- */
export function refreshBooking(b: Booking, actor = 'System') {
  const before = b.status;
  b.status = deriveBookingStatus(b.status, b.availabilityConfirmed, b.paymentStatus);
  b.updatedAt = nowIso();
  if (before !== b.status) {
    b.activities.push({ id: nextId('act'), type: 'STATUS_CHANGE', message: `Status changed to ${b.status.replace(/_/g, ' ').toLowerCase()}`, by: actor, at: nowIso() });
    if (b.status === 'CONFIRMED') onBookingConfirmed(b);
  }
  syncBedStatuses();
}

/** Confirmation hands the customer over to Customer Onboarding (Sales stage 9). */
function onBookingConfirmed(b: Booking) {
  if (db.onboarding.some((c) => c.bookingId === b.id)) return;
  const customer = db.customers.find((c) => c.id === b.customerId);
  db.onboarding.push({
    id: nextId('ob'), code: nextNumber('OB'), bookingId: b.id, bookingNumber: b.bookingNumber, customerId: b.customerId, customerName: b.customerName,
    propertyId: b.propertyId, propertyName: b.propertyName, moveInDate: b.moveInDate, currentStage: 'ALLOCATION',
    stages: buildStages(customerOnboardingProcess, 'ALLOCATION'),
    kycDocuments: customer?.documents.length ? customer.documents : [
      { id: nextId('kyc'), name: 'Government ID', category: 'Government ID', status: 'REQUIRED' },
      { id: nextId('kyc'), name: 'Passport photo', category: 'Photo', status: 'REQUIRED' },
      { id: nextId('kyc'), name: 'Institution / employer ID', category: 'Institution / employer ID', status: 'REQUIRED' },
    ],
    activities: [{ id: nextId('act'), type: 'SYSTEM', message: 'Onboarding case opened from confirmed booking', by: 'System', at: nowIso() }],
    createdAt: nowIso(), updatedAt: nowIso(),
  });
  const user = db.users.find((u) => u.customerId === b.customerId);
  if (user) notify(user.id, 'Booking confirmed', `Your booking ${b.bookingNumber} is confirmed.`, `/portal/bookings/${b.id}`);
  const lead = b.leadId ? db.leads.find((l) => l.id === b.leadId) : undefined;
  if (lead && lead.outcome !== 'WON') {
    lead.outcome = 'WON';
    lead.updatedAt = nowIso();
    lead.activities.unshift({ id: nextId('act'), type: 'SYSTEM', message: `Won: booking ${b.bookingNumber} confirmed`, by: 'System', at: nowIso() });
  }
  const property = db.properties.find((p) => p.id === b.propertyId);
  partnerUsers(property?.partnerId).forEach((pu) => notify(pu.id, 'Booking confirmed', `${b.bookingNumber} at ${b.propertyName} is confirmed for ${b.moveInDate}.`, '/partner/bookings'));
}

export function notify(userId: string, title: string, body: string, link?: string) {
  db.notifications.unshift({ id: nextId('nt'), userId, title, body, link, read: false, at: nowIso() });
}

export function notifyStaff(title: string, body: string, link?: string) {
  db.users.filter((u) => u.role !== 'CUSTOMER' && u.role !== 'PARTNER_USER').forEach((u) => notify(u.id, title, body, link));
}

export function partnerUsers(partnerId?: string) {
  return db.users.filter((u) => u.role === 'PARTNER_USER' && u.partnerId === partnerId);
}

export { db, nextId, nextNumber, nowIso };
