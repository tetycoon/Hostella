import type { CustomerService } from '../contracts';
import { matchesText, paginate, sortBy } from '@/mocks/db';
import { badRequest, db, findOr404, nextId, notifyStaff, nowIso, requireCustomerId, requireStaff, respond } from './kernel';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

export const customersMock: CustomerService = {
  list: (q) =>
    respond(() => {
      requireStaff();
      const items = db.customers
        .filter((c) => !q.segment || c.segment === q.segment)
        .filter((c) => matchesText(q.q, `${c.firstName} ${c.lastName}`, c.email, c.phone, c.organisation));
      return paginate(sortBy(items, q.sort ?? 'createdAt,desc'), q.page, q.size);
    }),
  get: (id) => respond(() => { requireStaff(); return findOr404(db.customers, id, 'Customer'); }),
  me: () => respond(() => findOr404(db.customers, requireCustomerId(), 'Customer')),
  updateMe: (input) =>
    respond(() => {
      const c = findOr404(db.customers, requireCustomerId(), 'Customer');
      Object.assign(c, input);
      const u = db.users.find((x) => x.customerId === c.id);
      if (u) { u.name = `${c.firstName} ${c.lastName}`; u.phone = c.phone; }
      return c;
    }),
  uploadMyDocument: (category, file) =>
    respond(() => {
      const c = findOr404(db.customers, requireCustomerId(), 'Customer');
      if (file.size > MAX_UPLOAD_BYTES) throw badRequest('Files must be 5 MB or smaller.');
      if (!ALLOWED.includes(file.type)) throw badRequest('Upload a PDF, JPG or PNG file.');
      // Mock: only metadata is kept. The file itself is discarded (never stored in the browser).
      const existing = c.documents.find((d) => d.category === category && d.status !== 'VERIFIED');
      const doc = existing ?? { id: nextId('doc'), name: category, category, status: 'REQUIRED' as const };
      Object.assign(doc, { name: file.name, status: 'SUBMITTED', uploadedAt: nowIso(), note: 'Development mode: file not stored.' });
      if (!existing) c.documents.push(doc);
      db.onboarding.filter((o) => o.customerId === c.id).forEach((o) => {
        const k = o.kycDocuments.find((d) => d.category === category);
        if (k) Object.assign(k, doc); else o.kycDocuments.push({ ...doc });
      });
      notifyStaff('Document submitted', `${c.firstName} ${c.lastName} uploaded ${category}.`, '/admin/onboarding');
      return doc;
    }),
};
