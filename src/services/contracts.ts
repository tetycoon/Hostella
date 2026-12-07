/**
 * Service contracts. Both the REST implementation (services/api) and the
 * development mock (services/mock) implement these interfaces, so the UI
 * never knows which one it is talking to.
 */
import type {
  Activity, ActivityType, AdminDashboardSummary, AllocationRequest, AppNotification, AvailabilityUpdate,
  Bed, BedStatus, Booking, BookingQuery, BookingQuote, BookingQuoteRequest, CommissionStatement,
  CommissionStatementStatus, CreateBookingRequest, CrmStage, Customer, CustomerOnboardingStage,
  CustomerProfileInput, CustomerSegment, DocumentRef, DocumentStatus, EmployeeRef, EnquiryInput, FollowUp,
  GlobalSearchResult, ID, ISODate, Lead, LeadRequirements, LeadSource, OnboardingCase, Page, PageQuery,
  Partner, PartnerInput, PartnerIssue, PartnerLead, PartnerOnboardingStage, PartnerPerformance,
  PartnerRelationshipStage, PartnerRenewalStatus, Payment, PaymentInitiation, PaymentMethod, PaymentQuery,
  PipelineOutcome, Property, PropertyDetail, PropertyInput, PropertyPerformance, PropertyQuery,
  PropertySummary, PropertyVisit, RenewalRequest, ReportFilters, ReportKey, ReportResult, Room, RoomInput,
  SalesStage, Ticket, TicketInput, TicketPriority, TicketStatus, User, UserInput, VisitStatus,
} from '@/types';

/* ---------------- Auth ---------------- */
export interface LoginRequest { email: string; password: string }
export interface RegisterRequest { firstName: string; lastName: string; email: string; phone: string; password: string }
export interface AuthSession { accessToken: string; expiresAt: ISODate; user: User }

export interface AuthService {
  login(req: LoginRequest): Promise<AuthSession>;
  register(req: RegisterRequest): Promise<AuthSession>;
  /** Restore a session on page load (refresh cookie in production). */
  restore(): Promise<AuthSession | null>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
}

/* ---------------- Properties ---------------- */
export interface LocationOption { city: string; localities: string[] }

export interface PropertyService {
  list(query: PropertyQuery): Promise<Page<PropertySummary>>;
  get(idOrSlug: string): Promise<PropertyDetail>;
  locations(): Promise<LocationOption[]>;
  create(input: PropertyInput): Promise<Property>;
  update(id: ID, input: PropertyInput): Promise<Property>;
  archive(id: ID): Promise<Property>;
  remove(id: ID): Promise<void>;
  setSalesReady(id: ID, salesReady: boolean): Promise<Property>;
  addRoom(propertyId: ID, input: RoomInput & { bedCount: number }): Promise<Room>;
  updateRoom(propertyId: ID, roomId: ID, input: RoomInput): Promise<Room>;
  deleteRoom(propertyId: ID, roomId: ID): Promise<void>;
  addBed(propertyId: ID, roomId: ID, label: string): Promise<Bed>;
  setBedStatus(propertyId: ID, bedId: ID, status: BedStatus): Promise<Bed>;
  /** Rooms with bed availability evaluated for the given move-in date. */
  availability(propertyId: ID, moveInDate?: ISODate): Promise<Room[]>;
  performance(propertyId: ID): Promise<PropertyPerformance>;
  updateDocumentStatus(propertyId: ID, documentId: ID, status: DocumentStatus): Promise<DocumentRef>;
}

/* ---------------- Customers ---------------- */
export interface CustomerService {
  list(query: PageQuery & { segment?: CustomerSegment }): Promise<Page<Customer>>;
  get(id: ID): Promise<Customer>;
  me(): Promise<Customer>;
  updateMe(input: CustomerProfileInput): Promise<Customer>;
  /** Multipart upload; the file goes straight to the backend, never to browser storage. */
  uploadMyDocument(category: string, file: File): Promise<DocumentRef>;
}

/* ---------------- Bookings ---------------- */
export interface BookingService {
  list(query: BookingQuery): Promise<Page<Booking>>;
  get(id: ID): Promise<Booking>;
  mine(): Promise<Booking[]>;
  quote(req: BookingQuoteRequest): Promise<BookingQuote>;
  create(req: CreateBookingRequest): Promise<Booking>;
  confirmAvailability(id: ID): Promise<Booking>;
  partnerRespond(id: ID, decision: 'ACKNOWLEDGED' | 'DECLINED', note?: string): Promise<Booking>;
  allocate(id: ID, req: AllocationRequest): Promise<Booking>;
  requestCancellation(id: ID, reason: string): Promise<Booking>;
  decideCancellation(id: ID, decision: 'APPROVED' | 'REJECTED', note?: string): Promise<Booking>;
  setMoveOutDate(id: ID, moveOutDate: ISODate): Promise<Booking>;
  renewals(query: PageQuery & { customerId?: ID }): Promise<Page<RenewalRequest>>;
  requestRenewal(bookingId: ID, requestedUntil: ISODate, note?: string): Promise<RenewalRequest>;
  decideRenewal(id: ID, decision: 'APPROVED' | 'DECLINED', note?: string): Promise<RenewalRequest>;
}

/* ---------------- Payments ---------------- */
export interface RecordOutgoingPaymentInput {
  type: 'REFUND' | 'PARTNER_PAYOUT';
  amount: number;
  method: PaymentMethod;
  bookingId?: ID;
  partnerId?: ID;
  reference: string;
  note?: string;
}

export interface PaymentService {
  list(query: PaymentQuery): Promise<Page<Payment>>;
  get(id: ID): Promise<Payment>;
  mine(): Promise<Payment[]>;
  initiate(bookingId: ID, method: PaymentMethod): Promise<PaymentInitiation>;
  /**
   * Development only: stands in for the customer completing the gateway step.
   * Moves the payment to AWAITING_VERIFICATION — it never verifies.
   * The REST implementation rejects this call.
   */
  simulateGatewayCompletion(paymentId: ID, outcome: 'COMPLETED' | 'FAILED'): Promise<Payment>;
  /** Finance records a manual verification against a bank/gateway reference. */
  verify(paymentId: ID, reference: string, note?: string): Promise<Payment>;
  markFailed(paymentId: ID, note: string): Promise<Payment>;
  recordOutgoing(input: RecordOutgoingPaymentInput): Promise<Payment>;
  /** Downloads a receipt (PDF in production). Only for VERIFIED payments. */
  downloadReceipt(paymentId: ID): Promise<Blob>;
  statements(query: PageQuery & { partnerId?: ID; status?: CommissionStatementStatus }): Promise<Page<CommissionStatement>>;
  setStatementStatus(id: ID, status: CommissionStatementStatus): Promise<CommissionStatement>;
}

/* ---------------- Shared pipeline operations ---------------- */
export interface PipelineOps<T, S extends string> {
  moveStage(id: ID, stage: S): Promise<T>;
  toggleChecklist(id: ID, stage: S, itemId: string, done: boolean): Promise<T>;
  addActivity(id: ID, activity: { type: ActivityType; message: string }): Promise<T>;
  assign(id: ID, employeeId: ID): Promise<T>;
  setOutcome(id: ID, outcome: PipelineOutcome, reason?: string): Promise<T>;
  setFollowUpDate(id: ID, date: ISODate | null): Promise<T>;
}

export interface PartnerLeadInput {
  businessName: string;
  contactName: string;
  phone: string;
  email?: string;
  source: string;
  city: string;
  locality: string;
  propertyType: string;
  proposedCategory?: 'CIRCLE' | 'COLLECTIVE';
  estimatedBeds?: number;
  notes?: string;
}

export interface PartnerOnboardingService extends PipelineOps<PartnerLead, PartnerOnboardingStage> {
  list(query: PageQuery & { stage?: PartnerOnboardingStage; outcome?: PipelineOutcome; assignedTo?: ID }): Promise<Page<PartnerLead>>;
  get(id: ID): Promise<PartnerLead>;
  create(input: PartnerLeadInput): Promise<PartnerLead>;
  update(id: ID, input: Partial<PartnerLeadInput> & { decisionMakerIdentified?: boolean }): Promise<PartnerLead>;
  saveQualification(id: ID, q: NonNullable<PartnerLead['qualification']>): Promise<PartnerLead>;
  saveAssessment(id: ID, a: { scores: Record<string, number>; notes?: string }): Promise<PartnerLead>;
  saveCommercials(id: ID, c: NonNullable<PartnerLead['commercials']>): Promise<PartnerLead>;
  setAgreementStatus(id: ID, status: NonNullable<PartnerLead['agreement']>['status'], reference?: string): Promise<PartnerLead>;
  /** Final step: creates the Partner record (and links properties later). */
  convertToPartner(id: ID): Promise<Partner>;
}

export interface LeadInput {
  name: string;
  phone: string;
  email?: string;
  source: LeadSource;
  segment: CustomerSegment;
  organisation?: string;
  requirements: LeadRequirements;
  note?: string;
}

export interface SalesService extends PipelineOps<Lead, SalesStage> {
  list(query: PageQuery & { stage?: SalesStage; outcome?: PipelineOutcome; source?: LeadSource; assignedTo?: ID }): Promise<Page<Lead>>;
  get(id: ID): Promise<Lead>;
  create(input: LeadInput): Promise<Lead>;
  update(id: ID, input: Partial<LeadInput>): Promise<Lead>;
  matchProperties(id: ID): Promise<PropertySummary[]>;
  presentProperties(id: ID, propertyIds: ID[], channel: string): Promise<Lead>;
  scheduleVisit(id: ID, propertyId: ID, scheduledAt: ISODate): Promise<PropertyVisit>;
  updateVisit(id: ID, visitId: ID, status: VisitStatus, feedback?: string): Promise<Lead>;
  addFollowUp(id: ID, dueAt: ISODate, note: string): Promise<FollowUp>;
  completeFollowUp(id: ID, followUpId: ID): Promise<Lead>;
  linkBooking(id: ID, bookingId: ID): Promise<Lead>;
}

export interface OnboardingService {
  list(query: PageQuery & { stage?: CustomerOnboardingStage; propertyId?: ID }): Promise<Page<OnboardingCase>>;
  get(id: ID): Promise<OnboardingCase>;
  mine(): Promise<OnboardingCase[]>;
  toggleChecklist(id: ID, stage: CustomerOnboardingStage, itemId: string, done: boolean): Promise<OnboardingCase>;
  /** Completes the current stage; rejected while checklist items are open. */
  advance(id: ID): Promise<OnboardingCase>;
  setKycStatus(id: ID, documentId: ID, status: DocumentStatus, note?: string): Promise<OnboardingCase>;
  saveWelcomeInfo(id: ID, info: NonNullable<OnboardingCase['welcomeInfo']>): Promise<OnboardingCase>;
  recordCheckIn(id: ID, data: { identityVerified: boolean; handoverNotes?: string }): Promise<OnboardingCase>;
  submitFeedback(id: ID, rating: number, comment?: string): Promise<OnboardingCase>;
  addActivity(id: ID, activity: { type: ActivityType; message: string }): Promise<OnboardingCase>;
  assign(id: ID, employeeId: ID): Promise<OnboardingCase>;
}

export interface TicketService {
  list(query: PageQuery & { status?: TicketStatus; priority?: TicketPriority; propertyId?: ID; assignedTo?: ID }): Promise<Page<Ticket>>;
  get(id: ID): Promise<Ticket>;
  mine(): Promise<Ticket[]>;
  create(input: TicketInput): Promise<Ticket>;
  setStatus(id: ID, status: TicketStatus): Promise<Ticket>;
  moveStage(id: ID, stage: CrmStage): Promise<Ticket>;
  assign(id: ID, employeeId: ID): Promise<Ticket>;
  addActivity(id: ID, activity: { type: ActivityType; message: string }): Promise<Ticket>;
  escalate(id: ID, to: string, reason: string): Promise<Ticket>;
  resolve(id: ID, resolutionNotes: string): Promise<Ticket>;
  submitFeedback(id: ID, rating: number, comment?: string): Promise<Ticket>;
  /** Customer reply on their own ticket. */
  reply(id: ID, message: string): Promise<Ticket>;
}

export interface PartnerService {
  list(query: PageQuery & { status?: Partner['status'] }): Promise<Page<Partner>>;
  get(id: ID): Promise<Partner>;
  me(): Promise<Partner>;
  create(input: PartnerInput): Promise<Partner>;
  update(id: ID, input: Partial<PartnerInput>): Promise<Partner>;
  performance(id: ID): Promise<PartnerPerformance>;
  availabilityUpdates(partnerId: ID): Promise<AvailabilityUpdate[]>;
  submitAvailability(partnerId: ID, input: { propertyId: ID; availableBeds: number; note?: string }): Promise<AvailabilityUpdate>;
  verifyAvailability(partnerId: ID, updateId: ID): Promise<AvailabilityUpdate>;
  issues(partnerId: ID): Promise<PartnerIssue[]>;
  createIssue(partnerId: ID, input: { propertyId: ID; title: string; description: string; priority: TicketPriority }): Promise<PartnerIssue>;
  updateIssue(partnerId: ID, issueId: ID, input: { status: PartnerIssue['status']; resolution?: string; owner?: string }): Promise<PartnerIssue>;
  addReview(partnerId: ID, input: { period: string; rating: number; summary: string }): Promise<Partner>;
  updateRenewal(partnerId: ID, input: { status: PartnerRenewalStatus; reminderDate?: ISODate; notes?: string }): Promise<Partner>;
  toggleRelationshipChecklist(partnerId: ID, stage: PartnerRelationshipStage, itemId: string, done: boolean): Promise<Partner>;
  /** Partner-facing: update rent for one of their rooms. Applies to new bookings only; Hostella is notified (an approval step is PD-19). */
  updateRoomPrice(partnerId: ID, propertyId: ID, roomId: ID, monthlyRent: number): Promise<Room>;
}

export interface ReportService {
  dashboard(): Promise<AdminDashboardSummary>;
  report(key: ReportKey, filters: ReportFilters): Promise<ReportResult>;
  search(q: string): Promise<GlobalSearchResult[]>;
}

export interface UserService {
  list(query: PageQuery & { role?: User['role'] }): Promise<Page<User>>;
  employees(): Promise<EmployeeRef[]>;
  create(input: UserInput): Promise<User>;
  update(id: ID, input: UserInput): Promise<User>;
}

export interface NotificationService {
  list(): Promise<AppNotification[]>;
  markRead(id: ID): Promise<void>;
  markAllRead(): Promise<void>;
}

export interface PublicService {
  submitEnquiry(input: EnquiryInput): Promise<{ reference: string }>;
}

export interface Services {
  auth: AuthService;
  properties: PropertyService;
  customers: CustomerService;
  bookings: BookingService;
  payments: PaymentService;
  partnerOnboarding: PartnerOnboardingService;
  sales: SalesService;
  onboarding: OnboardingService;
  tickets: TicketService;
  partners: PartnerService;
  reports: ReportService;
  users: UserService;
  notifications: NotificationService;
  public: PublicService;
}

export type { Activity };
