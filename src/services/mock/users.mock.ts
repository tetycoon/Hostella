import type { NotificationService, PublicService, UserService } from '../contracts';
import { ROLE_PERMISSIONS } from '@/config/permissions';
import { salesProcess } from '@/config/processes';
import { buildStages } from '@/mocks/seed';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import type { Lead, User } from '@/types';
import { badRequest, conflict, db, findOr404, forbidden, nextId, nextNumber, notifyStaff, nowIso, requireStaff, requireUser, respond } from './kernel';

function requireUserAdmin() {
  const u = requireStaff();
  if (!ROLE_PERMISSIONS[u.role].includes('users:write')) throw forbidden();
  return u;
}

export const usersMock: UserService = {
  list: (q) =>
    respond(() => {
      const u = requireStaff();
      if (!ROLE_PERMISSIONS[u.role].includes('users:read')) throw forbidden();
      const items = db.users.filter((x) => !q.role || x.role === q.role).filter((x) => matchesText(q.q, x.name, x.email));
      return paginate(sortBy(items, q.sort ?? 'name,asc'), q.page, q.size);
    }),
  employees: () => respond(() => { requireStaff(); return db.users.filter((u) => u.status === 'ACTIVE' && u.role !== 'CUSTOMER' && u.role !== 'PARTNER_USER').map((u) => ({ id: u.id, name: u.name })); }),
  create: (input) =>
    respond(() => {
      requireUserAdmin();
      if (db.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) throw conflict('A user with this email already exists.');
      if (input.role === 'PARTNER_USER' && !input.partnerId) throw badRequest('Partner users must be linked to a partner.');
      if (input.role === 'CUSTOMER') throw badRequest('Customers register themselves through the website.');
      const user: User = { id: nextId('u'), ...input, status: 'INVITED', createdAt: nowIso() };
      db.users.push(user);
      return user;
    }),
  update: (id, input) =>
    respond(() => {
      const me = requireUserAdmin();
      const user = findOr404(db.users, id, 'User');
      if (user.id === me.id && (input.role !== user.role || input.status === 'DISABLED')) throw badRequest('You cannot change your own role or disable yourself.');
      if (input.role === 'PARTNER_USER' && !input.partnerId) throw badRequest('Partner users must be linked to a partner.');
      Object.assign(user, input);
      return user;
    }),
};

export const notificationsMock: NotificationService = {
  list: () => respond(() => { const u = requireUser(); return db.notifications.filter((n) => n.userId === u.id).slice(0, 30); }),
  markRead: (id) => respond(() => { const u = requireUser(); const n = db.notifications.find((x) => x.id === id && x.userId === u.id); if (n) n.read = true; }),
  markAllRead: () => respond(() => { const u = requireUser(); db.notifications.filter((n) => n.userId === u.id).forEach((n) => { n.read = true; }); }),
};

export const publicMock: PublicService = {
  submitEnquiry: (input) =>
    respond(() => {
      if (!input.consent) throw badRequest('Please agree to be contacted.');
      const property = input.propertyId ? db.properties.find((p) => p.id === input.propertyId) : undefined;
      const lead: Lead = {
        id: nextId('ld'), code: nextNumber('LD'), name: input.name, phone: input.phone, email: input.email, source: 'WEBSITE', segment: 'B2C', stage: 'LEAD_GENERATION', outcome: 'OPEN',
        requirements: { preferredCity: property?.address.city, preferredLocality: property?.address.locality, moveInDate: input.moveInDate, budgetMax: input.budget, preferences: input.message },
        matchedPropertyIds: property ? [property.id] : [], presentedPropertyIds: [], visits: [], followUps: [],
        stages: buildStages(salesProcess, 'LEAD_GENERATION').map((s) => ({ ...s, checklist: s.checklist.map((c) => ({ ...c, done: s.stage === 'LEAD_GENERATION' })) })),
        activities: [{ id: nextId('act'), type: 'SYSTEM', message: `Website ${input.type === 'VISIT_REQUEST' ? `visit request${input.preferredDate ? ` for ${input.preferredDate}` : ''}` : 'enquiry'}${property ? ` · ${property.name}` : ''}${input.message ? ` — "${input.message}"` : ''}`, by: 'Website', at: nowIso() }],
        createdAt: nowIso(), updatedAt: nowIso(),
      };
      db.leads.unshift(lead);
      notifyStaff('New website enquiry', `${lead.name}${property ? ` · ${property.name}` : ''}`, `/admin/sales/${lead.id}`);
      return { reference: lead.code };
    }),
};
