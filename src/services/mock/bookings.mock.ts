import type { BookingService } from '../contracts';
import type { Booking, BookingStatus, Customer } from '@/types';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import { findBedConflicts, holdsBed } from '@/utils/bookingRules';
import {
  badRequest, conflict, db, findOr404, forbidden, mockSession, nextId, nextNumber, notify, notifyStaff, nowIso, partnerUsers,
  refreshBooking, requireStaff, requireUser, respond, roomsOf, syncBedStatuses,
} from './kernel';

const QUOTE_NOTE = 'SAMPLE RULE: first month rent + refundable deposit. Final amounts come from the backend (PD-05, PD-07).';
const previousStatus = new Map<string, BookingStatus>();

function locate(propertyId: string, roomId: string, bedId: string) {
  const property = findOr404(db.properties, propertyId, 'Property');
  const room = roomsOf(propertyId).find((r) => r.id === roomId);
  const bed = room?.beds.find((b) => b.id === bedId);
  if (!room || !bed) throw badRequest('The selected room or bed does not belong to this property.');
  return { property, room, bed };
}

function assertBookingAccess(b: Booking) {
  const u = requireUser();
  if (u.role === 'CUSTOMER' && u.customerId !== b.customerId) throw forbidden();
  if (u.role === 'PARTNER_USER') {
    const p = db.properties.find((x) => x.id === b.propertyId);
    if (p?.partnerId !== u.partnerId) throw forbidden();
  }
  return u;
}

function log(b: Booking, message: string, by: string) {
  b.activities.push({ id: nextId('act'), type: 'NOTE', message, by, at: nowIso() });
  b.updatedAt = nowIso();
}

export const bookingsMock: BookingService = {
  list: (q) =>
    respond(() => {
      const u = requireUser();
      if (u.role === 'CUSTOMER') throw forbidden();
      const partnerId = u.role === 'PARTNER_USER' ? u.partnerId : q.partnerId;
      const partnerProps = partnerId ? new Set(db.properties.filter((p) => p.partnerId === partnerId).map((p) => p.id)) : null;
      const items = db.bookings
        .filter((b) => !partnerProps || partnerProps.has(b.propertyId))
        .filter((b) => !q.status || b.status === q.status)
        .filter((b) => !q.propertyId || b.propertyId === q.propertyId)
        .filter((b) => !q.customerId || b.customerId === q.customerId)
        .filter((b) => !q.from || b.moveInDate >= q.from)
        .filter((b) => !q.to || b.moveInDate <= q.to)
        .filter((b) => matchesText(q.q, b.bookingNumber, b.customerName, b.propertyName));
      return paginate(sortBy(items, q.sort ?? 'createdAt,desc'), q.page, q.size);
    }),

  get: (id) => respond(() => { const b = findOr404(db.bookings, id, 'Booking'); assertBookingAccess(b); return b; }),

  mine: () =>
    respond(() => {
      const u = requireUser();
      return db.bookings.filter((b) => b.customerId === u.customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }),

  quote: (req) =>
    respond(() => {
      const { room, bed } = locate(req.propertyId, req.roomId, req.bedId);
      const deposit = room.deposit ?? 0;
      return {
        ...req, monthlyRent: room.monthlyRent, deposit, bookingAmount: room.monthlyRent + deposit,
        available: findBedConflicts(db.bookings, bed.id, req.moveInDate).length === 0 && bed.status !== 'MAINTENANCE' && bed.status !== 'BLOCKED',
        note: QUOTE_NOTE,
      };
    }),

  create: (req) =>
    respond(() => {
      const u = requireUser();
      if (u.role === 'PARTNER_USER') throw forbidden();
      const { property, room, bed } = locate(req.propertyId, req.roomId, req.bedId);
      if (u.role === 'CUSTOMER' && !(property.status === 'ACTIVE' && property.salesReady)) throw badRequest('This property is not open for bookings.');
      if (req.moveInDate < new Date().toISOString().slice(0, 10)) throw badRequest('Move-in date cannot be in the past.');
      if (bed.status === 'MAINTENANCE' || bed.status === 'BLOCKED') throw conflict('This bed is not available.', 'BED_UNAVAILABLE');
      if (findBedConflicts(db.bookings, bed.id, req.moveInDate).length) throw conflict('This bed was just booked for an overlapping period. Please pick another bed.', 'BED_CONFLICT');

      let customer: Customer | undefined;
      if (u.role === 'CUSTOMER') {
        customer = findOr404(db.customers, u.customerId!, 'Customer');
        Object.assign(customer, { ...req.customer, email: customer.email });
      } else {
        customer = db.customers.find((c) => c.email.toLowerCase() === req.customer.email.toLowerCase());
        if (!customer) {
          customer = { id: nextId('c'), ...req.customer, segment: 'B2C', documents: [], createdAt: nowIso() };
          db.customers.push(customer);
        }
      }
      const beyond = property.ownershipType === 'BEYOND';
      const deposit = room.deposit ?? 0;
      const booking: Booking = {
        id: nextId('bk'), bookingNumber: nextNumber('HST-BK'), customerId: customer.id, customerName: `${customer.firstName} ${customer.lastName}`,
        propertyId: property.id, propertyName: property.name, roomId: room.id, roomNumber: room.roomNumber, bedId: bed.id, bedLabel: bed.label,
        moveInDate: req.moveInDate, monthlyRent: room.monthlyRent, deposit, bookingAmount: room.monthlyRent + deposit,
        status: 'PENDING_AVAILABILITY', paymentStatus: 'NOT_INITIATED',
        // Within inventory is controlled by Hostella, so a conflict-free bed is available. Beyond needs partner acknowledgement.
        availabilityConfirmed: !beyond, partnerAcknowledgement: beyond ? 'PENDING' : 'NOT_REQUIRED',
        source: req.source, leadId: req.leadId, specialRequests: req.specialRequests, createdAt: nowIso(), updatedAt: nowIso(),
        activities: [{ id: nextId('act'), type: 'SYSTEM', message: `Booking request created (${req.source.toLowerCase()})`, by: u.name, at: nowIso() }],
      };
      db.bookings.push(booking);
      refreshBooking(booking);
      if (beyond) partnerUsers(property.partnerId).forEach((pu) => notify(pu.id, 'New booking request', `${booking.bookingNumber} at ${property.name} needs your acknowledgement.`, '/partner/bookings'));
      notifyStaff('New booking request', `${booking.bookingNumber} · ${booking.customerName} · ${property.name}`, `/admin/bookings/${booking.id}`);
      if (req.leadId) {
        const lead = db.leads.find((l) => l.id === req.leadId);
        if (lead) { lead.bookingId = booking.id; lead.updatedAt = nowIso(); lead.activities.unshift({ id: nextId('act'), type: 'SYSTEM', message: `Booking ${booking.bookingNumber} created`, by: u.name, at: nowIso() }); }
      }
      return booking;
    }),

  confirmAvailability: (id) =>
    respond(() => {
      const u = requireStaff();
      const b = findOr404(db.bookings, id, 'Booking');
      if (b.partnerAcknowledgement === 'PENDING') throw badRequest('Partner acknowledgement is still pending for this Beyond booking.');
      b.availabilityConfirmed = true;
      log(b, 'Availability confirmed', u.name);
      refreshBooking(b, u.name);
      return b;
    }),

  partnerRespond: (id, decision, note) =>
    respond(() => {
      const b = findOr404(db.bookings, id, 'Booking');
      const u = assertBookingAccess(b);
      if (u.role === 'CUSTOMER') throw forbidden();
      if (b.partnerAcknowledgement !== 'PENDING') throw badRequest('This booking is not waiting for partner acknowledgement.');
      b.partnerAcknowledgement = decision;
      if (decision === 'ACKNOWLEDGED') {
        b.availabilityConfirmed = true;
        log(b, `Partner acknowledged availability${note ? ` — ${note}` : ''}`, u.name);
        refreshBooking(b, u.name);
      } else {
        b.status = 'REJECTED';
        log(b, `Partner declined${note ? ` — ${note}` : ''}. Any payment must be refunded by Finance.`, u.name);
        syncBedStatuses();
        notifyStaff('Booking declined by partner', `${b.bookingNumber} was declined. Review refunds if payment was made.`, `/admin/bookings/${b.id}`);
      }
      const cu = db.users.find((x) => x.customerId === b.customerId);
      if (cu) notify(cu.id, decision === 'ACKNOWLEDGED' ? 'Availability confirmed' : 'Booking could not be accepted', `Update on ${b.bookingNumber}.`, `/portal/bookings/${b.id}`);
      return b;
    }),

  allocate: (id, req) =>
    respond(() => {
      const u = requireStaff();
      const b = findOr404(db.bookings, id, 'Booking');
      if (!holdsBed(b.status)) throw badRequest('Only active bookings can be re-allocated.');
      const { room, bed } = locate(b.propertyId, req.roomId, req.bedId);
      if (bed.status === 'MAINTENANCE' || bed.status === 'BLOCKED') throw conflict('This bed is not available.', 'BED_UNAVAILABLE');
      if (findBedConflicts(db.bookings, bed.id, b.moveInDate, b.moveOutDate, b.id).length) throw conflict('That bed is already allocated for an overlapping period.', 'BED_CONFLICT');
      log(b, `Re-allocated from room ${b.roomNumber}-${b.bedLabel} to room ${room.roomNumber}-${bed.label}`, u.name);
      Object.assign(b, { roomId: room.id, roomNumber: room.roomNumber, bedId: bed.id, bedLabel: bed.label });
      syncBedStatuses();
      return b;
    }),

  requestCancellation: (id, reason) =>
    respond(() => {
      const b = findOr404(db.bookings, id, 'Booking');
      const u = assertBookingAccess(b);
      if (u.role === 'PARTNER_USER') throw forbidden();
      if (!holdsBed(b.status) || b.status === 'CANCELLATION_REQUESTED') throw badRequest('This booking cannot be cancelled.');
      previousStatus.set(b.id, b.status);
      b.status = 'CANCELLATION_REQUESTED';
      b.cancellation = { requestedAt: nowIso(), reason };
      log(b, `Cancellation requested: ${reason}`, u.name);
      notifyStaff('Cancellation requested', `${b.bookingNumber} · ${b.customerName}`, `/admin/bookings/${b.id}`);
      return b;
    }),

  decideCancellation: (id, decision, note) =>
    respond(() => {
      const u = requireStaff();
      const b = findOr404(db.bookings, id, 'Booking');
      if (b.status !== 'CANCELLATION_REQUESTED' || !b.cancellation) throw badRequest('There is no pending cancellation request.');
      b.cancellation = { ...b.cancellation, decidedAt: nowIso(), decision, note };
      if (decision === 'APPROVED') {
        b.status = 'CANCELLED';
        log(b, `Cancellation approved${note ? ` — ${note}` : ''}. Refund (if any) to be processed by Finance (PD-08).`, u.name);
      } else {
        b.status = previousStatus.get(b.id) ?? 'PENDING_PAYMENT';
        log(b, `Cancellation rejected${note ? ` — ${note}` : ''}`, u.name);
        refreshBooking(b, u.name);
      }
      syncBedStatuses();
      const cu = db.users.find((x) => x.customerId === b.customerId);
      if (cu) notify(cu.id, `Cancellation ${decision.toLowerCase()}`, `Your cancellation request for ${b.bookingNumber} was ${decision.toLowerCase()}.`, `/portal/bookings/${b.id}`);
      return b;
    }),

  setMoveOutDate: (id, moveOutDate) =>
    respond(() => {
      const u = requireStaff();
      const b = findOr404(db.bookings, id, 'Booking');
      if (moveOutDate <= b.moveInDate) throw badRequest('Move-out date must be after the move-in date.');
      b.moveOutDate = moveOutDate;
      log(b, `Move-out date set to ${moveOutDate}`, u.name);
      syncBedStatuses();
      return b;
    }),

  renewals: (q) =>
    respond(() => {
      const u = requireUser();
      const customerId = u.role === 'CUSTOMER' ? u.customerId : q.customerId;
      if (u.role === 'PARTNER_USER') throw forbidden();
      const items = db.renewals.filter((r) => !customerId || r.customerId === customerId).filter((r) => matchesText(q.q, r.customerName, r.bookingNumber, r.propertyName));
      return paginate(sortBy(items, 'requestedAt,desc'), q.page, q.size);
    }),

  requestRenewal: (bookingId, requestedUntil, note) =>
    respond(() => {
      const b = findOr404(db.bookings, bookingId, 'Booking');
      const u = assertBookingAccess(b);
      if (!['CONFIRMED', 'CHECKED_IN'].includes(b.status)) throw badRequest('Only confirmed or current stays can be renewed.');
      if (db.renewals.some((r) => r.bookingId === bookingId && ['REQUESTED', 'UNDER_REVIEW'].includes(r.status))) throw conflict('A renewal request is already open for this booking.');
      const r = { id: nextId('rn'), bookingId, bookingNumber: b.bookingNumber, customerId: b.customerId, customerName: b.customerName, propertyName: b.propertyName, requestedUntil, note, status: 'REQUESTED' as const, requestedAt: nowIso() };
      db.renewals.unshift(r);
      notifyStaff('Renewal requested', `${b.customerName} · ${b.propertyName}`, '/admin/bookings?tab=renewals');
      void u;
      return r;
    }),

  decideRenewal: (id, decision, note) =>
    respond(() => {
      const u = requireStaff();
      const r = findOr404(db.renewals, id, 'Renewal request');
      const b = findOr404(db.bookings, r.bookingId, 'Booking');
      if (decision === 'APPROVED' && b.moveOutDate) {
        if (findBedConflicts(db.bookings, b.bedId, b.moveOutDate, r.requestedUntil, b.id).length) throw conflict('The bed is booked by someone else in the extension period.', 'BED_CONFLICT');
        b.moveOutDate = r.requestedUntil;
        log(b, `Stay extended to ${r.requestedUntil}`, u.name);
      }
      Object.assign(r, { status: decision, decisionNote: note, decidedAt: nowIso() });
      const cu = db.users.find((x) => x.customerId === r.customerId);
      if (cu) notify(cu.id, `Renewal ${decision.toLowerCase()}`, `Your renewal request for ${r.bookingNumber} was ${decision.toLowerCase()}.`, '/portal/renewals');
      return r;
    }),
};

export const _internal = { mockSession };
