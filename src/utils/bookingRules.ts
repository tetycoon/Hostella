/**
 * Booking integrity rules shared by the UI and the mock backend.
 * The real backend must implement the same rules (docs/06-backend-integration.md).
 */
import type { Booking, BookingStatus, PaymentStatus } from '@/types';

/** Statuses that hold or occupy a bed. */
export const BED_HOLDING_STATUSES: BookingStatus[] = [
  'PENDING_AVAILABILITY', 'PENDING_PAYMENT', 'PAYMENT_UNDER_VERIFICATION', 'CONFIRMED', 'CHECKED_IN', 'CANCELLATION_REQUESTED',
];

export function holdsBed(status: BookingStatus): boolean {
  return BED_HOLDING_STATUSES.includes(status);
}

/** Half-open interval overlap: [aStart, aEnd) vs [bStart, bEnd). Undefined end = open-ended. */
export function rangesOverlap(aStart: string, aEnd: string | undefined, bStart: string, bEnd: string | undefined): boolean {
  const as = Date.parse(aStart);
  const ae = aEnd ? Date.parse(aEnd) : Number.POSITIVE_INFINITY;
  const bs = Date.parse(bStart);
  const be = bEnd ? Date.parse(bEnd) : Number.POSITIVE_INFINITY;
  return as < be && bs < ae;
}

/** Bookings that would conflict with allocating `bedId` from `moveIn` (to `moveOut`). */
export function findBedConflicts(
  bookings: Pick<Booking, 'id' | 'bedId' | 'status' | 'moveInDate' | 'moveOutDate'>[],
  bedId: string,
  moveIn: string,
  moveOut?: string,
  excludeBookingId?: string,
) {
  return bookings.filter(
    (b) => b.bedId === bedId && b.id !== excludeBookingId && holdsBed(b.status) && rangesOverlap(b.moveInDate, b.moveOutDate, moveIn, moveOut),
  );
}

/**
 * Next status after availability/payment changes. A booking becomes CONFIRMED
 * only when availability is confirmed AND the payment is VERIFIED.
 */
export function deriveBookingStatus(
  current: BookingStatus,
  availabilityConfirmed: boolean,
  paymentStatus: PaymentStatus | 'NOT_INITIATED',
): BookingStatus {
  const terminal: BookingStatus[] = ['CHECKED_IN', 'COMPLETED', 'CANCELLED', 'REJECTED', 'CANCELLATION_REQUESTED'];
  if (terminal.includes(current)) return current;
  if (!availabilityConfirmed) return 'PENDING_AVAILABILITY';
  if (paymentStatus === 'VERIFIED') return 'CONFIRMED';
  if (paymentStatus === 'AWAITING_VERIFICATION') return 'PAYMENT_UNDER_VERIFICATION';
  return 'PENDING_PAYMENT';
}

export function canDownloadReceipt(p: { status: PaymentStatus; direction: string; receiptNumber?: string }): boolean {
  return p.status === 'VERIFIED' && p.direction === 'INCOMING' && Boolean(p.receiptNumber);
}
