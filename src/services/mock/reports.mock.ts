import { format, subMonths } from 'date-fns';
import type { ReportService } from '../contracts';
import { CATEGORIES } from '@/config/catalog';
import { salesProcess } from '@/config/processes';
import type { AdminDashboardSummary, Booking, GlobalSearchResult, Payment, Property, ReportFilters, ReportResult } from '@/types';
import { holdsBed } from '@/utils/bookingRules';
import { db, nowIso, requireStaff, respond, syncBedStatuses, toSummary } from './kernel';

const lastMonths = (n: number) => Array.from({ length: n }, (_, k) => format(subMonths(new Date(), n - 1 - k), 'yyyy-MM'));
const monthEnd = (m: string) => format(new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0), 'yyyy-MM-dd');
const occupiedIn = (b: Booking, m: string) => ['CHECKED_IN', 'COMPLETED', 'CANCELLATION_REQUESTED'].includes(b.status) && b.moveInDate <= monthEnd(m) && (!b.moveOutDate || b.moveOutDate >= `${m}-01`);
const pct = (v: number) => Math.round(v * 1000) / 10;

function propsFor(f: ReportFilters): Property[] {
  return db.properties.filter((p) => p.status !== 'ARCHIVED')
    .filter((p) => !f.propertyId || p.id === f.propertyId)
    .filter((p) => !f.city || p.address.city === f.city)
    .filter((p) => !f.category || p.category === f.category)
    .filter((p) => !f.ownershipType || p.ownershipType === f.ownershipType);
}

const inRange = (d: string | undefined, f: ReportFilters) => !!d && (!f.from || d.slice(0, 10) >= f.from) && (!f.to || d.slice(0, 10) <= f.to);

function monthsInRange(f: ReportFilters) {
  const all = lastMonths(12);
  return all.filter((m) => (!f.from || monthEnd(m) >= f.from) && (!f.to || `${m}-01` <= f.to)).slice(-12);
}

export const reportsMock: ReportService = {
  dashboard: () =>
    respond((): AdminDashboardSummary => {
      requireStaff();
      syncBedStatuses();
      const props = db.properties.filter((p) => p.status !== 'ARCHIVED');
      const sums = props.map(toSummary);
      const totalBeds = sums.reduce((a, s) => a + s.totalBeds, 0);
      const occupied = sums.reduce((a, s) => a + s.occupiedBeds, 0);
      const months = lastMonths(6);
      const verifiedIn = db.payments.filter((p) => p.direction === 'INCOMING' && p.status === 'VERIFIED');
      const thisMonth = months[months.length - 1]!;
      const tasks = [
        { id: 't1', label: 'Bookings awaiting partner acknowledgement', count: db.bookings.filter((b) => b.partnerAcknowledgement === 'PENDING' && holdsBed(b.status)).length, link: '/admin/bookings?status=PENDING_AVAILABILITY' },
        { id: 't2', label: 'Payments awaiting verification', count: db.payments.filter((p) => p.status === 'AWAITING_VERIFICATION').length, link: '/admin/payments?status=AWAITING_VERIFICATION' },
        { id: 't3', label: 'Cancellation requests', count: db.bookings.filter((b) => b.status === 'CANCELLATION_REQUESTED').length, link: '/admin/bookings?status=CANCELLATION_REQUESTED' },
        { id: 't4', label: 'Unassigned support tickets', count: db.tickets.filter((t) => !t.assignedTo && t.status !== 'RESOLVED').length, link: '/admin/support?status=OPEN' },
        { id: 't5', label: 'Partner availability updates to verify', count: db.availabilityUpdates.filter((a) => !a.verified).length, link: '/admin/partners' },
        { id: 't6', label: 'Sales follow-ups due', count: db.leads.reduce((a, l) => a + l.followUps.filter((f) => !f.done && f.dueAt <= nowIso()).length, 0), link: '/admin/sales' },
        { id: 't7', label: 'Renewal requests', count: db.renewals.filter((r) => r.status === 'REQUESTED').length, link: '/admin/bookings?tab=renewals' },
      ].filter((t) => t.count > 0);
      const recent = [
        ...db.bookings.map((b) => ({ id: b.id, message: `Booking ${b.bookingNumber} · ${b.customerName} · ${b.propertyName}`, at: b.createdAt, link: `/admin/bookings/${b.id}` })),
        ...db.tickets.map((t) => ({ id: t.id, message: `Ticket ${t.ticketNumber}: ${t.subject}`, at: t.createdAt, link: `/admin/support/${t.id}` })),
        ...db.leads.map((l) => ({ id: l.id, message: `Lead ${l.name} (${salesProcess.stages.find((s) => s.key === l.stage)?.label})`, at: l.updatedAt, link: `/admin/sales/${l.id}` })),
      ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
      return {
        totalProperties: props.length,
        ownedProperties: props.filter((p) => p.ownershipType === 'WITHIN').length,
        partnerProperties: props.filter((p) => p.ownershipType === 'BEYOND').length,
        totalRooms: sums.reduce((a, s) => a + s.totalRooms, 0),
        totalBeds, occupiedBeds: occupied, availableBeds: sums.reduce((a, s) => a + s.availableBeds, 0),
        occupancyRate: totalBeds ? occupied / totalBeds : 0,
        activeBookings: db.bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'CHECKED_IN').length,
        pendingBookings: db.bookings.filter((b) => ['PENDING_AVAILABILITY', 'PENDING_PAYMENT', 'PAYMENT_UNDER_VERIFICATION'].includes(b.status)).length,
        monthlyRevenueVerified: verifiedIn.filter((p) => p.paidAt?.startsWith(thisMonth)).reduce((a, p) => a + p.amount, 0),
        pendingPayments: db.payments.filter((p) => p.direction === 'INCOMING' && ['DUE', 'INITIATED', 'AWAITING_VERIFICATION'].includes(p.status)).reduce((a, p) => a + p.amount, 0),
        openTickets: db.tickets.filter((t) => t.status !== 'RESOLVED').length,
        occupancyTrend: months.map((m) => ({ month: m, occupancyRate: totalBeds ? db.bookings.filter((b) => occupiedIn(b, m)).length / totalBeds : 0 })),
        revenueTrend: months.map((m) => ({ month: m, revenue: verifiedIn.filter((p) => p.paidAt?.startsWith(m)).reduce((a, p) => a + p.amount, 0) })),
        bookingTrend: months.map((m) => ({ month: m, created: db.bookings.filter((b) => b.createdAt.startsWith(m)).length, confirmed: db.bookings.filter((b) => b.createdAt.startsWith(m) && ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status)).length })),
        propertyPerformance: sums.filter((s) => s.status === 'ACTIVE').map((s) => ({ propertyId: s.id, name: s.name, category: s.category, occupancyRate: s.totalBeds ? s.occupiedBeds / s.totalBeds : 0, revenue: verifiedIn.filter((p) => p.propertyId === s.id && p.paidAt?.startsWith(thisMonth)).reduce((a, p) => a + p.amount, 0) })).sort((a, b) => b.occupancyRate - a.occupancyRate),
        recentActivity: recent, pendingTasks: tasks, sampleData: true,
      };
    }),

  report: (key, f) =>
    respond((): ReportResult => {
      requireStaff();
      syncBedStatuses();
      const props = propsFor(f);
      const propIds = new Set(props.map((p) => p.id));
      const bookings = db.bookings.filter((b) => propIds.has(b.propertyId));
      const payments = db.payments.filter((p) => !p.propertyId || propIds.has(p.propertyId));
      const base = { key, generatedAt: nowIso(), sampleData: true };
      const months = monthsInRange(f);
      switch (key) {
        case 'occupancy': {
          const rows = props.map((p) => { const s = toSummary(p); return { property: p.name, category: CATEGORIES[p.category].label, city: p.address.city, totalBeds: s.totalBeds, occupied: s.occupiedBeds, available: s.availableBeds, occupancy: s.totalBeds ? pct(s.occupiedBeds / s.totalBeds) : 0 }; });
          const tb = rows.reduce((a, r) => a + r.totalBeds, 0), oc = rows.reduce((a, r) => a + r.occupied, 0);
          return { ...base, title: 'Occupancy Report', columns: [{ key: 'property', label: 'Property' }, { key: 'category', label: 'Category' }, { key: 'city', label: 'City' }, { key: 'totalBeds', label: 'Beds', format: 'number' }, { key: 'occupied', label: 'Occupied / reserved', format: 'number' }, { key: 'available', label: 'Available', format: 'number' }, { key: 'occupancy', label: 'Occupancy %', format: 'number' }], rows, chart: { type: 'bar', xKey: 'property', series: [{ key: 'occupancy', label: 'Occupancy %' }] }, totals: { property: 'Total', totalBeds: tb, occupied: oc, occupancy: tb ? pct(oc / tb) : 0 } };
        }
        case 'property-performance': {
          const rows = props.map((p) => { const s = toSummary(p); const rev = payments.filter((x) => x.propertyId === p.id && x.direction === 'INCOMING' && x.status === 'VERIFIED' && inRange(x.paidAt, f)).reduce((a, x) => a + x.amount, 0); return { property: p.name, ownership: p.ownershipType === 'WITHIN' ? 'Within' : 'Beyond', occupancy: s.totalBeds ? pct(s.occupiedBeds / s.totalBeds) : 0, bookings: bookings.filter((b) => b.propertyId === p.id && inRange(b.createdAt, f)).length, revenue: rev, revenuePerBed: s.totalBeds ? Math.round(rev / s.totalBeds) : 0, openTickets: db.tickets.filter((t) => t.propertyId === p.id && t.status !== 'RESOLVED').length }; });
          return { ...base, title: 'Property Performance', columns: [{ key: 'property', label: 'Property' }, { key: 'ownership', label: 'Ownership' }, { key: 'occupancy', label: 'Occupancy %', format: 'number' }, { key: 'bookings', label: 'Bookings', format: 'number' }, { key: 'revenue', label: 'Verified revenue', format: 'money' }, { key: 'revenuePerBed', label: 'Revenue / bed', format: 'money' }, { key: 'openTickets', label: 'Open tickets', format: 'number' }], rows, chart: { type: 'bar', xKey: 'property', series: [{ key: 'revenue', label: 'Verified revenue' }] } };
        }
        case 'revenue': {
          const inc = payments.filter((p) => p.direction === 'INCOMING' && p.status === 'VERIFIED');
          const rows = months.map((m) => { const mm = inc.filter((p) => p.paidAt?.startsWith(m)); const by = (t: Payment['type']) => mm.filter((p) => p.type === t).reduce((a, p) => a + p.amount, 0); return { month: m, advance: by('BOOKING_ADVANCE'), rent: by('MONTHLY_RENT'), deposit: by('DEPOSIT'), total: mm.reduce((a, p) => a + p.amount, 0) }; });
          return { ...base, title: 'Revenue Report (verified collections)', columns: [{ key: 'month', label: 'Month' }, { key: 'advance', label: 'Booking advance', format: 'money' }, { key: 'rent', label: 'Monthly rent', format: 'money' }, { key: 'deposit', label: 'Deposits', format: 'money' }, { key: 'total', label: 'Total', format: 'money' }], rows, chart: { type: 'bar', xKey: 'month', series: [{ key: 'total', label: 'Verified revenue' }] }, totals: { month: 'Total', total: rows.reduce((a, r) => a + r.total, 0) } };
        }
        case 'bookings': {
          const rows = bookings.filter((b) => inRange(b.createdAt, f)).map((b) => ({ booking: b.bookingNumber, customer: b.customerName, property: b.propertyName, moveIn: b.moveInDate, status: b.status.replace(/_/g, ' '), source: b.source, rent: b.monthlyRent, created: b.createdAt.slice(0, 10) }));
          return { ...base, title: 'Booking Report', columns: [{ key: 'booking', label: 'Booking' }, { key: 'customer', label: 'Customer' }, { key: 'property', label: 'Property' }, { key: 'moveIn', label: 'Move-in', format: 'date' }, { key: 'status', label: 'Status' }, { key: 'source', label: 'Source' }, { key: 'rent', label: 'Monthly rent', format: 'money' }, { key: 'created', label: 'Created', format: 'date' }], rows };
        }
        case 'customers': {
          const ids = new Set(bookings.map((b) => b.customerId));
          const rows = db.customers.filter((c) => ids.has(c.id)).map((c) => { const cb = bookings.filter((b) => b.customerId === c.id); return { customer: `${c.firstName} ${c.lastName}`, segment: c.segment, occupation: c.occupation, organisation: c.organisation ?? '—', bookings: cb.length, current: cb.find((b) => b.status === 'CHECKED_IN')?.propertyName ?? '—' }; });
          return { ...base, title: 'Customer Report', columns: [{ key: 'customer', label: 'Customer' }, { key: 'segment', label: 'Segment' }, { key: 'occupation', label: 'Occupation' }, { key: 'organisation', label: 'Institution / employer' }, { key: 'bookings', label: 'Bookings', format: 'number' }, { key: 'current', label: 'Current property' }], rows };
        }
        case 'partners': {
          const rows = db.partners.map((p) => { const pp = db.properties.filter((x) => x.partnerId === p.id && propIds.has(x.id)).map(toSummary); const beds = pp.reduce((a, s) => a + s.totalBeds, 0); const occ = pp.reduce((a, s) => a + s.occupiedBeds, 0); return { partner: p.displayName, status: p.status, properties: pp.length, beds, occupancy: beds ? pct(occ / beds) : 0, openIssues: db.issues.filter((i) => i.partnerId === p.id && i.status !== 'RESOLVED').length, agreementEnds: p.agreement?.endDate ?? '—', renewal: p.renewal.status.replace(/_/g, ' ') }; });
          return { ...base, title: 'Partner Report', columns: [{ key: 'partner', label: 'Partner' }, { key: 'status', label: 'Status' }, { key: 'properties', label: 'Properties', format: 'number' }, { key: 'beds', label: 'Beds', format: 'number' }, { key: 'occupancy', label: 'Occupancy %', format: 'number' }, { key: 'openIssues', label: 'Open issues', format: 'number' }, { key: 'agreementEnds', label: 'Agreement ends', format: 'date' }, { key: 'renewal', label: 'Renewal' }], rows };
        }
        case 'payments': {
          const rows = payments.filter((p) => inRange(p.paidAt ?? p.dueDate ?? p.createdAt, f)).map((p) => ({ payment: p.paymentNumber, type: p.type.replace(/_/g, ' '), direction: p.direction, party: p.customerName ?? p.partnerName ?? '—', amount: p.amount, status: p.status.replace(/_/g, ' '), date: (p.paidAt ?? p.dueDate ?? p.createdAt).slice(0, 10), simulated: p.simulated ? 'Yes' : 'No' }));
          return { ...base, title: 'Payment Report', columns: [{ key: 'payment', label: 'Payment' }, { key: 'type', label: 'Type' }, { key: 'direction', label: 'Direction' }, { key: 'party', label: 'Customer / partner' }, { key: 'amount', label: 'Amount', format: 'money' }, { key: 'status', label: 'Status' }, { key: 'date', label: 'Date', format: 'date' }, { key: 'simulated', label: 'Simulated' }], rows };
        }
        case 'sales-conversion': {
          const leads = db.leads.filter((l) => inRange(l.createdAt, f));
          const rows = salesProcess.stages.map((s, i) => { const reached = leads.filter((l) => salesProcess.stages.findIndex((x) => x.key === l.stage) >= i || l.outcome === 'WON').length; return { stage: s.label, reached, conversion: leads.length ? pct(reached / leads.length) : 0, lost: leads.filter((l) => l.outcome === 'LOST' && l.stage === s.key).length }; });
          return { ...base, title: 'Sales Conversion (funnel)', columns: [{ key: 'stage', label: 'Stage' }, { key: 'reached', label: 'Leads reached', format: 'number' }, { key: 'conversion', label: '% of leads', format: 'number' }, { key: 'lost', label: 'Lost at stage', format: 'number' }], rows, chart: { type: 'bar', xKey: 'stage', series: [{ key: 'reached', label: 'Leads reached' }] } };
        }
        case 'support': {
          const tickets = db.tickets.filter((t) => propIds.has(t.propertyId) && inRange(t.createdAt, f));
          const cats = [...new Set(tickets.map((t) => t.category))];
          const rows = cats.map((c) => { const ts = tickets.filter((t) => t.category === c); const res = ts.filter((t) => t.resolvedAt); const hrs = res.map((t) => (Date.parse(t.resolvedAt!) - Date.parse(t.createdAt)) / 3.6e6); const rated = ts.filter((t) => t.feedback); return { category: c.replace(/_/g, ' '), total: ts.length, open: ts.filter((t) => t.status !== 'RESOLVED').length, resolved: res.length, avgResolutionHours: hrs.length ? Math.round(hrs.reduce((a, h) => a + Math.max(0, h), 0) / hrs.length) : null, csat: rated.length ? Math.round((rated.reduce((a, t) => a + t.feedback!.rating, 0) / rated.length) * 10) / 10 : null }; });
          return { ...base, title: 'Support Performance', columns: [{ key: 'category', label: 'Category' }, { key: 'total', label: 'Tickets', format: 'number' }, { key: 'open', label: 'Open', format: 'number' }, { key: 'resolved', label: 'Resolved', format: 'number' }, { key: 'avgResolutionHours', label: 'Avg resolution (h)', format: 'number' }, { key: 'csat', label: 'CSAT (1–5)', format: 'number' }], rows, chart: { type: 'bar', xKey: 'category', series: [{ key: 'total', label: 'Tickets' }] } };
        }
      }
    }),

  search: (q) =>
    respond((): GlobalSearchResult[] => {
      requireStaff();
      const n = q.trim().toLowerCase();
      if (n.length < 2) return [];
      const has = (...f: (string | undefined)[]) => f.some((x) => x?.toLowerCase().includes(n));
      return [
        ...db.properties.filter((p) => has(p.name, p.address.locality)).map((p) => ({ type: 'property' as const, id: p.id, title: p.name, subtitle: `${p.address.locality}, ${p.address.city}`, link: `/admin/properties/${p.id}` })),
        ...db.bookings.filter((b) => has(b.bookingNumber, b.customerName)).map((b) => ({ type: 'booking' as const, id: b.id, title: b.bookingNumber, subtitle: `${b.customerName} · ${b.propertyName}`, link: `/admin/bookings/${b.id}` })),
        ...db.leads.filter((l) => has(l.name, l.phone, l.code)).map((l) => ({ type: 'lead' as const, id: l.id, title: l.name, subtitle: `Lead ${l.code}`, link: `/admin/sales/${l.id}` })),
        ...db.tickets.filter((t) => has(t.ticketNumber, t.subject)).map((t) => ({ type: 'ticket' as const, id: t.id, title: t.ticketNumber, subtitle: t.subject, link: `/admin/support/${t.id}` })),
        ...db.partners.filter((p) => has(p.displayName, p.businessName)).map((p) => ({ type: 'partner' as const, id: p.id, title: p.displayName, subtitle: p.city, link: `/admin/partners/${p.id}` })),
      ].slice(0, 12);
    }),
};
