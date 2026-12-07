import { format, subMonths } from 'date-fns';
import type { PropertyService } from '../contracts';
import type { Property, Room } from '@/types';
import { holdsBed } from '@/utils/bookingRules';
import {
  assertPartnerAccess, badRequest, bedFreeOn, conflict, db, findOr404, forbidden, mockSession, nextId, notFound, nowIso, requireStaff, respond,
  roomsOf, syncBedStatuses, toDetail, toSummary,
} from './kernel';
import { matchesText, paginate, sortBy } from '@/mocks/db';

const isPublicVisible = (p: Property) => p.status === 'ACTIVE' && p.salesReady;

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function canSeeAll() {
  const u = mockSession.user();
  return !!u && u.role !== 'CUSTOMER' && u.role !== 'PARTNER_USER';
}

function assertCanEditProperty(p: Property) {
  const u = requireStaff();
  if (u.role === 'PROPERTY_MANAGER' && u.propertyIds && !u.propertyIds.includes(p.id)) throw forbidden();
}

export const propertiesMock: PropertyService = {
  list: (q) =>
    respond(() => {
      syncBedStatuses();
      const user = mockSession.user();
      let items = db.properties.filter((p) => {
        if (q.partnerId) {
          if (user?.role === 'PARTNER_USER' && user.partnerId !== q.partnerId) return false;
          return p.partnerId === q.partnerId;
        }
        if (user?.role === 'PARTNER_USER') return p.partnerId === user.partnerId;
        return canSeeAll() && !q.salesReadyOnly ? true : isPublicVisible(p);
      });
      if (!q.status) items = items.filter((p) => p.status !== 'ARCHIVED' || !canSeeAll());
      let summaries = items
        .filter((p) => matchesText(q.q, p.name, p.address.locality, p.address.city))
        .filter((p) => !q.city || p.address.city === q.city)
        .filter((p) => !q.locality || p.address.locality === q.locality)
        .filter((p) => !q.ownershipType || p.ownershipType === q.ownershipType)
        .filter((p) => !q.category || p.category === q.category)
        .filter((p) => !q.status || p.status === q.status)
        .filter((p) => !q.genderPolicy || p.genderPolicy === q.genderPolicy || p.genderPolicy === 'CO_LIVING')
        .filter((p) => !q.amenities?.length || q.amenities.every((a) => p.amenities.includes(a)))
        .map(toSummary);
      if (q.minPrice != null) summaries = summaries.filter((s) => roomsOf(s.id).some((r) => r.monthlyRent >= q.minPrice!));
      if (q.maxPrice != null) summaries = summaries.filter((s) => roomsOf(s.id).some((r) => r.monthlyRent <= q.maxPrice!));
      if (q.sharing) summaries = summaries.filter((s) => s.sharingOptions.includes(q.sharing!));
      if (q.availableOnly || q.moveInDate) {
        const date = q.moveInDate ?? new Date().toISOString().slice(0, 10);
        summaries = summaries.filter((s) => roomsOf(s.id).some((r) => r.beds.some((b) => bedFreeOn(b.id, b.status, date))));
      }
      return paginate(sortBy(summaries, q.sort ?? 'name,asc'), q.page, q.size ?? 12);
    }),

  get: (idOrSlug) =>
    respond(() => {
      syncBedStatuses();
      const p = db.properties.find((x) => x.id === idOrSlug || x.slug === idOrSlug);
      if (!p) throw notFound('Property');
      const u = mockSession.user();
      if (u?.role === 'PARTNER_USER' && p.partnerId !== u.partnerId) throw forbidden();
      if (!canSeeAll() && u?.role !== 'PARTNER_USER' && !isPublicVisible(p)) throw notFound('Property');
      return toDetail(p);
    }),

  locations: () =>
    respond(() => {
      const map = new Map<string, Set<string>>();
      db.properties.filter(isPublicVisible).forEach((p) => {
        if (!map.has(p.address.city)) map.set(p.address.city, new Set());
        map.get(p.address.city)!.add(p.address.locality);
      });
      return [...map].map(([city, set]) => ({ city, localities: [...set].sort() }));
    }),

  create: (input) =>
    respond(() => {
      requireStaff();
      const p: Property = { ...input, id: nextId('p'), slug: `${slugify(input.name)}-${Date.now().toString(36).slice(-4)}`, salesReady: false, documents: [], createdAt: nowIso(), updatedAt: nowIso() };
      if (p.ownershipType === 'BEYOND' && !p.partnerId) throw badRequest('Partner properties must be linked to a partner.');
      db.properties.push(p);
      if (p.partnerId) db.partners.find((x) => x.id === p.partnerId)?.propertyIds.push(p.id);
      return p;
    }),

  update: (id, input) =>
    respond(() => {
      const p = findOr404(db.properties, id, 'Property');
      assertCanEditProperty(p);
      if (input.ownershipType === 'BEYOND' && !input.partnerId) throw badRequest('Partner properties must be linked to a partner.');
      Object.assign(p, input, { updatedAt: nowIso() });
      return p;
    }),

  archive: (id) =>
    respond(() => {
      const p = findOr404(db.properties, id, 'Property');
      assertCanEditProperty(p);
      if (db.bookings.some((b) => b.propertyId === id && holdsBed(b.status))) throw conflict('This property has active bookings. Close or move them before archiving.', 'HAS_ACTIVE_BOOKINGS');
      p.status = 'ARCHIVED';
      p.salesReady = false;
      p.updatedAt = nowIso();
      return p;
    }),

  remove: (id) =>
    respond(() => {
      const p = findOr404(db.properties, id, 'Property');
      assertCanEditProperty(p);
      if (db.bookings.some((b) => b.propertyId === id)) throw conflict('Properties with booking history cannot be deleted. Archive it instead.', 'HAS_HISTORY');
      db.properties.splice(db.properties.indexOf(p), 1);
      db.rooms = db.rooms.filter((r) => r.propertyId !== id);
    }),

  setSalesReady: (id, salesReady) =>
    respond(() => {
      const p = findOr404(db.properties, id, 'Property');
      assertCanEditProperty(p);
      if (salesReady) {
        const rooms = roomsOf(id);
        if (p.status !== 'ACTIVE') throw badRequest('Only active properties can be marked sales-ready.');
        if (!rooms.length) throw badRequest('Add rooms and beds before marking the property sales-ready.');
        if (!p.images.length) throw badRequest('Add approved photos before marking the property sales-ready.');
      }
      p.salesReady = salesReady;
      p.updatedAt = nowIso();
      return p;
    }),

  addRoom: (propertyId, input) =>
    respond(() => {
      const p = findOr404(db.properties, propertyId, 'Property');
      assertCanEditProperty(p);
      if (roomsOf(propertyId).some((r) => r.roomNumber === input.roomNumber)) throw conflict(`Room ${input.roomNumber} already exists.`);
      const { bedCount, ...rest } = input;
      const id = nextId('r');
      const room: Room = { ...rest, id, propertyId, beds: Array.from({ length: bedCount }, (_, i) => ({ id: `${id}-b${i + 1}`, roomId: id, label: String.fromCharCode(65 + i), status: 'AVAILABLE' })) };
      db.rooms.push(room);
      return room;
    }),

  updateRoom: (propertyId, roomId, input) =>
    respond(() => {
      assertCanEditProperty(findOr404(db.properties, propertyId, 'Property'));
      const room = findOr404(db.rooms, roomId, 'Room');
      if (roomsOf(propertyId).some((r) => r.id !== roomId && r.roomNumber === input.roomNumber)) throw conflict(`Room ${input.roomNumber} already exists.`);
      Object.assign(room, input);
      return room;
    }),

  deleteRoom: (propertyId, roomId) =>
    respond(() => {
      assertCanEditProperty(findOr404(db.properties, propertyId, 'Property'));
      const room = findOr404(db.rooms, roomId, 'Room');
      if (db.bookings.some((b) => b.roomId === roomId && holdsBed(b.status))) throw conflict('This room has active bookings and cannot be deleted.');
      db.rooms.splice(db.rooms.indexOf(room), 1);
    }),

  addBed: (propertyId, roomId, label) =>
    respond(() => {
      assertCanEditProperty(findOr404(db.properties, propertyId, 'Property'));
      const room = findOr404(db.rooms, roomId, 'Room');
      if (room.beds.some((b) => b.label === label)) throw conflict(`Bed ${label} already exists in this room.`);
      const bed = { id: nextId('bed'), roomId, label, status: 'AVAILABLE' as const };
      room.beds.push(bed);
      return bed;
    }),

  setBedStatus: (propertyId, bedId, status) =>
    respond(() => {
      assertCanEditProperty(findOr404(db.properties, propertyId, 'Property'));
      const bed = roomsOf(propertyId).flatMap((r) => r.beds).find((b) => b.id === bedId);
      if (!bed) throw notFound('Bed');
      if ((status === 'MAINTENANCE' || status === 'BLOCKED' || status === 'AVAILABLE') && db.bookings.some((b) => b.bedId === bedId && holdsBed(b.status))) {
        throw conflict('This bed is held by an active booking. Re-allocate the booking first.', 'BED_IN_USE');
      }
      if (status === 'OCCUPIED' || status === 'RESERVED') throw badRequest('Occupied/reserved is set automatically from bookings.');
      bed.status = status;
      return bed;
    }),

  availability: (propertyId, moveInDate) =>
    respond(() => {
      syncBedStatuses();
      const date = moveInDate ?? new Date().toISOString().slice(0, 10);
      return roomsOf(propertyId).map((r) => ({
        ...r,
        beds: r.beds.map((b) => ({ ...b, status: bedFreeOn(b.id, b.status, date) ? 'AVAILABLE' as const : b.status === 'AVAILABLE' ? 'RESERVED' as const : b.status })),
      }));
    }),

  performance: (propertyId) =>
    respond(() => {
      syncBedStatuses();
      const p = findOr404(db.properties, propertyId, 'Property');
      if (p.partnerId) assertPartnerAccess(p.partnerId); else requireStaff();
      const s = toSummary(p);
      const bookings = db.bookings.filter((b) => b.propertyId === propertyId);
      const pays = db.payments.filter((x) => x.propertyId === propertyId && x.direction === 'INCOMING' && x.status === 'VERIFIED');
      const monthly = Array.from({ length: 6 }, (_, k) => {
        const m = subMonths(new Date(), 5 - k);
        const key = format(m, 'yyyy-MM');
        const end = format(new Date(m.getFullYear(), m.getMonth() + 1, 0), 'yyyy-MM-dd');
        const occ = bookings.filter((b) => ['CHECKED_IN', 'COMPLETED', 'CANCELLATION_REQUESTED'].includes(b.status) && b.moveInDate <= end && (!b.moveOutDate || b.moveOutDate >= `${key}-01`)).length;
        return { month: key, occupancyRate: s.totalBeds ? occ / s.totalBeds : 0, revenue: pays.filter((x) => x.paidAt?.startsWith(key)).reduce((a, x) => a + x.amount, 0) };
      });
      return {
        propertyId, totalBeds: s.totalBeds, occupiedBeds: s.occupiedBeds, occupancyRate: s.totalBeds ? s.occupiedBeds / s.totalBeds : 0,
        activeBookings: bookings.filter((b) => holdsBed(b.status)).length, revenueVerified: pays.reduce((a, x) => a + x.amount, 0),
        openTickets: db.tickets.filter((t) => t.propertyId === propertyId && t.status !== 'RESOLVED').length, monthly,
      };
    }),

  updateDocumentStatus: (propertyId, documentId, status) =>
    respond(() => {
      const u = requireStaff();
      const p = findOr404(db.properties, propertyId, 'Property');
      const d = findOr404(p.documents, documentId, 'Document');
      d.status = status;
      if (status === 'VERIFIED') { d.verifiedAt = nowIso(); d.verifiedBy = u.name; }
      return d;
    }),
};
