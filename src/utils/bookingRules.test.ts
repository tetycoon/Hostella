import { describe, expect, it } from 'vitest';
import { canDownloadReceipt, deriveBookingStatus, findBedConflicts, rangesOverlap } from './bookingRules';

describe('rangesOverlap', () => {
  it('detects overlapping ranges', () => {
    expect(rangesOverlap('2026-01-01', '2026-03-01', '2026-02-01', '2026-04-01')).toBe(true);
  });
  it('treats ranges as half-open (move-out day = next move-in day is fine)', () => {
    expect(rangesOverlap('2026-01-01', '2026-03-01', '2026-03-01', undefined)).toBe(false);
  });
  it('treats missing end as open-ended', () => {
    expect(rangesOverlap('2026-01-01', undefined, '2030-01-01', undefined)).toBe(true);
  });
});

describe('findBedConflicts', () => {
  const bookings = [
    { id: 'b1', bedId: 'bed-1', status: 'CHECKED_IN' as const, moveInDate: '2026-01-01', moveOutDate: '2026-06-30' },
    { id: 'b2', bedId: 'bed-1', status: 'CANCELLED' as const, moveInDate: '2026-07-01', moveOutDate: undefined },
    { id: 'b3', bedId: 'bed-2', status: 'CONFIRMED' as const, moveInDate: '2026-07-01', moveOutDate: undefined },
  ];
  it('flags an active overlapping booking on the same bed', () => {
    expect(findBedConflicts(bookings, 'bed-1', '2026-05-01').map((b) => b.id)).toEqual(['b1']);
  });
  it('ignores cancelled bookings and other beds', () => {
    expect(findBedConflicts(bookings, 'bed-1', '2026-07-01')).toEqual([]);
  });
  it('can exclude the booking being re-allocated', () => {
    expect(findBedConflicts(bookings, 'bed-2', '2026-08-01', undefined, 'b3')).toEqual([]);
  });
});

describe('deriveBookingStatus', () => {
  it('never confirms without verified payment', () => {
    expect(deriveBookingStatus('PENDING_PAYMENT', true, 'AWAITING_VERIFICATION')).toBe('PAYMENT_UNDER_VERIFICATION');
    expect(deriveBookingStatus('PENDING_PAYMENT', true, 'INITIATED')).toBe('PENDING_PAYMENT');
  });
  it('never confirms without availability', () => {
    expect(deriveBookingStatus('PENDING_AVAILABILITY', false, 'VERIFIED')).toBe('PENDING_AVAILABILITY');
  });
  it('confirms when both conditions hold', () => {
    expect(deriveBookingStatus('PAYMENT_UNDER_VERIFICATION', true, 'VERIFIED')).toBe('CONFIRMED');
  });
  it('does not move terminal states', () => {
    expect(deriveBookingStatus('CANCELLED', true, 'VERIFIED')).toBe('CANCELLED');
  });
});

describe('canDownloadReceipt', () => {
  it('only for verified incoming payments with a receipt number', () => {
    expect(canDownloadReceipt({ status: 'VERIFIED', direction: 'INCOMING', receiptNumber: 'R1' })).toBe(true);
    expect(canDownloadReceipt({ status: 'AWAITING_VERIFICATION', direction: 'INCOMING', receiptNumber: 'R1' })).toBe(false);
    expect(canDownloadReceipt({ status: 'VERIFIED', direction: 'OUTGOING', receiptNumber: 'R1' })).toBe(false);
  });
});
