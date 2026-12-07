import { addHours } from 'date-fns';
import type { AuthService, AuthSession } from '../contracts';
import { tokenStore } from '../auth/tokenStore';
import { ApiError } from '../api/http';
import { conflict, db, mockSession, nextId, nowIso, respond } from './kernel';
import type { User } from '@/types';

function session(user: User): AuthSession {
  user.lastLoginAt = nowIso();
  mockSession.set(user.id);
  const token = `mock.${user.id}.${Date.now()}`; // not a real JWT
  tokenStore.set(token);
  return { accessToken: token, expiresAt: addHours(new Date(), 1).toISOString(), user };
}

/** Development-only list of demo accounts for the login screen. */
export function listDemoAccounts() {
  return db.users.filter((u) => u.status === 'ACTIVE').map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }));
}

export const authMock: AuthService = {
  login: ({ email }) =>
    respond(() => {
      // Development mode: passwords are NOT checked and never stored.
      const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || user.status !== 'ACTIVE') throw new ApiError(401, 'Invalid email or password.', 'BAD_CREDENTIALS');
      return session(user);
    }),
  register: (req) =>
    respond(() => {
      if (db.users.some((u) => u.email.toLowerCase() === req.email.toLowerCase())) throw conflict('An account with this email already exists.', 'EMAIL_TAKEN');
      const customerId = nextId('c');
      db.customers.push({ id: customerId, firstName: req.firstName, lastName: req.lastName, email: req.email, phone: req.phone, occupation: 'OTHER', segment: 'B2C', documents: [], createdAt: nowIso() });
      const user: User = { id: nextId('u'), name: `${req.firstName} ${req.lastName}`, email: req.email, phone: req.phone, role: 'CUSTOMER', status: 'ACTIVE', customerId, createdAt: nowIso() };
      db.users.push(user);
      return session(user);
    }),
  restore: () =>
    respond(() => {
      const user = mockSession.user();
      return user ? session(user) : null;
    }),
  logout: () =>
    respond(() => {
      mockSession.set(null);
      tokenStore.set(null);
    }),
  requestPasswordReset: () => respond(() => undefined),
};
