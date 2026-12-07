import type { PaymentService } from '../contracts';
import type { Payment } from '@/types';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import { canDownloadReceipt } from '@/utils/bookingRules';
import { formatDateTime, formatMoney } from '@/utils/format';
import {
  badRequest, db, findOr404, forbidden, nextId, nextNumber, notify, notifyStaff, nowIso, refreshBooking, requireStaff, requireUser, respond,
} from './kernel';
import { ROLE_PERMISSIONS } from '@/config/permissions';

function assertPaymentAccess(p: Payment) {
  const u = requireUser();
  if (u.role === 'CUSTOMER' && p.customerId !== u.customerId) throw forbidden();
  if (u.role === 'PARTNER_USER' && p.partnerId !== u.partnerId) throw forbidden();
  return u;
}

function requirePermission(perm: 'payments:verify' | 'payments:refund' | 'payments:payout') {
  const u = requireStaff();
  if (!ROLE_PERMISSIONS[u.role].includes(perm)) throw forbidden();
  return u;
}

function syncBookingPayment(p: Payment, actor: string) {
  if (!p.bookingId || p.type !== 'BOOKING_ADVANCE') return;
  const b = db.bookings.find((x) => x.id === p.bookingId);
  if (!b) return;
  b.paymentStatus = p.status;
  refreshBooking(b, actor);
}

export const paymentsMock: PaymentService = {
  list: (q) =>
    respond(() => {
      const u = requireUser();
      if (u.role === 'CUSTOMER') throw forbidden();
      const partnerId = u.role === 'PARTNER_USER' ? u.partnerId : q.partnerId;
      const items = db.payments
        .filter((p) => !partnerId || p.partnerId === partnerId)
        .filter((p) => !q.type || p.type === q.type)
        .filter((p) => !q.status || p.status === q.status)
        .filter((p) => !q.direction || p.direction === q.direction)
        .filter((p) => !q.bookingId || p.bookingId === q.bookingId)
        .filter((p) => !q.customerId || p.customerId === q.customerId)
        .filter((p) => !q.propertyId || p.propertyId === q.propertyId)
        .filter((p) => !q.from || (p.paidAt ?? p.dueDate ?? p.createdAt) >= q.from)
        .filter((p) => !q.to || (p.paidAt ?? p.dueDate ?? p.createdAt).slice(0, 10) <= q.to)
        .filter((p) => matchesText(q.q, p.paymentNumber, p.customerName, p.bookingNumber, p.partnerName, p.gatewayReference));
      return paginate(sortBy(items, q.sort ?? 'createdAt,desc'), q.page, q.size);
    }),

  get: (id) => respond(() => { const p = findOr404(db.payments, id, 'Payment'); assertPaymentAccess(p); return p; }),

  mine: () =>
    respond(() => {
      const u = requireUser();
      return db.payments.filter((p) => p.customerId === u.customerId).sort((a, b) => (b.paidAt ?? b.createdAt).localeCompare(a.paidAt ?? a.createdAt));
    }),

  initiate: (bookingId, method) =>
    respond(() => {
      const u = requireUser();
      const b = findOr404(db.bookings, bookingId, 'Booking');
      if (u.role === 'CUSTOMER' && b.customerId !== u.customerId) throw forbidden();
      if (!['PENDING_PAYMENT', 'PENDING_AVAILABILITY'].includes(b.status)) throw badRequest('This booking is not awaiting payment.');
      if (['AWAITING_VERIFICATION', 'VERIFIED'].includes(b.paymentStatus)) throw badRequest('A payment for this booking is already being processed.');
      const prop = db.properties.find((p) => p.id === b.propertyId);
      let p = db.payments.find((x) => x.bookingId === b.id && x.type === 'BOOKING_ADVANCE' && ['INITIATED', 'FAILED', 'DUE'].includes(x.status));
      if (!p) {
        p = {
          id: nextId('pay'), paymentNumber: nextNumber('PAY'), type: 'BOOKING_ADVANCE', direction: 'INCOMING', amount: b.bookingAmount, status: 'INITIATED',
          bookingId: b.id, bookingNumber: b.bookingNumber, customerId: b.customerId, customerName: b.customerName, propertyId: b.propertyId,
          propertyName: b.propertyName, partnerId: prop?.partnerId, createdAt: nowIso(), simulated: true, note: 'Development simulation — no money moved.',
        };
        db.payments.push(p);
      }
      p.status = 'INITIATED';
      p.method = method;
      syncBookingPayment(p, u.name);
      return { paymentId: p.id, amount: p.amount, checkoutUrl: null, simulated: true };
    }),

  simulateGatewayCompletion: (paymentId, outcome) =>
    respond(() => {
      const u = requireUser();
      const p = findOr404(db.payments, paymentId, 'Payment');
      assertPaymentAccess(p);
      if (p.status !== 'INITIATED') throw badRequest('Only initiated payments can be completed.');
      p.simulated = true;
      if (outcome === 'FAILED') {
        p.status = 'FAILED';
      } else {
        // Never VERIFIED here: verification needs a gateway webhook or Finance.
        p.status = 'AWAITING_VERIFICATION';
        p.paidAt = nowIso();
        p.gatewayReference = `SIM-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
        notifyStaff('Payment awaiting verification', `${p.paymentNumber} · ${formatMoney(p.amount)} (simulated)`, '/admin/payments?status=AWAITING_VERIFICATION');
      }
      syncBookingPayment(p, u.name);
      return p;
    }),

  verify: (paymentId, reference, note) =>
    respond(() => {
      const u = requirePermission('payments:verify');
      const p = findOr404(db.payments, paymentId, 'Payment');
      if (p.status !== 'AWAITING_VERIFICATION' && p.status !== 'DUE') throw badRequest('Only payments awaiting verification can be verified.');
      if (!reference.trim()) throw badRequest('A bank or gateway reference is required to verify a payment.');
      p.status = 'VERIFIED';
      p.paidAt ??= nowIso();
      p.gatewayReference = reference;
      p.verification = { source: 'FINANCE_MANUAL', verifiedAt: nowIso(), verifiedBy: u.name };
      p.receiptNumber = nextNumber('RCT');
      if (note) p.note = note;
      syncBookingPayment(p, u.name);
      const cu = db.users.find((x) => x.customerId === p.customerId);
      if (cu) notify(cu.id, 'Payment verified', `${formatMoney(p.amount)} received for ${p.bookingNumber ?? 'your stay'}. Receipt available.`, '/portal/payments');
      return p;
    }),

  markFailed: (paymentId, note) =>
    respond(() => {
      const u = requirePermission('payments:verify');
      const p = findOr404(db.payments, paymentId, 'Payment');
      if (p.status === 'VERIFIED' || p.status === 'REFUNDED') throw badRequest('Verified payments cannot be marked failed. Record a refund instead.');
      p.status = 'FAILED';
      p.note = note;
      syncBookingPayment(p, u.name);
      return p;
    }),

  recordOutgoing: (input) =>
    respond(() => {
      const u = requirePermission(input.type === 'REFUND' ? 'payments:refund' : 'payments:payout');
      if (input.amount <= 0) throw badRequest('Amount must be greater than zero.');
      const b = input.bookingId ? findOr404(db.bookings, input.bookingId, 'Booking') : undefined;
      const partner = input.partnerId ? findOr404(db.partners, input.partnerId, 'Partner') : undefined;
      if (input.type === 'REFUND' && !b) throw badRequest('Refunds must reference a booking.');
      if (input.type === 'PARTNER_PAYOUT' && !partner) throw badRequest('Payouts must reference a partner.');
      const p: Payment = {
        id: nextId('pay'), paymentNumber: nextNumber('PAY'), type: input.type, direction: 'OUTGOING', amount: input.amount, status: 'VERIFIED', method: input.method,
        bookingId: b?.id, bookingNumber: b?.bookingNumber, customerId: b?.customerId, customerName: b?.customerName, propertyId: b?.propertyId, propertyName: b?.propertyName,
        partnerId: partner?.id ?? db.properties.find((x) => x.id === b?.propertyId)?.partnerId, partnerName: partner?.displayName,
        paidAt: nowIso(), gatewayReference: input.reference, verification: { source: 'FINANCE_MANUAL', verifiedAt: nowIso(), verifiedBy: u.name }, note: input.note, createdAt: nowIso(),
      };
      db.payments.push(p);
      return p;
    }),

  downloadReceipt: (paymentId) =>
    respond(() => {
      const p = findOr404(db.payments, paymentId, 'Payment');
      assertPaymentAccess(p);
      if (!canDownloadReceipt(p)) throw badRequest('Receipts are available only for verified payments.');
      const lines = [
        'HOSTELLA · LIVING SPACES — PAYMENT RECEIPT',
        'DEVELOPMENT SAMPLE — NOT A TAX INVOICE',
        '',
        `Receipt number : ${p.receiptNumber}`,
        `Payment number : ${p.paymentNumber}`,
        `Booking        : ${p.bookingNumber ?? '—'}`,
        `Resident       : ${p.customerName ?? '—'}`,
        `Property       : ${p.propertyName ?? '—'}`,
        `Type           : ${p.type.replace(/_/g, ' ')}`,
        `Amount         : ${formatMoney(p.amount)}`,
        `Paid at        : ${formatDateTime(p.paidAt)}`,
        `Reference      : ${p.gatewayReference ?? '—'}`,
        `Verified by    : ${p.verification?.source === 'GATEWAY_WEBHOOK' ? 'Payment gateway' : (p.verification?.verifiedBy ?? '—')}`,
      ];
      return new Blob([lines.join('\n')], { type: 'text/plain' });
    }).then((b) => b as Blob),

  statements: (q) =>
    respond(() => {
      const u = requireUser();
      if (u.role === 'CUSTOMER') throw forbidden();
      const partnerId = u.role === 'PARTNER_USER' ? u.partnerId : q.partnerId;
      const items = db.statements.filter((s) => !partnerId || s.partnerId === partnerId).filter((s) => !q.status || s.status === q.status);
      return paginate(sortBy(items, 'period,desc'), q.page, q.size);
    }),

  setStatementStatus: (id, status) =>
    respond(() => {
      const u = requireUser();
      const s = findOr404(db.statements, id, 'Statement');
      if (u.role === 'PARTNER_USER') {
        if (s.partnerId !== u.partnerId || !['APPROVED', 'DISPUTED'].includes(status) || s.status !== 'SHARED') throw forbidden();
      } else {
        requirePermission('payments:payout');
      }
      s.status = status;
      return s;
    }),
};
