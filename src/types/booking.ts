import type { Activity, ID, ISODate, Money } from './common';
import type { PaymentStatus } from './payment';

/**
 * Booking lifecycle. A booking is CONFIRMED only after availability is confirmed
 * and the payment is VERIFIED (see docs/01 §3 integrity rules).
 */
export type BookingStatus =
  | 'PENDING_AVAILABILITY'
  | 'PENDING_PAYMENT'
  | 'PAYMENT_UNDER_VERIFICATION'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLATION_REQUESTED'
  | 'CANCELLED'
  | 'REJECTED';

export type BookingSource = 'WEBSITE' | 'SALES' | 'PARTNER' | 'WALK_IN';

export type PartnerAcknowledgement = 'NOT_REQUIRED' | 'PENDING' | 'ACKNOWLEDGED' | 'DECLINED';

export interface Booking {
  id: ID;
  bookingNumber: string;
  customerId: ID;
  customerName: string;
  propertyId: ID;
  propertyName: string;
  roomId: ID;
  roomNumber: string;
  bedId: ID;
  bedLabel: string;
  moveInDate: ISODate;
  moveOutDate?: ISODate;
  monthlyRent: Money;
  deposit: Money;
  /** Amount payable to secure the booking, as quoted by the backend (PD-07). */
  bookingAmount: Money;
  status: BookingStatus;
  paymentStatus: PaymentStatus | 'NOT_INITIATED';
  availabilityConfirmed: boolean;
  partnerAcknowledgement: PartnerAcknowledgement;
  source: BookingSource;
  leadId?: ID;
  specialRequests?: string;
  cancellation?: { requestedAt: ISODate; reason: string; decidedAt?: ISODate; decision?: 'APPROVED' | 'REJECTED'; note?: string };
  createdAt: ISODate;
  updatedAt: ISODate;
  activities: Activity[];
}

export interface BookingQuery {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  status?: BookingStatus;
  propertyId?: ID;
  customerId?: ID;
  partnerId?: ID;
  from?: ISODate;
  to?: ISODate;
}

export interface BookingQuoteRequest {
  propertyId: ID;
  roomId: ID;
  bedId: ID;
  moveInDate: ISODate;
}

export interface BookingQuote extends BookingQuoteRequest {
  monthlyRent: Money;
  deposit: Money;
  bookingAmount: Money;
  available: boolean;
  /** Explains how bookingAmount is derived. Sample rule in mock mode. */
  note: string;
}

export interface CreateBookingRequest extends BookingQuoteRequest {
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    occupation: 'STUDENT' | 'PROFESSIONAL' | 'OTHER';
    organisation?: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
  };
  specialRequests?: string;
  source: BookingSource;
  leadId?: ID;
}

/** Bed allocation inside an existing booking (admin). */
export interface AllocationRequest {
  roomId: ID;
  bedId: ID;
}

export type RenewalStatus = 'REQUESTED' | 'UNDER_REVIEW' | 'APPROVED' | 'DECLINED';

export interface RenewalRequest {
  id: ID;
  bookingId: ID;
  bookingNumber: string;
  customerId: ID;
  customerName: string;
  propertyName: string;
  requestedUntil: ISODate;
  note?: string;
  status: RenewalStatus;
  decisionNote?: string;
  requestedAt: ISODate;
  decidedAt?: ISODate;
}

export type EnquiryType = 'ENQUIRY' | 'VISIT_REQUEST' | 'CONTACT';

/** Public website enquiry. The backend turns it into a Sales lead (stage: Lead Generation). */
export interface EnquiryInput {
  type: EnquiryType;
  name: string;
  phone: string;
  email?: string;
  message?: string;
  propertyId?: ID;
  preferredDate?: ISODate;
  moveInDate?: ISODate;
  budget?: Money;
  /** Explicit consent to be contacted. */
  consent: boolean;
}
