import type { PartnerOnboardingService } from '../contracts';
import { partnerOnboardingProcess, partnerRelationshipProcess } from '@/config/processes';
import { buildStages } from '@/mocks/seed';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import type { Partner, PartnerLead } from '@/types';
import { badRequest, conflict, db, findOr404, nextId, nextNumber, nowIso, requireStaff, respond } from './kernel';
import { assign, logActivity, moveStage, staffName, toggleChecklist } from './pipeline';

const get = (id: string) => findOr404(db.partnerLeads, id, 'Partner lead');

export const partnerOnboardingMock: PartnerOnboardingService = {
  list: (q) =>
    respond(() => {
      requireStaff();
      const items = db.partnerLeads
        .filter((l) => !q.stage || l.currentStage === q.stage)
        .filter((l) => !q.outcome || l.outcome === q.outcome)
        .filter((l) => !q.assignedTo || l.assignedTo?.id === q.assignedTo)
        .filter((l) => matchesText(q.q, l.businessName, l.contactName, l.city, l.locality, l.code));
      return paginate(sortBy(items, q.sort ?? 'updatedAt,desc'), q.page, q.size ?? 100);
    }),
  get: (id) => respond(() => { requireStaff(); return get(id); }),
  create: (input) =>
    respond(() => {
      const u = requireStaff();
      const lead: PartnerLead = {
        id: nextId('pl'), code: nextNumber('PL'), ...input, decisionMakerIdentified: false, currentStage: 'IDENTIFY', outcome: 'OPEN',
        stages: buildStages(partnerOnboardingProcess, 'IDENTIFY').map((s) => ({ ...s, checklist: s.checklist.map((c) => ({ ...c, done: false })) })),
        assignedTo: { id: u.id, name: u.name }, documents: [], activities: [], createdAt: nowIso(), updatedAt: nowIso(),
      };
      logActivity(lead, 'SYSTEM', 'Partner lead created', u.name);
      db.partnerLeads.unshift(lead);
      return lead;
    }),
  update: (id, input) => respond(() => { const l = get(id); Object.assign(l, input); logActivity(l, 'NOTE', 'Details updated', staffName()); return l; }),
  moveStage: (id, stage) =>
    respond(() => {
      const l = get(id);
      moveStage(l, partnerOnboardingProcess, l.currentStage, stage, staffName(), (target) => {
        if (target === 'AGREEMENT' && !l.commercials?.agreed) throw badRequest('Record agreed commercials before moving to Agreement.');
        if (target === 'ONBOARD' && !['SIGNED', 'APPROVED'].includes(l.agreement?.status ?? '')) throw badRequest('The partner agreement must be signed before onboarding.');
      });
      l.currentStage = stage;
      return l;
    }),
  toggleChecklist: (id, stage, itemId, done) => respond(() => { const l = get(id); toggleChecklist(l, stage, itemId, done, staffName()); return l; }),
  addActivity: (id, a) => respond(() => { const l = get(id); logActivity(l, a.type, a.message, staffName()); return l; }),
  assign: (id, employeeId) => respond(() => { const l = get(id); assign(l, employeeId, staffName()); return l; }),
  setOutcome: (id, outcome, reason) =>
    respond(() => {
      const l = get(id);
      l.outcome = outcome;
      logActivity(l, 'STATUS_CHANGE', `Marked ${outcome.toLowerCase().replace('_', ' ')}${reason ? ` — ${reason}` : ''}`, staffName());
      return l;
    }),
  setFollowUpDate: (id, date) => respond(() => { const l = get(id); l.followUpDate = date ?? undefined; logActivity(l, 'NOTE', date ? `Follow-up set for ${date}` : 'Follow-up cleared', staffName()); return l; }),
  saveQualification: (id, q) => respond(() => { const l = get(id); l.qualification = q; logActivity(l, 'DOCUMENT', 'Qualification form saved', staffName()); return l; }),
  saveAssessment: (id, a) => respond(() => { const l = get(id); l.assessment = { ...a, assessedAt: nowIso() }; logActivity(l, 'DOCUMENT', 'Property assessment saved', staffName()); return l; }),
  saveCommercials: (id, c) => respond(() => { const l = get(id); l.commercials = c; logActivity(l, 'DOCUMENT', `Commercial proposal saved${c.agreed ? ' (agreed)' : ''}`, staffName()); return l; }),
  setAgreementStatus: (id, status, reference) =>
    respond(() => {
      const l = get(id);
      l.agreement = { status, reference: reference ?? l.agreement?.reference, signedAt: status === 'SIGNED' || status === 'APPROVED' ? (l.agreement?.signedAt ?? nowIso()) : undefined };
      logActivity(l, 'DOCUMENT', `Agreement ${status.toLowerCase().replace('_', ' ')}`, staffName());
      return l;
    }),
  convertToPartner: (id) =>
    respond(() => {
      const u = requireStaff();
      const l = get(id);
      if (l.partnerId) throw conflict('This lead is already linked to a partner.');
      if (!['ONBOARD', 'SALES_READY'].includes(l.currentStage)) throw badRequest('Convert at the Onboard stage, after the agreement is signed.');
      const partner: Partner = {
        id: nextId('pt'), code: nextNumber('PTR'), businessName: l.businessName, displayName: l.businessName, status: 'ONBOARDING', city: l.city,
        contacts: [{ id: nextId('pc'), name: l.contactName, role: 'Primary contact', phone: l.phone, email: l.email, isPrimary: true }],
        propertyIds: [], relationshipStages: buildStages(partnerRelationshipProcess, 'ACTIVE_PARTNER').map((s) => ({ ...s, checklist: s.checklist.map((c) => ({ ...c, done: false })) })),
        renewal: { status: 'NOT_DUE' }, reviews: [], bankDetailsOnFile: false, onboardingLeadId: l.id, createdAt: nowIso(),
      };
      db.partners.push(partner);
      l.partnerId = partner.id;
      logActivity(l, 'SYSTEM', `Converted to partner ${partner.code}`, u.name);
      return partner;
    }),
};
