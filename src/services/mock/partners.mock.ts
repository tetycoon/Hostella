import { format, subMonths } from 'date-fns';
import type { PartnerService } from '../contracts';
import { partnerRelationshipProcess } from '@/config/processes';
import { buildStages } from '@/mocks/seed';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import type { Partner } from '@/types';
import { holdsBed } from '@/utils/bookingRules';
import {
  assertPartnerAccess, badRequest, db, findOr404, forbidden, nextId, nextNumber, notifyStaff, nowIso, requireStaff, requireUser, respond, roomsOf,
  syncBedStatuses, toSummary,
} from './kernel';

const get = (id: string) => findOr404(db.partners, id, 'Partner');

export const partnersMock: PartnerService = {
  list: (q) =>
    respond(() => {
      requireStaff();
      const items = db.partners.filter((p) => !q.status || p.status === q.status).filter((p) => matchesText(q.q, p.businessName, p.displayName, p.city, p.code));
      return paginate(sortBy(items, q.sort ?? 'displayName,asc'), q.page, q.size);
    }),
  get: (id) => respond(() => { assertPartnerAccess(id); return get(id); }),
  me: () =>
    respond(() => {
      const u = requireUser();
      if (u.role !== 'PARTNER_USER' || !u.partnerId) throw forbidden();
      return get(u.partnerId);
    }),
  create: (input) =>
    respond(() => {
      requireStaff();
      const p: Partner = {
        id: nextId('pt'), code: nextNumber('PTR'), ...input, status: 'ONBOARDING', contacts: input.contacts.map((c) => ({ ...c, id: nextId('pc') })), propertyIds: [],
        relationshipStages: buildStages(partnerRelationshipProcess, 'ACTIVE_PARTNER').map((s) => ({ ...s, checklist: s.checklist.map((c) => ({ ...c, done: false })) })),
        renewal: { status: 'NOT_DUE' }, reviews: [], bankDetailsOnFile: false, createdAt: nowIso(),
      };
      db.partners.push(p);
      return p;
    }),
  update: (id, input) =>
    respond(() => {
      const u = assertPartnerAccess(id);
      const p = get(id);
      // Partners may update contacts only; business identity changes go through Hostella.
      if (u.role === 'PARTNER_USER') {
        if (input.contacts) p.contacts = input.contacts.map((c) => ({ ...c, id: nextId('pc') }));
        return p;
      }
      Object.assign(p, { ...input, contacts: input.contacts ? input.contacts.map((c) => ({ ...c, id: nextId('pc') })) : p.contacts });
      return p;
    }),
  performance: (id) =>
    respond(() => {
      assertPartnerAccess(id);
      syncBedStatuses();
      const p = get(id);
      const props = db.properties.filter((x) => x.partnerId === id);
      const sums = props.map(toSummary);
      const propIds = new Set(props.map((x) => x.id));
      const bookings = db.bookings.filter((b) => propIds.has(b.propertyId));
      const pays = db.payments.filter((x) => x.partnerId === id && x.direction === 'INCOMING' && x.status === 'VERIFIED');
      const totalBeds = sums.reduce((a, s) => a + s.totalBeds, 0);
      const occupied = sums.reduce((a, s) => a + s.occupiedBeds, 0);
      const tickets = db.tickets.filter((t) => propIds.has(t.propertyId) && t.feedback);
      const thisMonth = format(new Date(), 'yyyy-MM');
      const pendingPayout = db.statements.filter((s) => s.partnerId === id && s.status !== 'PAID').reduce((a, s) => a + s.payoutAmount, 0);
      return {
        partnerId: p.id, totalProperties: props.length, totalRooms: sums.reduce((a, s) => a + s.totalRooms, 0), totalBeds, occupiedBeds: occupied,
        availableBeds: sums.reduce((a, s) => a + s.availableBeds, 0), occupancyRate: totalBeds ? occupied / totalBeds : 0,
        bookingsThisMonth: bookings.filter((b) => b.createdAt.startsWith(thisMonth)).length,
        pendingBookingRequests: bookings.filter((b) => b.partnerAcknowledgement === 'PENDING' && holdsBed(b.status)).length,
        pendingPayouts: pendingPayout,
        openIssues: db.issues.filter((i) => i.partnerId === id && i.status !== 'RESOLVED').length,
        averageTicketRating: tickets.length ? tickets.reduce((a, t) => a + t.feedback!.rating, 0) / tickets.length : null,
        avgAcknowledgementHours: null,
        monthly: Array.from({ length: 6 }, (_, k) => {
          const m = format(subMonths(new Date(), 5 - k), 'yyyy-MM');
          const end = `${m}-31`;
          const occ = bookings.filter((b) => ['CHECKED_IN', 'COMPLETED', 'CANCELLATION_REQUESTED'].includes(b.status) && b.moveInDate <= end && (!b.moveOutDate || b.moveOutDate >= `${m}-01`)).length;
          return { month: m, bookings: bookings.filter((b) => b.createdAt.startsWith(m)).length, occupancyRate: totalBeds ? Math.min(1, occ / totalBeds) : 0, collections: pays.filter((x) => x.paidAt?.startsWith(m)).reduce((a, x) => a + x.amount, 0) };
        }),
      };
    }),
  availabilityUpdates: (partnerId) => respond(() => { assertPartnerAccess(partnerId); return db.availabilityUpdates.filter((a) => a.partnerId === partnerId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)); }),
  submitAvailability: (partnerId, input) =>
    respond(() => {
      const u = assertPartnerAccess(partnerId);
      const prop = findOr404(db.properties, input.propertyId, 'Property');
      if (prop.partnerId !== partnerId) throw forbidden();
      const beds = roomsOf(prop.id).reduce((a, r) => a + r.beds.length, 0);
      if (input.availableBeds < 0 || input.availableBeds > beds) throw badRequest(`Available beds must be between 0 and ${beds}.`);
      const upd = { id: nextId('av'), partnerId, propertyId: prop.id, propertyName: prop.name, submittedAt: nowIso(), submittedBy: u.name, availableBeds: input.availableBeds, note: input.note, verified: false };
      db.availabilityUpdates.unshift(upd);
      notifyStaff('Availability update', `${prop.name}: ${input.availableBeds} beds reported available — verify.`, `/admin/partners/${partnerId}?tab=availability`);
      return upd;
    }),
  verifyAvailability: (partnerId, updateId) =>
    respond(() => {
      requireStaff();
      const a = db.availabilityUpdates.find((x) => x.id === updateId && x.partnerId === partnerId);
      if (!a) throw badRequest('Update not found.');
      a.verified = true;
      return a;
    }),
  issues: (partnerId) => respond(() => { assertPartnerAccess(partnerId); return db.issues.filter((i) => i.partnerId === partnerId).sort((a, b) => b.raisedAt.localeCompare(a.raisedAt)); }),
  createIssue: (partnerId, input) =>
    respond(() => {
      const u = assertPartnerAccess(partnerId);
      const prop = findOr404(db.properties, input.propertyId, 'Property');
      if (prop.partnerId !== partnerId) throw forbidden();
      const issue = { id: nextId('is'), partnerId, code: nextNumber('ISS'), ...input, propertyId: prop.id, propertyName: prop.name, owner: u.role === 'PARTNER_USER' ? 'Hostella Operations' : u.name, status: 'OPEN' as const, raisedBy: u.role === 'PARTNER_USER' ? 'PARTNER' as const : 'HOSTELLA' as const, raisedAt: nowIso() };
      db.issues.unshift(issue);
      if (u.role === 'PARTNER_USER') notifyStaff('Partner escalation', `${issue.title} — ${prop.name}`, `/admin/partners/${partnerId}?tab=escalations`);
      return issue;
    }),
  updateIssue: (partnerId, issueId, input) =>
    respond(() => {
      assertPartnerAccess(partnerId);
      const i = db.issues.find((x) => x.id === issueId && x.partnerId === partnerId);
      if (!i) throw badRequest('Issue not found.');
      if (input.status === 'RESOLVED' && !input.resolution?.trim() && !i.resolution) throw badRequest('Describe the resolution.');
      Object.assign(i, input, input.status === 'RESOLVED' ? { resolvedAt: nowIso() } : {});
      return i;
    }),
  addReview: (partnerId, input) =>
    respond(() => {
      const u = requireStaff();
      const p = get(partnerId);
      if (input.rating < 1 || input.rating > 5) throw badRequest('Rating must be 1–5.');
      p.reviews.unshift({ id: nextId('rv'), ...input, reviewedBy: u.name, at: nowIso() });
      return p;
    }),
  updateRenewal: (partnerId, input) => respond(() => { requireStaff(); const p = get(partnerId); p.renewal = input; return p; }),
  toggleRelationshipChecklist: (partnerId, stage, itemId, done) =>
    respond(() => {
      const u = requireStaff();
      const p = get(partnerId);
      const item = p.relationshipStages.find((s) => s.stage === stage)?.checklist.find((c) => c.id === itemId);
      if (!item) throw badRequest('Checklist item not found.');
      Object.assign(item, { done, doneAt: done ? nowIso() : undefined, doneBy: done ? u.name : undefined });
      const st = p.relationshipStages.find((s) => s.stage === stage)!;
      st.status = st.checklist.every((c) => c.done) ? 'COMPLETED' : st.checklist.some((c) => c.done) ? 'IN_PROGRESS' : 'NOT_STARTED';
      return p;
    }),
  updateRoomPrice: (partnerId, propertyId, roomId, monthlyRent) =>
    respond(() => {
      const u = assertPartnerAccess(partnerId);
      const prop = findOr404(db.properties, propertyId, 'Property');
      if (prop.partnerId !== partnerId) throw forbidden();
      const room = roomsOf(propertyId).find((r) => r.id === roomId);
      if (!room) throw badRequest('Room not found.');
      if (monthlyRent < 1000 || monthlyRent > 200000) throw badRequest('Enter a realistic monthly rent.');
      // Existing bookings keep their agreed rent; only new bookings use the new price.
      room.monthlyRent = monthlyRent;
      notifyStaff('Partner price update', `${prop.name} room ${room.roomNumber}: ${monthlyRent} by ${u.name}`, `/admin/properties/${propertyId}`);
      return room;
    }),
};
