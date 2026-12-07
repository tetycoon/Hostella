import type { TicketService } from '../contracts';
import { customerRelationshipProcess } from '@/config/processes';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import type { Ticket } from '@/types';
import { holdsBed } from '@/utils/bookingRules';
import { badRequest, db, findOr404, forbidden, nextId, nextNumber, notify, notifyStaff, nowIso, partnerUsers, requireStaff, requireUser, respond } from './kernel';
import { employeeRef, logActivity } from './pipeline';

const get = (id: string) => findOr404(db.tickets, id, 'Ticket');

function setStage(t: Ticket, stage: Ticket['stage'], actor: string) {
  const label = customerRelationshipProcess.stages.find((s) => s.key === stage)?.label ?? stage;
  t.stage = stage;
  logActivity(t, 'STAGE_CHANGE', `Moved to ${label}`, actor);
}

export const ticketsMock: TicketService = {
  list: (q) =>
    respond(() => {
      requireStaff();
      const items = db.tickets
        .filter((t) => !q.status || t.status === q.status)
        .filter((t) => !q.priority || t.priority === q.priority)
        .filter((t) => !q.propertyId || t.propertyId === q.propertyId)
        .filter((t) => !q.assignedTo || t.assignedTo?.id === q.assignedTo)
        .filter((t) => matchesText(q.q, t.ticketNumber, t.subject, t.customerName, t.propertyName));
      return paginate(sortBy(items, q.sort ?? 'createdAt,desc'), q.page, q.size);
    }),
  get: (id) =>
    respond(() => {
      const u = requireUser();
      const t = get(id);
      if (u.role === 'CUSTOMER' && t.customerId !== u.customerId) throw forbidden();
      if (u.role === 'PARTNER_USER') throw forbidden();
      return t;
    }),
  mine: () => respond(() => { const u = requireUser(); return db.tickets.filter((t) => t.customerId === u.customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }),
  create: (input) =>
    respond(() => {
      const u = requireUser();
      if (u.role !== 'CUSTOMER') throw forbidden();
      const cust = findOr404(db.customers, u.customerId!, 'Customer');
      const p = findOr404(db.properties, input.propertyId, 'Property');
      const hasStay = db.bookings.some((b) => b.customerId === cust.id && b.propertyId === p.id && (holdsBed(b.status) || b.status === 'COMPLETED'));
      if (!hasStay) throw badRequest('You can raise requests only for properties you have booked.');
      const t: Ticket = {
        id: nextId('tk'), ticketNumber: nextNumber('TKT'), customerId: cust.id, customerName: `${cust.firstName} ${cust.lastName}`, propertyId: p.id, propertyName: p.name,
        bookingId: input.bookingId, category: input.category, priority: input.priority, status: 'OPEN', stage: 'REQUEST', subject: input.subject, description: input.description,
        partnerInvolved: p.ownershipType === 'BEYOND', escalations: [], activities: [], createdAt: nowIso(), updatedAt: nowIso(),
      };
      logActivity(t, 'SYSTEM', 'Ticket raised by resident', u.name);
      db.tickets.unshift(t);
      notifyStaff('New support ticket', `${t.ticketNumber} · ${t.subject}`, `/admin/support/${t.id}`);
      return t;
    }),
  setStatus: (id, status) =>
    respond(() => {
      const u = requireStaff();
      const t = get(id);
      if (status === 'RESOLVED' && !t.resolutionNotes) throw badRequest('Add resolution notes using "Resolve" before marking resolved.');
      t.status = status;
      logActivity(t, 'STATUS_CHANGE', `Status: ${status.replace('_', ' ').toLowerCase()}`, u.name);
      return t;
    }),
  moveStage: (id, stage) =>
    respond(() => {
      const u = requireStaff();
      const t = get(id);
      if (stage === 'ASSIGN' && !t.assignedTo) throw badRequest('Assign an owner first.');
      if (['CONFIRM', 'FEEDBACK', 'RETAIN'].includes(stage) && t.status !== 'RESOLVED') throw badRequest('Resolve the ticket before moving to this stage.');
      setStage(t, stage, u.name);
      return t;
    }),
  assign: (id, employeeId) =>
    respond(() => {
      const u = requireStaff();
      const t = get(id);
      t.assignedTo = employeeRef(employeeId);
      if (t.status === 'OPEN') t.status = 'IN_PROGRESS';
      if (['REQUEST', 'UNDERSTAND'].includes(t.stage)) setStage(t, 'ASSIGN', u.name);
      logActivity(t, 'SYSTEM', `Assigned to ${t.assignedTo.name}`, u.name);
      return t;
    }),
  addActivity: (id, a) => respond(() => { const u = requireStaff(); const t = get(id); logActivity(t, a.type, a.message, u.name); return t; }),
  escalate: (id, to, reason) =>
    respond(() => {
      const u = requireStaff();
      const t = get(id);
      t.escalations.push({ id: nextId('es'), level: t.escalations.length + 1, to, reason, at: nowIso() });
      if (t.stage !== 'COORDINATE') setStage(t, 'COORDINATE', u.name);
      logActivity(t, 'STATUS_CHANGE', `Escalated to ${to}: ${reason}`, u.name);
      if (to.toLowerCase().includes('partner')) {
        const p = db.properties.find((x) => x.id === t.propertyId);
        partnerUsers(p?.partnerId).forEach((pu) => notify(pu.id, 'Issue escalated', `${t.subject} at ${t.propertyName}`, '/partner/support'));
        if (p?.partnerId) {
          db.issues.unshift({ id: nextId('is'), partnerId: p.partnerId, code: nextNumber('ISS'), propertyId: p.id, propertyName: p.name, title: t.subject, description: reason, priority: t.priority, owner: 'Partner', status: 'OPEN', raisedBy: 'HOSTELLA', raisedAt: nowIso(), ticketId: t.id });
        }
      }
      return t;
    }),
  resolve: (id, notes) =>
    respond(() => {
      const u = requireStaff();
      const t = get(id);
      if (!notes.trim()) throw badRequest('Resolution notes are required.');
      t.resolutionNotes = notes;
      t.status = 'RESOLVED';
      t.resolvedAt = nowIso();
      setStage(t, 'CONFIRM', u.name);
      logActivity(t, 'STATUS_CHANGE', `Resolved: ${notes}`, u.name);
      const cu = db.users.find((x) => x.customerId === t.customerId);
      if (cu) notify(cu.id, 'Your request was resolved', `${t.ticketNumber}: please confirm and share feedback.`, `/portal/support/${t.id}`);
      return t;
    }),
  submitFeedback: (id, rating, comment) =>
    respond(() => {
      const u = requireUser();
      const t = get(id);
      if (u.role !== 'CUSTOMER' || t.customerId !== u.customerId) throw forbidden();
      if (t.status !== 'RESOLVED') throw badRequest('Feedback can be shared after the ticket is resolved.');
      t.feedback = { rating, comment, at: nowIso() };
      setStage(t, 'FEEDBACK', u.name);
      return t;
    }),
  reply: (id, message) =>
    respond(() => {
      const u = requireUser();
      const t = get(id);
      if (u.role !== 'CUSTOMER' || t.customerId !== u.customerId) throw forbidden();
      if (!message.trim()) throw badRequest('Message cannot be empty.');
      logActivity(t, 'NOTE', message, u.name);
      if (t.status === 'WAITING') t.status = 'IN_PROGRESS';
      return t;
    }),
};
