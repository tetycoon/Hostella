import type { ID, ISODate, Money } from './common';

export type PaymentType = 'BOOKING_ADVANCE' | 'DEPOSIT' | 'MONTHLY_RENT' | 'REFUND' | 'PARTNER_PAYOUT';
export type PaymentDirection = 'INCOMING' | 'OUTGOING';
export type PaymentMethod = 'UPI' | 'CARD' | 'NET_BANKING' | 'BANK_TRANSFER' | 'CASH';

/**
 * VERIFIED may only be set by the backend from a verified gateway response
 * or a recorded finance verification. The frontend never infers it.
 */
export type PaymentStatus = 'DUE' | 'INITIATED' | 'AWAITING_VERIFICATION' | 'VERIFIED' | 'FAILED' | 'REFUNDED' | 'CANCELLED';

export type VerificationSource = 'GATEWAY_WEBHOOK' | 'FINANCE_MANUAL';

export interface Payment {
  id: ID;
  paymentNumber: string;
  type: PaymentType;
  direction: PaymentDirection;
  amount: Money;
  status: PaymentStatus;
  method?: PaymentMethod;
  bookingId?: ID;
  bookingNumber?: string;
  customerId?: ID;
  customerName?: string;
  partnerId?: ID;
  partnerName?: string;
  propertyId?: ID;
  propertyName?: string;
  dueDate?: ISODate;
  paidAt?: ISODate;
  gatewayReference?: string;
  verification?: { source: VerificationSource; verifiedAt: ISODate; verifiedBy?: string };
  /** Issued only for VERIFIED incoming payments. */
  receiptNumber?: string;
  note?: string;
  /** True when produced by the development simulator (never in production). */
  simulated?: boolean;
  createdAt: ISODate;
}

export interface PaymentQuery {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  type?: PaymentType;
  status?: PaymentStatus;
  direction?: PaymentDirection;
  bookingId?: ID;
  customerId?: ID;
  partnerId?: ID;
  propertyId?: ID;
  from?: ISODate;
  to?: ISODate;
}

/** Returned when a customer starts paying; the gateway step happens outside the SPA. */
export interface PaymentInitiation {
  paymentId: ID;
  amount: Money;
  /** Gateway checkout/redirect URL in production. Null in mock mode. */
  checkoutUrl: string | null;
  simulated: boolean;
}

export type CommissionStatementStatus = 'DRAFT' | 'SHARED' | 'APPROVED' | 'PAID' | 'DISPUTED';

export interface CommissionStatement {
  id: ID;
  statementNumber: string;
  partnerId: ID;
  partnerName: string;
  period: string; // yyyy-MM
  bookingsCount: number;
  grossCollections: Money;
  commissionAmount: Money;
  payoutAmount: Money;
  status: CommissionStatementStatus;
  /** Free text until the commission model is agreed (PD-06). */
  basis: string;
  generatedAt: ISODate;
}
