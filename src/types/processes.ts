import type { Activity, DocumentRef, EmployeeRef, ID, ISODate, Money, StageProgress } from './common';
import type { CustomerSegment, Occupation } from './people';
import type { GenderPolicy, PropertyCategory } from './property';

/* ---------------- Partner Onboarding (Acquire Supply) ---------------- */
export type PartnerOnboardingStage =
  | 'IDENTIFY' | 'CONNECT' | 'QUALIFY' | 'EVALUATE' | 'COMMERCIALS' | 'AGREEMENT' | 'ONBOARD' | 'SALES_READY';

export type PipelineOutcome = 'OPEN' | 'WON' | 'LOST' | 'ON_HOLD';

export interface PartnerLead {
  id: ID;
  code: string;
  businessName: string;
  contactName: string;
  phone: string;
  email?: string;
  source: string;
  city: string;
  locality: string;
  propertyType: string;
  proposedCategory?: Extract<PropertyCategory, 'CIRCLE' | 'COLLECTIVE'>;
  estimatedBeds?: number;
  decisionMakerIdentified: boolean;
  currentStage: PartnerOnboardingStage;
  outcome: PipelineOutcome;
  stages: StageProgress<PartnerOnboardingStage>[];
  assignedTo?: EmployeeRef;
  followUpDate?: ISODate;
  qualification?: { commercialFit: boolean; propertyFit: boolean; operatorFit: boolean; notes?: string };
  assessment?: { scores: Record<string, number>; notes?: string; assessedAt?: ISODate };
  commercials?: { terms: string; pricingNotes?: string; paymentTerms?: string; responsibilities?: string; agreed: boolean };
  agreement?: { status: 'NOT_SENT' | 'SENT' | 'SIGNED' | 'APPROVED'; signedAt?: ISODate; reference?: string };
  documents: DocumentRef[];
  activities: Activity[];
  notes?: string;
  /** Created once the partner is onboarded. */
  partnerId?: ID;
  createdAt: ISODate;
  updatedAt: ISODate;
}

/* ---------------- Sales Funnel (Acquire Customer) ---------------- */
export type SalesStage =
  | 'LEAD_GENERATION' | 'QUALIFY' | 'MATCH' | 'PRESENT' | 'VISIT' | 'FOLLOW_UP' | 'BOOKING' | 'PAYMENT' | 'CONFIRMATION';

export type LeadSource = 'WEBSITE' | 'WALK_IN' | 'REFERRAL' | 'DIGITAL_LISTING' | 'SOCIAL' | 'INSTITUTION' | 'PARTNER' | 'PHONE' | 'OTHER';

export interface LeadRequirements {
  budgetMin?: Money;
  budgetMax?: Money;
  preferredCity?: string;
  preferredLocality?: string;
  moveInDate?: ISODate;
  sharing?: number;
  genderPreference?: GenderPolicy;
  occupation?: Occupation;
  preferences?: string;
}

export type VisitStatus = 'SCHEDULED' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED';

export interface PropertyVisit {
  id: ID;
  propertyId: ID;
  propertyName: string;
  scheduledAt: ISODate;
  status: VisitStatus;
  feedback?: string;
}

export interface FollowUp {
  id: ID;
  dueAt: ISODate;
  note: string;
  done: boolean;
}

export interface Lead {
  id: ID;
  code: string;
  name: string;
  phone: string;
  email?: string;
  source: LeadSource;
  segment: CustomerSegment;
  organisation?: string;
  stage: SalesStage;
  outcome: PipelineOutcome;
  lostReason?: string;
  requirements: LeadRequirements;
  matchedPropertyIds: ID[];
  presentedPropertyIds: ID[];
  visits: PropertyVisit[];
  followUps: FollowUp[];
  assignedTo?: EmployeeRef;
  bookingId?: ID;
  stages: StageProgress<SalesStage>[];
  activities: Activity[];
  createdAt: ISODate;
  updatedAt: ISODate;
}

/* ---------------- Customer Onboarding ---------------- */
export type CustomerOnboardingStage =
  | 'BOOKING' | 'ALLOCATION' | 'PAYMENT' | 'DOCUMENTATION' | 'PREPARATION' | 'CHECK_IN' | 'ORIENTATION' | 'REVIEW';

export interface OnboardingCase {
  id: ID;
  code: string;
  bookingId: ID;
  bookingNumber: string;
  customerId: ID;
  customerName: string;
  propertyId: ID;
  propertyName: string;
  moveInDate: ISODate;
  currentStage: CustomerOnboardingStage;
  stages: StageProgress<CustomerOnboardingStage>[];
  kycDocuments: DocumentRef[];
  assignedTo?: EmployeeRef;
  checkIn?: { at: ISODate; by: string; identityVerified: boolean; handoverNotes?: string };
  welcomeInfo?: { wifiNetwork?: string; accessInstructions?: string; contactPerson?: string; notes?: string };
  feedback?: { rating: number; comment?: string; at: ISODate };
  activities: Activity[];
  createdAt: ISODate;
  updatedAt: ISODate;
}

/* ---------------- Customer Relationship (Tickets) ---------------- */
export type CrmStage = 'REQUEST' | 'UNDERSTAND' | 'ASSIGN' | 'COORDINATE' | 'RESOLVE' | 'CONFIRM' | 'FEEDBACK' | 'RETAIN';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING' | 'RESOLVED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketCategory = 'MAINTENANCE' | 'HOUSEKEEPING' | 'WIFI' | 'FOOD' | 'LAUNDRY' | 'BILLING' | 'SAFETY' | 'ACCESS' | 'ROOMMATE' | 'MOVE_OUT' | 'RENEWAL' | 'OTHER';

export interface Escalation {
  id: ID;
  level: number;
  to: string;
  reason: string;
  at: ISODate;
}

export interface Ticket {
  id: ID;
  ticketNumber: string;
  customerId: ID;
  customerName: string;
  propertyId: ID;
  propertyName: string;
  bookingId?: ID;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  stage: CrmStage;
  subject: string;
  description: string;
  assignedTo?: EmployeeRef;
  /** Partner coordination needed (Beyond properties). */
  partnerInvolved: boolean;
  resolutionNotes?: string;
  escalations: Escalation[];
  feedback?: { rating: number; comment?: string; at: ISODate };
  activities: Activity[];
  createdAt: ISODate;
  updatedAt: ISODate;
  resolvedAt?: ISODate;
}

export interface TicketInput {
  propertyId: ID;
  bookingId?: ID;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  description: string;
}

/* ---------------- Partner & Partner Relationship ---------------- */
export type PartnerStatus = 'ONBOARDING' | 'ACTIVE' | 'PAUSED' | 'TERMINATED';
export type PartnerRelationshipStage =
  | 'ACTIVE_PARTNER' | 'AVAILABILITY' | 'BOOKINGS' | 'PAYMENTS' | 'PERFORMANCE' | 'ESCALATIONS' | 'RESOLUTIONS' | 'REVIEW' | 'RENEW_EXPAND';

export interface PartnerContact {
  id: ID;
  name: string;
  role: string;
  phone: string;
  email?: string;
  isPrimary: boolean;
}

export type AgreementStatus = 'DRAFT' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED' | 'TERMINATED';
export type PartnerRenewalStatus = 'NOT_DUE' | 'DUE_SOON' | 'IN_NEGOTIATION' | 'RENEWED' | 'NOT_RENEWING';

export interface PartnerAgreement {
  id: ID;
  reference: string;
  startDate: ISODate;
  endDate: ISODate;
  status: AgreementStatus;
  /** Free-text until PD-06 is decided. */
  commercialTerms: string;
  documents: DocumentRef[];
}

export interface AvailabilityUpdate {
  id: ID;
  propertyId: ID;
  propertyName: string;
  submittedAt: ISODate;
  submittedBy: string;
  availableBeds: number;
  note?: string;
  verified: boolean;
}

export interface PartnerIssue {
  id: ID;
  code: string;
  propertyId: ID;
  propertyName: string;
  title: string;
  description: string;
  priority: TicketPriority;
  owner: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  raisedBy: 'HOSTELLA' | 'PARTNER';
  raisedAt: ISODate;
  resolvedAt?: ISODate;
  resolution?: string;
  ticketId?: ID;
}

export interface PartnerReview {
  id: ID;
  period: string;
  rating: number;
  summary: string;
  reviewedBy: string;
  at: ISODate;
}

export interface Partner {
  id: ID;
  code: string;
  businessName: string;
  displayName: string;
  status: PartnerStatus;
  city: string;
  contacts: PartnerContact[];
  agreement?: PartnerAgreement;
  propertyIds: ID[];
  relationshipStages: StageProgress<PartnerRelationshipStage>[];
  renewal: { status: PartnerRenewalStatus; reminderDate?: ISODate; notes?: string };
  reviews: PartnerReview[];
  bankDetailsOnFile: boolean;
  onboardingLeadId?: ID;
  createdAt: ISODate;
}

export interface PartnerInput {
  businessName: string;
  displayName: string;
  city: string;
  contacts: Omit<PartnerContact, 'id'>[];
}

export interface PartnerPerformance {
  partnerId: ID;
  totalProperties: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyRate: number;
  bookingsThisMonth: number;
  pendingBookingRequests: number;
  pendingPayouts: Money;
  openIssues: number;
  averageTicketRating: number | null;
  avgAcknowledgementHours: number | null;
  monthly: { month: string; bookings: number; occupancyRate: number; collections: Money }[];
}
