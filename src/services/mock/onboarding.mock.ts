import type { OnboardingService } from '../contracts';
import { customerOnboardingProcess } from '@/config/processes';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import type { OnboardingCase } from '@/types';
import { badRequest, db, findOr404, forbidden, nowIso, refreshBooking, requireStaff, requireUser, respond, syncBedStatuses } from './kernel';
import { employeeRef, logActivity } from './pipeline';

const get = (id: string) => findOr404(db.onboarding, id, 'Onboarding case');

function stageGuard(c: OnboardingCase) {
  const b = db.bookings.find((x) => x.id === c.bookingId);
  switch (c.currentStage) {
    case 'ALLOCATION':
      if (!b?.availabilityConfirmed) throw badRequest('Availability must be confirmed (partner acknowledgement for Beyond properties).');
      break;
    case 'PAYMENT':
      if (b?.paymentStatus !== 'VERIFIED') throw badRequest('The booking payment is not verified yet.');
      break;
    case 'DOCUMENTATION':
      if (c.kycDocuments.some((d) => d.status !== 'VERIFIED')) throw badRequest('All KYC documents must be verified before moving on.');
      break;
    case 'CHECK_IN':
      if (!c.checkIn) throw badRequest('Record the check-in before completing this stage.');
      break;
    case 'REVIEW':
      break;
  }
}

export const onboardingMock: OnboardingService = {
  list: (q) =>
    respond(() => {
      requireStaff();
      const items = db.onboarding
        .filter((c) => !q.stage || c.currentStage === q.stage)
        .filter((c) => !q.propertyId || c.propertyId === q.propertyId)
        .filter((c) => matchesText(q.q, c.customerName, c.bookingNumber, c.propertyName, c.code));
      return paginate(sortBy(items, q.sort ?? 'moveInDate,asc'), q.page, q.size);
    }),
  get: (id) =>
    respond(() => {
      const u = requireUser();
      const c = get(id);
      if (u.role === 'CUSTOMER' && c.customerId !== u.customerId) throw forbidden();
      if (u.role === 'PARTNER_USER') throw forbidden();
      return c;
    }),
  mine: () => respond(() => { const u = requireUser(); return db.onboarding.filter((c) => c.customerId === u.customerId); }),
  toggleChecklist: (id, stage, itemId, done) =>
    respond(() => {
      const u = requireStaff();
      const c = get(id);
      const st = c.stages.find((s) => s.stage === stage);
      const item = st?.checklist.find((x) => x.id === itemId);
      if (!item) throw badRequest('Checklist item not found.');
      if (stage === 'PAYMENT' && done && db.bookings.find((b) => b.id === c.bookingId)?.paymentStatus !== 'VERIFIED') {
        throw badRequest('Payment items can only be ticked after the payment is verified.');
      }
      if (stage === 'DOCUMENTATION' && done && item.label.includes('verified') && c.kycDocuments.some((d) => d.status !== 'VERIFIED')) {
        throw badRequest('Verify each KYC document first.');
      }
      Object.assign(item, { done, doneAt: done ? nowIso() : undefined, doneBy: done ? u.name : undefined });
      c.updatedAt = nowIso();
      return c;
    }),
  advance: (id) =>
    respond(() => {
      const u = requireStaff();
      const c = get(id);
      const idx = customerOnboardingProcess.stages.findIndex((s) => s.key === c.currentStage);
      const st = c.stages[idx]!;
      const open = st.checklist.filter((x) => !x.done);
      if (open.length) throw badRequest(`Complete the checklist first: ${open.map((x) => x.label).join(', ')}.`, 'CHECKPOINT_INCOMPLETE');
      stageGuard(c);
      st.status = 'COMPLETED';
      st.completedAt = nowIso();
      st.completedBy = u.name;
      const next = customerOnboardingProcess.stages[idx + 1];
      if (next) {
        c.currentStage = next.key;
        const ns = c.stages[idx + 1]!;
        ns.status = 'IN_PROGRESS';
        ns.startedAt = nowIso();
        logActivity(c, 'STAGE_CHANGE', `${customerOnboardingProcess.stages[idx]!.label} completed → ${next.label}`, u.name);
      } else {
        logActivity(c, 'STAGE_CHANGE', 'Onboarding completed', u.name);
      }
      return c;
    }),
  setKycStatus: (id, documentId, status, note) =>
    respond(() => {
      const u = requireStaff();
      const c = get(id);
      const d = findOr404(c.kycDocuments, documentId, 'Document');
      if (status === 'VERIFIED' && d.status !== 'SUBMITTED') throw badRequest('Only submitted documents can be verified.');
      Object.assign(d, { status, note, verifiedAt: status === 'VERIFIED' ? nowIso() : undefined, verifiedBy: status === 'VERIFIED' ? u.name : undefined });
      const cust = db.customers.find((x) => x.id === c.customerId);
      const cd = cust?.documents.find((x) => x.category === d.category);
      if (cd) Object.assign(cd, d);
      logActivity(c, 'DOCUMENT', `${d.name}: ${status.toLowerCase()}${note ? ` — ${note}` : ''}`, u.name);
      return c;
    }),
  saveWelcomeInfo: (id, info) => respond(() => { const u = requireStaff(); const c = get(id); c.welcomeInfo = info; logActivity(c, 'NOTE', 'Welcome information updated', u.name); return c; }),
  recordCheckIn: (id, data) =>
    respond(() => {
      const u = requireStaff();
      const c = get(id);
      if (c.currentStage !== 'CHECK_IN') throw badRequest('Check-in can be recorded only at the Check-in stage.');
      if (!data.identityVerified) throw badRequest('Identity must be verified at check-in.');
      const b = findOr404(db.bookings, c.bookingId, 'Booking');
      if (b.status !== 'CONFIRMED') throw badRequest('Only confirmed bookings can be checked in.');
      c.checkIn = { at: nowIso(), by: u.name, ...data };
      c.stages.find((s) => s.stage === 'CHECK_IN')!.checklist.forEach((x) => { x.done = true; x.doneAt = nowIso(); x.doneBy = u.name; });
      b.status = 'CHECKED_IN';
      b.activities.push({ id: `act-${Date.now()}`, type: 'STATUS_CHANGE', message: 'Checked in', by: u.name, at: nowIso() });
      refreshBooking(b, u.name);
      syncBedStatuses();
      logActivity(c, 'SYSTEM', 'Check-in recorded', u.name);
      return c;
    }),
  submitFeedback: (id, rating, comment) =>
    respond(() => {
      const u = requireUser();
      const c = get(id);
      if (u.role === 'CUSTOMER' && c.customerId !== u.customerId) throw forbidden();
      if (rating < 1 || rating > 5) throw badRequest('Rating must be between 1 and 5.');
      c.feedback = { rating, comment, at: nowIso() };
      const fb = c.stages.find((s) => s.stage === 'REVIEW')?.checklist.find((x) => x.label === 'Feedback collected');
      if (fb) fb.done = true;
      logActivity(c, 'NOTE', `Post check-in feedback: ${rating}/5`, u.name);
      return c;
    }),
  addActivity: (id, a) => respond(() => { const u = requireStaff(); const c = get(id); logActivity(c, a.type, a.message, u.name); return c; }),
  assign: (id, employeeId) => respond(() => { const u = requireStaff(); const c = get(id); c.assignedTo = employeeRef(employeeId); logActivity(c, 'SYSTEM', `Assigned to ${c.assignedTo.name}`, u.name); return c; }),
};
