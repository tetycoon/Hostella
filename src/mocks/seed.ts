/**
 * Deterministic SAMPLE data for development. All names, addresses, prices and
 * contacts are fictional. Rents for Within properties stay inside the
 * illustrative per-bed ranges from the investor deck; everything else is
 * placeholder and flagged `isSample` / labelled in the UI.
 */
import { addDays, addMonths, format, startOfMonth, subDays, subMonths } from 'date-fns';
import {
  customerOnboardingProcess, customerRelationshipProcess, partnerOnboardingProcess,
  partnerRelationshipProcess, salesProcess, type ProcessDefinition,
} from '@/config/processes';
import type {
  Activity, AppNotification, AvailabilityUpdate, Bed, Booking, CommissionStatement, CrmStage, Customer,
  CustomerOnboardingStage, DocumentRef, EmployeeRef, Lead, LeadSource, OnboardingCase, Partner, PartnerIssue,
  PartnerLead, PartnerOnboardingStage, Payment, Property, PropertyCategory, RenewalRequest, Room, RoomTier,
  SalesStage, StageProgress, Ticket, TicketCategory, TicketPriority, TicketStatus, User, VisitStatus,
} from '@/types';
import type { MockDb } from './db';

/* ---------- deterministic PRNG ---------- */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261207);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!;
const between = (min: number, max: number) => Math.round(min + rand() * (max - min));
const round500 = (v: number) => Math.round(v / 500) * 500;

const TODAY = new Date();
const iso = (d: Date) => d.toISOString();
const day = (d: Date) => format(d, 'yyyy-MM-dd');

/* ---------- images (Unsplash, development placeholders) ---------- */
const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`;
const IMAGE_POOL = [
  U('1522708323590-d24dbb6b0267'), U('1502672260266-1c1ef2d93688'), U('1560448204-e02f11c3d0e2'),
  U('1555854877-bab0e564b8d5'), U('1505693416388-ac5ce068fe85'), U('1586023492125-27b2c045efd7'),
  U('1493809842364-78817add7ffb'), U('1540518614846-7eded433c457'), U('1631049307264-da0ec9d70304'),
  U('1618773928121-c32242e63f39'), U('1554995207-c18c203602cb'), U('1598928506311-c55ded91a20c'),
];

/* ---------- process helpers ---------- */
export function buildStages<K extends string>(process: ProcessDefinition<K>, current: K, opts: { allDone?: boolean } = {}): StageProgress<K>[] {
  const idx = process.stages.findIndex((s) => s.key === current);
  return process.stages.map((s, i) => {
    const done = opts.allDone || i < idx;
    return {
      stage: s.key,
      status: done ? 'COMPLETED' : i === idx ? 'IN_PROGRESS' : 'NOT_STARTED',
      startedAt: i <= idx ? iso(subDays(TODAY, (idx - i) * 3 + 2)) : undefined,
      completedAt: done ? iso(subDays(TODAY, (idx - i) * 3)) : undefined,
      checklist: s.checklist.map((label, j) => ({
        id: `${s.key.toLowerCase()}-${j + 1}`,
        label,
        done: done || (i === idx && j < Math.floor(s.checklist.length / 2)),
      })),
    };
  });
}

const act = (message: string, by: string, daysAgo: number, type: Activity['type'] = 'NOTE'): Activity => ({
  id: `act-${Math.floor(rand() * 1e9).toString(36)}`, type, message, by, at: iso(subDays(TODAY, daysAgo)),
});

/* ---------- people ---------- */
const STAFF: { id: string; name: string; role: User['role']; email: string }[] = [
  { id: 'u-sa', name: 'Aarav Mehta', role: 'SUPER_ADMIN', email: 'superadmin@hostella.test' },
  { id: 'u-ad', name: 'Nisha Rao', role: 'ADMIN', email: 'admin@hostella.test' },
  { id: 'u-om', name: 'Karthik Iyer', role: 'OPERATIONS_MANAGER', email: 'ops@hostella.test' },
  { id: 'u-sm', name: 'Priya Nair', role: 'SALES_MANAGER', email: 'salesmanager@hostella.test' },
  { id: 'u-se', name: 'Rohan Das', role: 'SALES_EXECUTIVE', email: 'sales@hostella.test' },
  { id: 'u-se2', name: 'Meera Kulkarni', role: 'SALES_EXECUTIVE', email: 'sales2@hostella.test' },
  { id: 'u-cs', name: 'Fatima Sheikh', role: 'CUSTOMER_SUPPORT', email: 'support@hostella.test' },
  { id: 'u-fm', name: 'Vikram Shah', role: 'FINANCE_MANAGER', email: 'finance@hostella.test' },
  { id: 'u-pm', name: 'Anjali Menon', role: 'PROPERTY_MANAGER', email: 'propertymanager@hostella.test' },
];
const emp = (id: string): EmployeeRef => ({ id, name: STAFF.find((s) => s.id === id)!.name });

const FIRST = ['Aditi', 'Rahul', 'Sneha', 'Arjun', 'Kavya', 'Ishaan', 'Diya', 'Varun', 'Ananya', 'Siddharth', 'Pooja', 'Nikhil', 'Riya', 'Aditya', 'Tanvi', 'Harsh', 'Shreya', 'Kunal', 'Neha', 'Yash', 'Simran', 'Akash', 'Ira', 'Manav'];
const LAST = ['Sharma', 'Reddy', 'Patel', 'Gupta', 'Joshi', 'Pillai', 'Bose', 'Kapoor', 'Verma', 'Hegde', 'Chatterjee', 'Singh', 'Desai', 'Malhotra', 'Naidu', 'Banerjee'];
const ORGS_STUDENT = ['Sample Institute of Technology', 'Sample School of Design', 'Sample Business School', 'Sample Coaching Centre'];
const ORGS_PRO = ['Sample Tech Pvt Ltd', 'Sample Analytics LLP', 'Sample Fintech', 'Sample Consulting'];

/* ---------- property definitions ---------- */
interface PropDef {
  id: string; slug: string; name: string; category: PropertyCategory; locality: string; city: string; state: string; pincode: string;
  status: Property['status']; salesReady: boolean; partnerId?: string; rooms: number; gender: Property['genderPolicy'];
  rent: Record<RoomTier, [number, number]>; luxuryShare: number; occupancy: number; manager: string;
}

const PROP_DEFS: PropDef[] = [
  { id: 'p-select-kor', slug: 'hostella-select-koramangala', name: 'Hostella Select · Koramangala', category: 'SELECT', locality: 'Koramangala', city: 'Bengaluru', state: 'Karnataka', pincode: '560034', status: 'ACTIVE', salesReady: true, rooms: 10, gender: 'CO_LIVING', rent: { COMFORT: [13000, 15000], LUXURY: [17000, 20000] }, luxuryShare: 0.3, occupancy: 0.78, manager: 'Anjali Menon' },
  { id: 'p-go-hsr', slug: 'hostella-go-hsr-layout', name: 'Hostella Go · HSR Layout', category: 'GO', locality: 'HSR Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560102', status: 'ACTIVE', salesReady: true, rooms: 10, gender: 'MALE', rent: { COMFORT: [13000, 14000], LUXURY: [17000, 17500] }, luxuryShare: 0.1, occupancy: 0.72, manager: 'Anjali Menon' },
  { id: 'p-chapters-ind', slug: 'hostella-chapters-indiranagar', name: 'Hostella Chapters · Indiranagar', category: 'CHAPTERS', locality: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', status: 'ACTIVE', salesReady: true, rooms: 8, gender: 'FEMALE', rent: { COMFORT: [14000, 15000], LUXURY: [18000, 20000] }, luxuryShare: 0.5, occupancy: 0.64, manager: 'Anjali Menon' },
  { id: 'p-circle-maple', slug: 'maple-nest-residency', name: 'Maple Nest Residency', category: 'CIRCLE', locality: 'Electronic City', city: 'Bengaluru', state: 'Karnataka', pincode: '560100', status: 'ACTIVE', salesReady: true, partnerId: 'pt-maple', rooms: 9, gender: 'CO_LIVING', rent: { COMFORT: [9500, 11500], LUXURY: [13000, 14500] }, luxuryShare: 0.2, occupancy: 0.7, manager: 'Partner-managed' },
  { id: 'p-circle-cedar', slug: 'cedar-court-stays', name: 'Cedar Court Stays', category: 'CIRCLE', locality: 'Marathahalli', city: 'Bengaluru', state: 'Karnataka', pincode: '560037', status: 'ACTIVE', salesReady: true, partnerId: 'pt-maple', rooms: 7, gender: 'FEMALE', rent: { COMFORT: [10000, 12000], LUXURY: [14000, 15000] }, luxuryShare: 0.2, occupancy: 0.6, manager: 'Partner-managed' },
  { id: 'p-coll-commons', slug: 'the-commons-hinjewadi', name: 'The Commons Hinjewadi', category: 'COLLECTIVE', locality: 'Hinjewadi', city: 'Pune', state: 'Maharashtra', pincode: '411057', status: 'ACTIVE', salesReady: true, partnerId: 'pt-commons', rooms: 9, gender: 'CO_LIVING', rent: { COMFORT: [9000, 11000], LUXURY: [12500, 14000] }, luxuryShare: 0.25, occupancy: 0.66, manager: 'Partner-managed' },
  { id: 'p-circle-oak', slug: 'oakwood-viman-nagar', name: 'Oakwood Viman Nagar', category: 'CIRCLE', locality: 'Viman Nagar', city: 'Pune', state: 'Maharashtra', pincode: '411014', status: 'ONBOARDING', salesReady: false, partnerId: 'pt-commons', rooms: 6, gender: 'MALE', rent: { COMFORT: [9500, 10500], LUXURY: [12500, 13000] }, luxuryShare: 0.15, occupancy: 0, manager: 'Partner-managed' },
];

const BASE_AMENITIES = ['High-speed Wi-Fi', 'Power backup', 'RO water', 'Laundry', 'Scheduled housekeeping', 'Secure access', 'CCTV', 'Fully furnished', 'Common lounge'];
const EXTRA_AMENITIES = ['Fitness access', 'Study / work area', 'Recreation area', 'Meals', 'Air conditioning', 'Attached bathroom', 'Parking'];
const HOUSE_RULES = [
  'Visitors are welcome in common areas between 9 AM and 9 PM.',
  'Quiet hours from 10:30 PM to 7 AM.',
  'Smoking, alcohol and illegal substances are not permitted on the premises.',
  'Keep shared spaces clean after use.',
  'Report maintenance issues through the Hostella app or support desk.',
  'Valid government ID is required at check-in.',
];
const FACILITIES = ['24×7 security', 'Daily housekeeping of common areas', 'Weekly room cleaning', 'Washing machines', 'Refrigerator & microwave in pantry', 'Power backup for lights and Wi-Fi'];

function docs(prefix: string, names: [string, string][]): DocumentRef[] {
  return names.map(([name, category], i) => ({
    id: `${prefix}-doc-${i + 1}`, name, category, status: i === names.length - 1 ? 'SUBMITTED' : 'VERIFIED', uploadedAt: iso(subDays(TODAY, 40 + i)),
  }));
}

export function buildSeed(): MockDb {
  const properties: Property[] = [];
  const rooms: Room[] = [];

  for (const def of PROP_DEFS) {
    const imgStart = between(0, IMAGE_POOL.length - 1);
    const images = [0, 1, 2, 3, 4].map((k) => ({ id: `${def.id}-img-${k}`, url: IMAGE_POOL[(imgStart + k) % IMAGE_POOL.length]!, caption: ['Room', 'Common lounge', 'Bedroom', 'Living area', 'Interiors'][k], isCover: k === 0 }));
    const amenities = [...BASE_AMENITIES, ...EXTRA_AMENITIES.filter(() => rand() > 0.45)];
    const within = ['SELECT', 'GO', 'CHAPTERS'].includes(def.category);
    properties.push({
      id: def.id, slug: def.slug, name: def.name, ownershipType: within ? 'WITHIN' : 'BEYOND', category: def.category,
      status: def.status, salesReady: def.salesReady,
      shortDescription: within
        ? `Fully furnished rooms with consistent layouts in ${def.locality}, run to the Hostella standard.`
        : `A curated partner property in ${def.locality} with the Hostella service experience.`,
      description: `${def.name} offers fully furnished rooms designed for extended stays, reliable utilities and high-speed internet, scheduled housekeeping and well-maintained common spaces for study, work and relaxation. Clear house rules keep the environment balanced for students and working professionals.\n\nThis is sample content for development.`,
      address: { line1: `${between(10, 220)}, Sample Street ${between(1, 9)}`, locality: def.locality, city: def.city, state: def.state, pincode: def.pincode },
      genderPolicy: def.gender, images, amenities, facilities: FACILITIES, houseRules: HOUSE_RULES,
      nearbyLandmarks: [
        { name: 'Metro / bus stop (sample)', distance: `${between(2, 9) * 100} m` },
        { name: 'Tech park (sample)', distance: `${between(1, 6)}.${between(0, 9)} km` },
        { name: 'College campus (sample)', distance: `${between(1, 5)}.${between(0, 9)} km` },
        { name: 'Supermarket (sample)', distance: `${between(1, 8) * 100} m` },
      ],
      partnerId: def.partnerId, managerName: def.manager,
      documents: within
        ? docs(def.id, [['Lease agreement', 'Lease'], ['Fire safety certificate', 'Compliance'], ['Trade licence', 'Compliance']])
        : docs(def.id, [['Partner agreement', 'Agreement'], ['Property ownership proof', 'Ownership'], ['Fire safety certificate', 'Compliance']]),
      createdAt: iso(subMonths(TODAY, 8)), updatedAt: iso(subDays(TODAY, between(1, 20))), isSample: true,
    });

    for (let r = 0; r < def.rooms; r++) {
      const tier: RoomTier = rand() < def.luxuryShare ? 'LUXURY' : 'COMFORT';
      const sharing = (tier === 'LUXURY' ? pick([1, 2, 2] as const) : pick([2, 2, 3] as const)) as 1 | 2 | 3;
      const [lo, hi] = def.rent[tier];
      const rent = round500(between(lo, hi) - (sharing === 3 ? 500 : 0) + (sharing === 1 ? 1000 : 0));
      const roomId = `${def.id}-r${r + 1}`;
      const beds: Bed[] = Array.from({ length: sharing }, (_, b) => ({ id: `${roomId}-b${b + 1}`, roomId, label: String.fromCharCode(65 + b), status: 'AVAILABLE' }));
      rooms.push({
        id: roomId, propertyId: def.id, roomNumber: `${Math.floor(r / 4) + 1}0${(r % 4) + 1}`, floor: Math.floor(r / 4) + 1,
        sharing, tier, monthlyRent: rent, deposit: rent, beds,
        features: tier === 'LUXURY' ? ['Attached bathroom', 'Air conditioning', 'Study desk', 'Wardrobe'] : ['Study desk', 'Wardrobe', rand() > 0.5 ? 'Attached bathroom' : 'Shared bathroom'],
      });
    }
  }
  // One bed under maintenance for realism
  rooms[3]!.beds[0]!.status = 'MAINTENANCE';

  /* ---------- partners ---------- */
  const partners: Partner[] = [
    {
      id: 'pt-maple', code: 'PTR-0001', businessName: 'Maple Living Spaces Pvt Ltd (sample)', displayName: 'Maple Living', status: 'ACTIVE', city: 'Bengaluru',
      contacts: [
        { id: 'pc-1', name: 'Suresh Gowda', role: 'Owner', phone: '+91 90000 00001', email: 'owner@maple.test', isPrimary: true },
        { id: 'pc-2', name: 'Lakshmi Prasad', role: 'Property caretaker', phone: '+91 90000 00002', isPrimary: false },
      ],
      agreement: { id: 'ag-1', reference: 'AGR-2026-001', startDate: day(subMonths(TODAY, 7)), endDate: day(addMonths(TODAY, 2)), status: 'EXPIRING', commercialTerms: 'Sample terms — commission model pending (PD-06).', documents: docs('ag-1', [['Signed partner agreement', 'Agreement']]) },
      propertyIds: ['p-circle-maple', 'p-circle-cedar'],
      relationshipStages: buildStages(partnerRelationshipProcess, 'REVIEW'),
      renewal: { status: 'DUE_SOON', reminderDate: day(addDays(TODAY, 14)), notes: 'Agreement ends in ~2 months.' },
      reviews: [{ id: 'rv-1', period: format(subMonths(TODAY, 1), 'yyyy-MM'), rating: 4, summary: 'Good responsiveness; housekeeping consistency needs follow-up.', reviewedBy: 'Karthik Iyer', at: iso(subDays(TODAY, 12)) }],
      bankDetailsOnFile: true, createdAt: iso(subMonths(TODAY, 7)),
    },
    {
      id: 'pt-commons', code: 'PTR-0002', businessName: 'Commons Hospitality LLP (sample)', displayName: 'Commons Hospitality', status: 'ACTIVE', city: 'Pune',
      contacts: [{ id: 'pc-3', name: 'Rajesh Kulkarni', role: 'Managing partner', phone: '+91 90000 00003', email: 'partner@commons.test', isPrimary: true }],
      agreement: { id: 'ag-2', reference: 'AGR-2026-002', startDate: day(subMonths(TODAY, 5)), endDate: day(addMonths(TODAY, 7)), status: 'ACTIVE', commercialTerms: 'Sample terms — commission model pending (PD-06).', documents: docs('ag-2', [['Signed partner agreement', 'Agreement']]) },
      propertyIds: ['p-coll-commons', 'p-circle-oak'],
      relationshipStages: buildStages(partnerRelationshipProcess, 'PERFORMANCE'),
      renewal: { status: 'NOT_DUE' }, reviews: [], bankDetailsOnFile: true, createdAt: iso(subMonths(TODAY, 5)),
    },
  ];

  /* ---------- users ---------- */
  const users: User[] = [
    ...STAFF.map((s) => ({ id: s.id, name: s.name, email: s.email, role: s.role, status: 'ACTIVE' as const, createdAt: iso(subMonths(TODAY, 9)), lastLoginAt: iso(subDays(TODAY, between(0, 5))), propertyIds: s.role === 'PROPERTY_MANAGER' ? ['p-select-kor', 'p-go-hsr', 'p-chapters-ind'] : undefined })),
    { id: 'u-pt1', name: 'Suresh Gowda', email: 'partner@maple.test', role: 'PARTNER_USER', status: 'ACTIVE', partnerId: 'pt-maple', createdAt: iso(subMonths(TODAY, 7)) },
    { id: 'u-pt2', name: 'Rajesh Kulkarni', email: 'partner@commons.test', role: 'PARTNER_USER', status: 'ACTIVE', partnerId: 'pt-commons', createdAt: iso(subMonths(TODAY, 5)) },
    { id: 'u-cust', name: 'Aditi Sharma', email: 'resident@hostella.test', role: 'CUSTOMER', status: 'ACTIVE', customerId: 'c-1', createdAt: iso(subMonths(TODAY, 4)) },
    { id: 'u-inv', name: 'New Team Member', email: 'invited@hostella.test', role: 'SALES_EXECUTIVE', status: 'INVITED', createdAt: iso(subDays(TODAY, 2)) },
  ];

  /* ---------- customers, bookings, payments ---------- */
  const customers: Customer[] = [];
  const bookings: Booking[] = [];
  const payments: Payment[] = [];
  let bookingSeq = 1;
  let paymentSeq = 1;
  let receiptSeq = 1;

  const newCustomer = (id: string, first: string, last: string): Customer => {
    const student = rand() > 0.45;
    const c: Customer = {
      id, firstName: first, lastName: last, email: `${first}.${last}.${id}@example.com`.toLowerCase(), phone: `+91 9${between(100000000, 999999999)}`,
      occupation: student ? 'STUDENT' : 'PROFESSIONAL', organisation: student ? pick(ORGS_STUDENT) : pick(ORGS_PRO), segment: rand() > 0.85 ? 'B2B' : 'B2C',
      emergencyContactName: `${pick(FIRST)} ${last}`, emergencyContactPhone: `+91 9${between(100000000, 999999999)}`,
      documents: [], createdAt: iso(subMonths(TODAY, between(1, 8))),
    };
    customers.push(c);
    return c;
  };

  const propOf = (id: string) => properties.find((p) => p.id === id)!;

  const addPayment = (p: Omit<Payment, 'id' | 'paymentNumber' | 'createdAt'> & { createdAt?: string }) => {
    const pay: Payment = { id: `pay-${paymentSeq}`, paymentNumber: `PAY-${String(paymentSeq).padStart(6, '0')}`, createdAt: p.createdAt ?? p.paidAt ?? iso(TODAY), ...p };
    if (pay.status === 'VERIFIED' && pay.direction === 'INCOMING') pay.receiptNumber = `RCT-${String(receiptSeq++).padStart(6, '0')}`;
    paymentSeq++;
    payments.push(pay);
    return pay;
  };

  const addBooking = (b: Omit<Booking, 'id' | 'bookingNumber' | 'activities' | 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
    const id = `bk-${bookingSeq}`;
    const created = b.createdAt ?? iso(subDays(new Date(b.moveInDate), 10));
    const booking: Booking = { id, bookingNumber: `HST-BK-${String(bookingSeq).padStart(5, '0')}`, createdAt: created, updatedAt: created, activities: [act('Booking created', 'System', 0, 'SYSTEM')], ...b };
    booking.activities[0]!.at = created;
    bookingSeq++;
    bookings.push(booking);
    return booking;
  };

  const monthsBetween = (from: Date, to: Date) => {
    const out: Date[] = [];
    let m = startOfMonth(from);
    while (m <= to) { out.push(m); m = addMonths(m, 1); }
    return out;
  };

  // Demo customer c-1 (resident portal account): upcoming confirmed booking + a completed past stay.
  const demo = newCustomer('c-1', 'Aditi', 'Sharma');
  demo.email = 'resident@hostella.test';
  demo.occupation = 'PROFESSIONAL';
  demo.organisation = 'Sample Tech Pvt Ltd';
  demo.segment = 'B2C';
  demo.documents = [
    { id: 'c1-doc-1', name: 'Aadhaar / Government ID', category: 'Government ID', status: 'VERIFIED', uploadedAt: iso(subDays(TODAY, 6)), verifiedAt: iso(subDays(TODAY, 5)), verifiedBy: 'Fatima Sheikh' },
    { id: 'c1-doc-2', name: 'Employer ID card', category: 'Institution / employer ID', status: 'SUBMITTED', uploadedAt: iso(subDays(TODAY, 2)) },
    { id: 'c1-doc-3', name: 'Passport photo', category: 'Photo', status: 'REQUIRED' },
    { id: 'c1-doc-4', name: 'Address proof', category: 'Address proof', status: 'REQUIRED' },
  ];

  // Occupied beds with history
  for (const room of rooms) {
    const def = PROP_DEFS.find((d) => d.id === room.propertyId)!;
    for (const bed of room.beds) {
      if (bed.status === 'MAINTENANCE' || rand() > def.occupancy) continue;
      const cust = newCustomer(`c-${customers.length + 1}`, pick(FIRST), pick(LAST));
      const moveIn = subDays(subMonths(TODAY, between(0, 6)), between(0, 25));
      const prop = propOf(room.propertyId);
      const beyond = prop.ownershipType === 'BEYOND';
      const bk = addBooking({
        customerId: cust.id, customerName: `${cust.firstName} ${cust.lastName}`, propertyId: prop.id, propertyName: prop.name,
        roomId: room.id, roomNumber: room.roomNumber, bedId: bed.id, bedLabel: bed.label, moveInDate: day(moveIn),
        monthlyRent: room.monthlyRent, deposit: room.deposit ?? 0, bookingAmount: room.monthlyRent + (room.deposit ?? 0),
        status: 'CHECKED_IN', paymentStatus: 'VERIFIED', availabilityConfirmed: true, partnerAcknowledgement: beyond ? 'ACKNOWLEDGED' : 'NOT_REQUIRED',
        source: pick(['WEBSITE', 'SALES', 'SALES', 'WALK_IN'] as const),
      });
      bed.status = 'OCCUPIED';
      bed.currentBookingId = bk.id;
      const base = { bookingId: bk.id, bookingNumber: bk.bookingNumber, customerId: cust.id, customerName: bk.customerName, propertyId: prop.id, propertyName: prop.name, partnerId: prop.partnerId, direction: 'INCOMING' as const };
      const paidAt = iso(subDays(moveIn, 7));
      addPayment({ ...base, type: 'BOOKING_ADVANCE', amount: bk.bookingAmount, status: 'VERIFIED', method: pick(['UPI', 'CARD', 'NET_BANKING'] as const), paidAt, gatewayReference: `GW${between(1e8, 9e8)}`, verification: { source: 'GATEWAY_WEBHOOK', verifiedAt: paidAt }, note: 'First month rent + deposit (sample rule)' });
      const months = monthsBetween(addMonths(moveIn, 1), TODAY);
      months.forEach((m, i) => {
        const isCurrent = i === months.length - 1 && format(m, 'yyyy-MM') === format(TODAY, 'yyyy-MM');
        const due = addDays(m, 4);
        const unpaid = isCurrent && rand() < 0.35;
        const pAt = iso(addDays(m, between(0, 4)));
        addPayment({
          ...base, type: 'MONTHLY_RENT', amount: bk.monthlyRent, dueDate: day(due),
          status: unpaid ? (rand() < 0.3 ? 'AWAITING_VERIFICATION' : 'DUE') : 'VERIFIED',
          method: unpaid ? undefined : pick(['UPI', 'UPI', 'BANK_TRANSFER'] as const), paidAt: unpaid ? undefined : pAt,
          verification: unpaid ? undefined : { source: 'GATEWAY_WEBHOOK', verifiedAt: pAt },
          createdAt: iso(m),
        });
      });
    }
  }

  // Demo customer's past completed stay
  const pastRoom = rooms.find((r) => r.propertyId === 'p-coll-commons')!;
  const pastProp = propOf('p-coll-commons');
  const past = addBooking({
    customerId: 'c-1', customerName: 'Aditi Sharma', propertyId: pastProp.id, propertyName: pastProp.name, roomId: pastRoom.id, roomNumber: pastRoom.roomNumber,
    bedId: `${pastRoom.id}-past`, bedLabel: 'A', moveInDate: day(subMonths(TODAY, 10)), moveOutDate: day(subMonths(TODAY, 4)), monthlyRent: pastRoom.monthlyRent,
    deposit: pastRoom.deposit ?? 0, bookingAmount: pastRoom.monthlyRent + (pastRoom.deposit ?? 0), status: 'COMPLETED', paymentStatus: 'VERIFIED',
    availabilityConfirmed: true, partnerAcknowledgement: 'ACKNOWLEDGED', source: 'WEBSITE', createdAt: iso(subMonths(TODAY, 10)),
  });
  addPayment({ bookingId: past.id, bookingNumber: past.bookingNumber, customerId: 'c-1', customerName: 'Aditi Sharma', propertyId: pastProp.id, propertyName: pastProp.name, partnerId: pastProp.partnerId, direction: 'INCOMING', type: 'BOOKING_ADVANCE', amount: past.bookingAmount, status: 'VERIFIED', method: 'UPI', paidAt: iso(subMonths(TODAY, 10)), verification: { source: 'GATEWAY_WEBHOOK', verifiedAt: iso(subMonths(TODAY, 10)) } });
  addPayment({ bookingId: past.id, bookingNumber: past.bookingNumber, customerId: 'c-1', customerName: 'Aditi Sharma', propertyId: pastProp.id, propertyName: pastProp.name, direction: 'OUTGOING', type: 'REFUND', amount: past.deposit, status: 'VERIFIED', method: 'BANK_TRANSFER', paidAt: iso(subMonths(TODAY, 4)), verification: { source: 'FINANCE_MANUAL', verifiedAt: iso(subMonths(TODAY, 4)), verifiedBy: 'Vikram Shah' }, note: 'Deposit refund on move-out' });

  // Pipeline bookings (not yet confirmed)
  const freeBed = (propertyId: string) => {
    for (const r of rooms.filter((x) => x.propertyId === propertyId)) {
      const b = r.beds.find((x) => x.status === 'AVAILABLE');
      if (b) return { room: r, bed: b };
    }
    throw new Error('no free bed in seed');
  };
  const pipelineBooking = (custId: string, propertyId: string, status: Booking['status'], payStatus: Booking['paymentStatus'], ack: Booking['partnerAcknowledgement'], daysAhead: number) => {
    const { room, bed } = freeBed(propertyId);
    const prop = propOf(propertyId);
    const cust = customers.find((c) => c.id === custId) ?? newCustomer(custId, pick(FIRST), pick(LAST));
    const avail = prop.ownershipType === 'WITHIN' || ack === 'ACKNOWLEDGED';
    const bk = addBooking({
      customerId: cust.id, customerName: `${cust.firstName} ${cust.lastName}`, propertyId, propertyName: prop.name, roomId: room.id, roomNumber: room.roomNumber,
      bedId: bed.id, bedLabel: bed.label, moveInDate: day(addDays(TODAY, daysAhead)), monthlyRent: room.monthlyRent, deposit: room.deposit ?? 0,
      bookingAmount: room.monthlyRent + (room.deposit ?? 0), status, paymentStatus: payStatus, availabilityConfirmed: avail, partnerAcknowledgement: ack,
      source: pick(['WEBSITE', 'SALES'] as const), createdAt: iso(subDays(TODAY, between(1, 6))),
    });
    bed.status = 'RESERVED';
    bed.currentBookingId = bk.id;
    if (payStatus !== 'NOT_INITIATED') {
      const paidAt = payStatus === 'VERIFIED' || payStatus === 'AWAITING_VERIFICATION' ? iso(subDays(TODAY, 1)) : undefined;
      addPayment({
        bookingId: bk.id, bookingNumber: bk.bookingNumber, customerId: cust.id, customerName: bk.customerName, propertyId, propertyName: prop.name, partnerId: prop.partnerId,
        direction: 'INCOMING', type: 'BOOKING_ADVANCE', amount: bk.bookingAmount, status: payStatus, method: 'UPI', paidAt,
        gatewayReference: paidAt ? `GW${between(1e8, 9e8)}` : undefined,
        verification: payStatus === 'VERIFIED' ? { source: 'GATEWAY_WEBHOOK', verifiedAt: paidAt! } : undefined,
        note: 'First month rent + deposit (sample rule)',
      });
    }
    return bk;
  };

  const demoUpcoming = pipelineBooking('c-1', 'p-select-kor', 'CONFIRMED', 'VERIFIED', 'NOT_REQUIRED', 9);
  pipelineBooking(`c-${customers.length + 1}`, 'p-circle-maple', 'PENDING_AVAILABILITY', 'NOT_INITIATED', 'PENDING', 12);
  pipelineBooking(`c-${customers.length + 1}`, 'p-coll-commons', 'PENDING_AVAILABILITY', 'NOT_INITIATED', 'PENDING', 18);
  pipelineBooking(`c-${customers.length + 1}`, 'p-go-hsr', 'PAYMENT_UNDER_VERIFICATION', 'AWAITING_VERIFICATION', 'NOT_REQUIRED', 6);
  pipelineBooking(`c-${customers.length + 1}`, 'p-chapters-ind', 'PENDING_PAYMENT', 'INITIATED', 'NOT_REQUIRED', 15);
  const confirmedB = pipelineBooking(`c-${customers.length + 1}`, 'p-circle-cedar', 'CONFIRMED', 'VERIFIED', 'ACKNOWLEDGED', 4);
  const cancelReq = pipelineBooking(`c-${customers.length + 1}`, 'p-go-hsr', 'CANCELLATION_REQUESTED', 'VERIFIED', 'NOT_REQUIRED', 20);
  cancelReq.cancellation = { requestedAt: iso(subDays(TODAY, 1)), reason: 'Job location changed (sample).' };

  /* ---------- commission statements (sample basis) ---------- */
  const statements: CommissionStatement[] = [];
  let stmtSeq = 1;
  for (const partner of partners) {
    for (let k = 3; k >= 1; k--) {
      const period = format(subMonths(TODAY, k), 'yyyy-MM');
      const rel = payments.filter((p) => p.partnerId === partner.id && p.direction === 'INCOMING' && p.status === 'VERIFIED' && p.paidAt?.startsWith(period));
      const gross = rel.reduce((s, p) => s + p.amount, 0);
      const commission = Math.round(gross * 0.15);
      const st: CommissionStatement = {
        id: `st-${stmtSeq}`, statementNumber: `CST-${period}-${String(stmtSeq).padStart(3, '0')}`, partnerId: partner.id, partnerName: partner.displayName, period,
        bookingsCount: new Set(rel.map((p) => p.bookingId)).size, grossCollections: gross, commissionAmount: commission, payoutAmount: gross - commission,
        status: k === 1 ? 'SHARED' : 'PAID', basis: 'SAMPLE: 15% of verified collections — actual commission model pending (PD-06).', generatedAt: iso(addDays(subMonths(TODAY, k - 1), 2)),
      };
      stmtSeq++;
      statements.push(st);
      if (st.status === 'PAID') {
        addPayment({ partnerId: partner.id, partnerName: partner.displayName, direction: 'OUTGOING', type: 'PARTNER_PAYOUT', amount: st.payoutAmount, status: 'VERIFIED', method: 'BANK_TRANSFER', paidAt: iso(addDays(subMonths(TODAY, k - 1), 8)), verification: { source: 'FINANCE_MANUAL', verifiedAt: iso(addDays(subMonths(TODAY, k - 1), 8)), verifiedBy: 'Vikram Shah' }, note: `Payout for ${st.statementNumber}` });
      }
    }
  }

  /* ---------- partner onboarding leads ---------- */
  const plDefs: [string, string, string, string, PartnerOnboardingStage, PartnerLead['outcome'], number, string][] = [
    ['Sunrise Residency (sample)', 'Ganesh Rao', 'Bengaluru', 'BTM Layout', 'IDENTIFY', 'OPEN', 40, 'u-se'],
    ['Blue Door PG (sample)', 'Mary Thomas', 'Bengaluru', 'Bellandur', 'CONNECT', 'OPEN', 32, 'u-se'],
    ['Lotus Living (sample)', 'Imran Khan', 'Pune', 'Kharadi', 'QUALIFY', 'OPEN', 55, 'u-se2'],
    ['Harbour House (sample)', 'Deepa Joshi', 'Bengaluru', 'Whitefield', 'EVALUATE', 'OPEN', 70, 'u-sm'],
    ['Elm Street Stays (sample)', 'Prakash Shetty', 'Pune', 'Baner', 'COMMERCIALS', 'OPEN', 48, 'u-sm'],
    ['Willow Co-living (sample)', 'Sana Ali', 'Bengaluru', 'JP Nagar', 'AGREEMENT', 'OPEN', 60, 'u-om'],
    ['Oakwood Viman Nagar (sample)', 'Rajesh Kulkarni', 'Pune', 'Viman Nagar', 'ONBOARD', 'OPEN', 14, 'u-om'],
    ['Pebble Hostel (sample)', 'Arun Kumar', 'Bengaluru', 'Yelahanka', 'QUALIFY', 'LOST', 24, 'u-se2'],
  ];
  const partnerLeads: PartnerLead[] = plDefs.map(([biz, contact, city, locality, stage, outcome, beds, owner], i) => {
    const idx = partnerOnboardingProcess.stages.findIndex((s) => s.key === stage);
    return {
      id: `pl-${i + 1}`, code: `PL-${String(i + 1).padStart(4, '0')}`, businessName: biz, contactName: contact, phone: `+91 98${between(10000000, 99999999)}`,
      email: `${contact.split(' ')[0]!.toLowerCase()}@partner.test`, source: pick(['Field visit', 'Referral', 'Inbound enquiry', 'Listing portal']), city, locality,
      propertyType: pick(['PG / Hostel', 'Serviced apartments', 'Independent building']), proposedCategory: pick(['CIRCLE', 'COLLECTIVE'] as const), estimatedBeds: beds,
      decisionMakerIdentified: idx >= 1, currentStage: stage, outcome, stages: buildStages(partnerOnboardingProcess, stage), assignedTo: emp(owner),
      followUpDate: outcome === 'OPEN' ? day(addDays(TODAY, between(-2, 7))) : undefined,
      qualification: idx >= 2 ? { commercialFit: true, propertyFit: true, operatorFit: outcome !== 'LOST', notes: outcome === 'LOST' ? 'Operator not open to service standards.' : undefined } : undefined,
      assessment: idx >= 4 ? { scores: <Record<string, number>>{ 'Physical quality': 4, Amenities: 4, Location: 5, Safety: 4, Reputation: 3, Operations: 4 }, assessedAt: iso(subDays(TODAY, 9)) } : idx === 3 ? { scores: <Record<string, number>>{ 'Physical quality': 4, Amenities: 3, Location: 4 } } : undefined,
      commercials: idx >= 5 ? { terms: 'Sample — commission and payout terms under discussion (PD-06).', paymentTerms: 'Monthly payout (sample)', responsibilities: 'Partner: housekeeping & maintenance. Hostella: sales, onboarding, support.', agreed: true } : undefined,
      agreement: idx >= 6 ? { status: 'SIGNED', signedAt: iso(subDays(TODAY, 6)), reference: 'AGR-2026-003' } : idx === 5 ? { status: 'SENT' } : undefined,
      documents: idx >= 3 ? [{ id: `pl-${i}-d1`, name: 'Property assessment checklist', category: 'Assessment', status: 'SUBMITTED', uploadedAt: iso(subDays(TODAY, 8)) }] : [],
      activities: [act(`Lead identified via ${pick(['field visit', 'referral', 'inbound call'])}`, emp(owner).name, 20 - i), ...(idx >= 1 ? [act('Introductory call — interest established', emp(owner).name, 15 - i, 'CALL')] : [])],
      partnerId: stage === 'ONBOARD' ? 'pt-commons' : undefined,
      createdAt: iso(subDays(TODAY, 25 - i)), updatedAt: iso(subDays(TODAY, between(0, 5))),
    };
  });

  /* ---------- sales leads ---------- */
  const salesDefs: [SalesStage, LeadSource, Lead['outcome']][] = [
    ['LEAD_GENERATION', 'WEBSITE', 'OPEN'], ['LEAD_GENERATION', 'SOCIAL', 'OPEN'], ['QUALIFY', 'REFERRAL', 'OPEN'], ['QUALIFY', 'WALK_IN', 'OPEN'],
    ['MATCH', 'DIGITAL_LISTING', 'OPEN'], ['PRESENT', 'WEBSITE', 'OPEN'], ['PRESENT', 'INSTITUTION', 'OPEN'], ['VISIT', 'REFERRAL', 'OPEN'],
    ['VISIT', 'WEBSITE', 'OPEN'], ['FOLLOW_UP', 'PHONE', 'OPEN'], ['FOLLOW_UP', 'DIGITAL_LISTING', 'OPEN'], ['BOOKING', 'WEBSITE', 'OPEN'],
    ['PAYMENT', 'REFERRAL', 'OPEN'], ['CONFIRMATION', 'WEBSITE', 'WON'], ['FOLLOW_UP', 'SOCIAL', 'LOST'], ['CONFIRMATION', 'WALK_IN', 'WON'],
  ];
  const activeProps = properties.filter((p) => p.status === 'ACTIVE');
  const leads: Lead[] = salesDefs.map(([stage, source, outcome], i) => {
    const first = pick(FIRST);
    const last = pick(LAST);
    const idx = salesProcess.stages.findIndex((s) => s.key === stage);
    const owner = pick(['u-se', 'u-se2', 'u-sm']);
    const prop = pick(activeProps);
    const created = subDays(TODAY, between(1, 30));
    const visits = idx >= 4 ? [{ id: `v-${i}`, propertyId: prop.id, propertyName: prop.name, scheduledAt: iso(idx === 4 ? addDays(TODAY, between(1, 4)) : subDays(TODAY, between(2, 6))), status: (idx === 4 ? 'SCHEDULED' : 'COMPLETED') as VisitStatus, feedback: idx > 4 ? 'Liked the room; asked about meal options.' : undefined }] : [];
    return {
      id: `ld-${i + 1}`, code: `LD-${String(i + 1).padStart(4, '0')}`, name: `${first} ${last}`, phone: `+91 9${between(100000000, 999999999)}`,
      email: rand() > 0.3 ? `${first}.${last}@example.com`.toLowerCase() : undefined, source, segment: source === 'INSTITUTION' ? 'B2B' : 'B2C',
      organisation: source === 'INSTITUTION' ? 'Sample Institute of Technology' : undefined, stage, outcome,
      lostReason: outcome === 'LOST' ? 'Chose a cheaper option closer to college.' : undefined,
      requirements: idx >= 1 ? { budgetMin: 10000, budgetMax: pick([13000, 15000, 18000]), preferredCity: prop.address.city, preferredLocality: prop.address.locality, moveInDate: day(addDays(TODAY, between(5, 40))), sharing: pick([1, 2, 2, 3]), occupation: pick(['STUDENT', 'PROFESSIONAL'] as const), preferences: pick(['Near metro', 'Needs meals', 'Quiet floor', 'AC room']) } : {},
      matchedPropertyIds: idx >= 2 ? [prop.id] : [], presentedPropertyIds: idx >= 3 ? [prop.id] : [], visits,
      followUps: idx >= 5 && outcome === 'OPEN' ? [{ id: `f-${i}`, dueAt: iso(addDays(TODAY, between(-1, 3))), note: 'Call to address pricing objection', done: false }] : [],
      assignedTo: emp(owner), stages: buildStages(salesProcess, stage, { allDone: outcome === 'WON' }),
      activities: [act(`Enquiry received via ${source.toLowerCase().replace('_', ' ')}`, 'System', 30 - i, 'SYSTEM'), ...(idx >= 1 ? [act('Qualification call completed', emp(owner).name, 25 - i, 'CALL')] : [])],
      bookingId: outcome === 'WON' ? bookings[i]?.id : undefined,
      createdAt: iso(created), updatedAt: iso(subDays(TODAY, between(0, 3))),
    };
  });

  /* ---------- customer onboarding cases ---------- */
  const onboarding: OnboardingCase[] = [];
  const caseFor = (bk: Booking, stage: CustomerOnboardingStage, i: number) => {
    const c: OnboardingCase = {
      id: `ob-${i}`, code: `OB-${String(i).padStart(4, '0')}`, bookingId: bk.id, bookingNumber: bk.bookingNumber, customerId: bk.customerId, customerName: bk.customerName,
      propertyId: bk.propertyId, propertyName: bk.propertyName, moveInDate: bk.moveInDate, currentStage: stage, stages: buildStages(customerOnboardingProcess, stage),
      kycDocuments: bk.customerId === 'c-1' ? demo.documents : [
        { id: `ob-${i}-k1`, name: 'Government ID', category: 'Government ID', status: 'SUBMITTED', uploadedAt: iso(subDays(TODAY, 2)) },
        { id: `ob-${i}-k2`, name: 'Passport photo', category: 'Photo', status: 'REQUIRED' },
        { id: `ob-${i}-k3`, name: 'Institution / employer ID', category: 'Institution / employer ID', status: 'REQUIRED' },
      ],
      assignedTo: emp(pick(['u-cs', 'u-pm'])),
      welcomeInfo: stage === 'PREPARATION' || stage === 'CHECK_IN' ? { wifiNetwork: 'Shared at check-in', accessInstructions: 'Collect access card from the front desk.', contactPerson: 'Anjali Menon (sample)' } : undefined,
      activities: [act('Onboarding case opened from confirmed booking', 'System', 3, 'SYSTEM')],
      createdAt: iso(subDays(TODAY, 3)), updatedAt: iso(subDays(TODAY, 1)),
    };
    onboarding.push(c);
  };
  caseFor(demoUpcoming, 'DOCUMENTATION', 1);
  caseFor(confirmedB, 'PREPARATION', 2);
  const recent = bookings.filter((b) => b.status === 'CHECKED_IN').sort((a, b) => b.moveInDate.localeCompare(a.moveInDate)).slice(0, 3);
  recent.forEach((b, k) => caseFor(b, k === 0 ? 'ORIENTATION' : 'REVIEW', 3 + k));

  /* ---------- tickets ---------- */
  const ticketDefs: [TicketCategory, TicketPriority, TicketStatus, CrmStage, string][] = [
    ['WIFI', 'HIGH', 'OPEN', 'REQUEST', 'Wi-Fi drops every evening'],
    ['MAINTENANCE', 'MEDIUM', 'IN_PROGRESS', 'COORDINATE', 'Bathroom tap leaking'],
    ['HOUSEKEEPING', 'LOW', 'IN_PROGRESS', 'ASSIGN', 'Room cleaning missed this week'],
    ['BILLING', 'MEDIUM', 'WAITING', 'UNDERSTAND', 'Rent receipt for last month'],
    ['SAFETY', 'URGENT', 'IN_PROGRESS', 'RESOLVE', 'Main door lock not working'],
    ['LAUNDRY', 'LOW', 'RESOLVED', 'FEEDBACK', 'Washing machine out of order'],
    ['FOOD', 'MEDIUM', 'RESOLVED', 'RETAIN', 'Breakfast timing'],
    ['ACCESS', 'MEDIUM', 'OPEN', 'REQUEST', 'Access card not working'],
    ['ROOMMATE', 'MEDIUM', 'WAITING', 'COORDINATE', 'Noise late at night'],
    ['MAINTENANCE', 'HIGH', 'RESOLVED', 'CONFIRM', 'AC not cooling'],
  ];
  const checkedIn = bookings.filter((b) => b.status === 'CHECKED_IN');
  const tickets: Ticket[] = ticketDefs.map(([category, priority, status, stage, subject], i) => {
    const bk = i < 2 ? (bookings.find((b) => b.customerId === 'c-1' && b.status === 'COMPLETED') ?? checkedIn[i]!) : checkedIn[(i * 7) % checkedIn.length]!;
    const prop = propOf(bk.propertyId);
    const created = subDays(TODAY, between(0, 14));
    const resolved = status === 'RESOLVED';
    return {
      id: `tk-${i + 1}`, ticketNumber: `TKT-${String(i + 1).padStart(5, '0')}`, customerId: bk.customerId, customerName: bk.customerName, propertyId: prop.id, propertyName: prop.name,
      bookingId: bk.id, category, priority, status, stage, subject, description: `${subject}. Raised by the resident through the portal (sample).`,
      assignedTo: stage === 'REQUEST' ? undefined : emp(pick(['u-cs', 'u-pm'])), partnerInvolved: prop.ownershipType === 'BEYOND',
      resolutionNotes: resolved ? 'Issue fixed and verified with the resident.' : undefined,
      escalations: priority === 'URGENT' ? [{ id: `es-${i}`, level: 1, to: 'Operations Manager', reason: 'Safety issue', at: iso(addDays(created, 0)) }] : [],
      feedback: stage === 'RETAIN' ? { rating: 5, comment: 'Quick response, thank you!', at: iso(subDays(TODAY, 1)) } : undefined,
      activities: [act('Ticket raised by resident', bk.customerName, 14 - i, 'SYSTEM')], createdAt: iso(created), updatedAt: iso(subDays(TODAY, between(0, 2))),
      resolvedAt: resolved ? iso(subDays(TODAY, between(0, 3))) : undefined,
    };
  });
  // Demo resident tickets belong to c-1
  tickets[0]!.customerId = 'c-1'; tickets[0]!.customerName = 'Aditi Sharma';
  tickets[5]!.customerId = 'c-1'; tickets[5]!.customerName = 'Aditi Sharma';

  /* ---------- renewals ---------- */
  const renewals: RenewalRequest[] = checkedIn.slice(0, 2).map((b, i) => ({
    id: `rn-${i + 1}`, bookingId: b.id, bookingNumber: b.bookingNumber, customerId: b.customerId, customerName: b.customerName, propertyName: b.propertyName,
    requestedUntil: day(addMonths(TODAY, 6)), note: 'Would like to extend my stay (sample).', status: i === 0 ? 'REQUESTED' : 'UNDER_REVIEW', requestedAt: iso(subDays(TODAY, i + 1)),
  }));

  /* ---------- partner availability & issues ---------- */
  const availabilityUpdates: (AvailabilityUpdate & { partnerId: string })[] = [
    { id: 'av-1', partnerId: 'pt-maple', propertyId: 'p-circle-maple', propertyName: 'Maple Nest Residency', submittedAt: iso(subDays(TODAY, 2)), submittedBy: 'Suresh Gowda', availableBeds: 4, note: 'Two beds free from next month.', verified: true },
    { id: 'av-2', partnerId: 'pt-maple', propertyId: 'p-circle-cedar', propertyName: 'Cedar Court Stays', submittedAt: iso(subDays(TODAY, 1)), submittedBy: 'Suresh Gowda', availableBeds: 5, verified: false },
    { id: 'av-3', partnerId: 'pt-commons', propertyId: 'p-coll-commons', propertyName: 'The Commons Hinjewadi', submittedAt: iso(subDays(TODAY, 4)), submittedBy: 'Rajesh Kulkarni', availableBeds: 6, verified: true },
  ];
  const issues: (PartnerIssue & { partnerId: string })[] = [
    { id: 'is-1', partnerId: 'pt-maple', code: 'ISS-0001', propertyId: 'p-circle-maple', propertyName: 'Maple Nest Residency', title: 'Recurring Wi-Fi outages', description: 'Residents report evening outages; ISP visit needed.', priority: 'HIGH', owner: 'Suresh Gowda', status: 'IN_PROGRESS', raisedBy: 'HOSTELLA', raisedAt: iso(subDays(TODAY, 3)), ticketId: 'tk-1' },
    { id: 'is-2', partnerId: 'pt-maple', code: 'ISS-0002', propertyId: 'p-circle-cedar', propertyName: 'Cedar Court Stays', title: 'Housekeeping schedule not followed', description: 'Weekly room cleaning missed on two floors.', priority: 'MEDIUM', owner: 'Lakshmi Prasad', status: 'OPEN', raisedBy: 'HOSTELLA', raisedAt: iso(subDays(TODAY, 1)) },
    { id: 'is-3', partnerId: 'pt-commons', code: 'ISS-0003', propertyId: 'p-coll-commons', propertyName: 'The Commons Hinjewadi', title: 'Payout clarification for last month', description: 'Partner requested breakdown of commission statement.', priority: 'LOW', owner: 'Vikram Shah', status: 'RESOLVED', raisedBy: 'PARTNER', raisedAt: iso(subDays(TODAY, 10)), resolvedAt: iso(subDays(TODAY, 7)), resolution: 'Shared booking-level breakdown.' },
  ];

  /* ---------- notifications ---------- */
  const notifications: (AppNotification & { userId: string })[] = [];
  const note = (userId: string, title: string, body: string, link: string, hoursAgo: number, read = false) =>
    notifications.push({ id: `nt-${notifications.length + 1}`, userId, title, body, link, read, at: iso(new Date(TODAY.getTime() - hoursAgo * 3600_000)) });
  for (const s of STAFF) {
    note(s.id, 'Partner acknowledgement pending', '2 Beyond bookings are waiting for partner acknowledgement.', '/admin/bookings', 2);
    note(s.id, 'Payment awaiting verification', 'A booking advance is awaiting finance verification.', '/admin/payments', 5);
    note(s.id, 'Urgent ticket escalated', 'Main door lock not working — escalated to Operations.', '/admin/support', 20, true);
  }
  note('u-cust', 'Booking confirmed', `Your booking ${demoUpcoming.bookingNumber} is confirmed.`, `/portal/bookings/${demoUpcoming.id}`, 26);
  note('u-cust', 'Documents needed', 'Please upload your photo and address proof before move-in.', '/portal/documents', 3);
  note('u-pt1', 'New booking request', 'A new booking at Maple Nest Residency needs your acknowledgement.', '/partner/bookings', 4);
  note('u-pt1', 'Agreement renewal due', 'Your partnership agreement ends in about 2 months.', '/partner/agreements', 30);
  note('u-pt2', 'New booking request', 'A new booking at The Commons Hinjewadi needs your acknowledgement.', '/partner/bookings', 6);

  return {
    properties, rooms, partners, customers, users, bookings, payments, statements, partnerLeads, leads, onboarding, tickets, renewals,
    availabilityUpdates, issues, notifications,
  };
}

export { customerRelationshipProcess };
