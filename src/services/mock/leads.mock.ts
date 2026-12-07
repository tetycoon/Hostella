import type { SalesService } from '../contracts';
import { salesProcess } from '@/config/processes';
import { buildStages } from '@/mocks/seed';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import type { Lead } from '@/types';
import { badRequest, db, findOr404, nextId, nextNumber, nowIso, requireStaff, respond, roomsOf, toSummary } from './kernel';
import { assign, logActivity, moveStage, staffName, toggleChecklist } from './pipeline';

const get = (id: string) => findOr404(db.leads, id, 'Lead');

export const leadsMock: SalesService = {
  list: (q) =>
    respond(() => {
      const u = requireStaff();
      const mineOnly = u.role === 'SALES_EXECUTIVE';
      const items = db.leads
        .filter((l) => !mineOnly || l.assignedTo?.id === u.id || !l.assignedTo)
        .filter((l) => !q.stage || l.stage === q.stage)
        .filter((l) => !q.outcome || l.outcome === q.outcome)
        .filter((l) => !q.source || l.source === q.source)
        .filter((l) => !q.assignedTo || l.assignedTo?.id === q.assignedTo)
        .filter((l) => matchesText(q.q, l.name, l.phone, l.email, l.code, l.organisation));
      return paginate(sortBy(items, q.sort ?? 'updatedAt,desc'), q.page, q.size ?? 200);
    }),
  get: (id) => respond(() => { requireStaff(); return get(id); }),
  create: (input) =>
    respond(() => {
      const u = requireStaff();
      const { note, ...rest } = input;
      const lead: Lead = {
        id: nextId('ld'), code: nextNumber('LD'), ...rest, stage: 'LEAD_GENERATION', outcome: 'OPEN', matchedPropertyIds: [], presentedPropertyIds: [], visits: [], followUps: [],
        assignedTo: { id: u.id, name: u.name }, stages: buildStages(salesProcess, 'LEAD_GENERATION').map((s) => ({ ...s, checklist: s.checklist.map((c) => ({ ...c, done: false })) })),
        activities: [], createdAt: nowIso(), updatedAt: nowIso(),
      };
      // Lead Generation checkpoint: source, contact details, basic requirement
      const lg = lead.stages[0]!;
      lg.checklist[0]!.done = Boolean(lead.source);
      lg.checklist[1]!.done = Boolean(lead.phone);
      lg.checklist[2]!.done = Boolean(lead.requirements.preferredCity || lead.requirements.budgetMax || lead.requirements.moveInDate);
      logActivity(lead, 'SYSTEM', 'Lead created', u.name);
      if (note) logActivity(lead, 'NOTE', note, u.name);
      db.leads.unshift(lead);
      return lead;
    }),
  update: (id, input) =>
    respond(() => {
      const l = get(id);
      const { note, ...rest } = input;
      Object.assign(l, rest);
      if (rest.requirements) {
        const r = l.requirements;
        const q = l.stages.find((s) => s.stage === 'QUALIFY')!;
        const map = [r.budgetMax ?? r.budgetMin, r.preferredCity ?? r.preferredLocality, r.moveInDate, r.sharing, r.preferences];
        q.checklist.forEach((c, i) => { if (map[i] != null && map[i] !== '') c.done = true; });
      }
      logActivity(l, 'NOTE', note ?? 'Lead details updated', staffName());
      return l;
    }),
  moveStage: (id, stage) =>
    respond(() => {
      const l = get(id);
      moveStage(l, salesProcess, l.stage, stage, staffName(), (target) => {
        const b = l.bookingId ? db.bookings.find((x) => x.id === l.bookingId) : undefined;
        if (target === 'PAYMENT' && !b) throw badRequest('Create the booking before moving to Payment.');
        if (target === 'CONFIRMATION' && b?.status !== 'CONFIRMED') throw badRequest('Confirmation needs a confirmed booking (availability confirmed and payment verified).');
      });
      l.stage = stage;
      if (stage === 'CONFIRMATION') { l.outcome = 'WON'; l.stages.forEach((s) => { s.status = 'COMPLETED'; }); }
      return l;
    }),
  toggleChecklist: (id, stage, itemId, done) =>
    respond(() => {
      const l = get(id);
      if (stage === 'PAYMENT' && done) {
        const b = l.bookingId ? db.bookings.find((x) => x.id === l.bookingId) : undefined;
        if (b?.paymentStatus !== 'VERIFIED') throw badRequest('Payment can only be ticked once the payment is verified by Finance or the gateway.');
      }
      toggleChecklist(l, stage, itemId, done, staffName());
      return l;
    }),
  addActivity: (id, a) => respond(() => { const l = get(id); logActivity(l, a.type, a.message, staffName()); return l; }),
  assign: (id, employeeId) => respond(() => { const l = get(id); assign(l, employeeId, staffName()); return l; }),
  setOutcome: (id, outcome, reason) =>
    respond(() => {
      const l = get(id);
      if (outcome === 'WON') throw badRequest('Leads are won automatically when the booking is confirmed.');
      l.outcome = outcome;
      l.lostReason = outcome === 'LOST' ? reason : undefined;
      logActivity(l, 'STATUS_CHANGE', `Marked ${outcome.toLowerCase().replace('_', ' ')}${reason ? ` — ${reason}` : ''}`, staffName());
      return l;
    }),
  setFollowUpDate: (id, date) =>
    respond(() => {
      const l = get(id);
      if (date) l.followUps.push({ id: nextId('fu'), dueAt: date, note: 'Follow-up', done: false });
      logActivity(l, 'NOTE', date ? `Follow-up set for ${date}` : 'Follow-up cleared', staffName());
      return l;
    }),
  matchProperties: (id) =>
    respond(() => {
      requireStaff();
      const r = get(id).requirements;
      return db.properties
        .filter((p) => p.status === 'ACTIVE' && p.salesReady)
        .filter((p) => !r.preferredCity || p.address.city === r.preferredCity)
        .filter((p) => !r.genderPreference || r.genderPreference === 'NOT_SPECIFIED' || p.genderPolicy === r.genderPreference || p.genderPolicy === 'CO_LIVING')
        .filter((p) => roomsOf(p.id).some((room) => (!r.budgetMax || room.monthlyRent <= r.budgetMax) && (!r.sharing || room.sharing === r.sharing) && room.beds.some((b) => b.status === 'AVAILABLE')))
        .map(toSummary)
        .sort((a, b) => Number(b.address.locality === r.preferredLocality) - Number(a.address.locality === r.preferredLocality));
    }),
  presentProperties: (id, propertyIds, channel) =>
    respond(() => {
      const l = get(id);
      if (!propertyIds.length) throw badRequest('Select at least one property to present.');
      l.matchedPropertyIds = [...new Set([...l.matchedPropertyIds, ...propertyIds])];
      l.presentedPropertyIds = [...new Set([...l.presentedPropertyIds, ...propertyIds])];
      const names = db.properties.filter((p) => propertyIds.includes(p.id)).map((p) => p.name).join(', ');
      logActivity(l, channel === 'WhatsApp' ? 'WHATSAPP' : 'EMAIL', `Presented via ${channel}: ${names}`, staffName());
      return l;
    }),
  scheduleVisit: (id, propertyId, scheduledAt) =>
    respond(() => {
      const l = get(id);
      const p = findOr404(db.properties, propertyId, 'Property');
      if (scheduledAt < new Date().toISOString()) throw badRequest('Visit time must be in the future.');
      const v = { id: nextId('v'), propertyId, propertyName: p.name, scheduledAt, status: 'SCHEDULED' as const };
      l.visits.push(v);
      logActivity(l, 'VISIT', `Visit scheduled at ${p.name}`, staffName());
      return v;
    }),
  updateVisit: (id, visitId, status, feedback) =>
    respond(() => {
      const l = get(id);
      const v = findOr404(l.visits, visitId, 'Visit');
      v.status = status;
      if (feedback) v.feedback = feedback;
      logActivity(l, 'VISIT', `Visit ${status.toLowerCase().replace('_', ' ')}${feedback ? ` — ${feedback}` : ''}`, staffName());
      return l;
    }),
  addFollowUp: (id, dueAt, note) =>
    respond(() => {
      const l = get(id);
      const f = { id: nextId('fu'), dueAt, note, done: false };
      l.followUps.push(f);
      logActivity(l, 'NOTE', `Follow-up scheduled: ${note}`, staffName());
      return f;
    }),
  completeFollowUp: (id, followUpId) =>
    respond(() => {
      const l = get(id);
      const f = findOr404(l.followUps, followUpId, 'Follow-up');
      f.done = true;
      logActivity(l, 'CALL', `Follow-up done: ${f.note}`, staffName());
      return l;
    }),
  linkBooking: (id, bookingId) =>
    respond(() => {
      const l = get(id);
      findOr404(db.bookings, bookingId, 'Booking');
      l.bookingId = bookingId;
      logActivity(l, 'SYSTEM', 'Booking linked', staffName());
      return l;
    }),
};
