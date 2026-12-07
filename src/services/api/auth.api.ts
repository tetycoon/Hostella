import type { AuthService, AuthSession } from '../contracts';
import { tokenStore } from '../auth/tokenStore';
import { http, post } from './http';

function keep(session: AuthSession): AuthSession {
  tokenStore.set(session.accessToken);
  return session;
}

export const authApi: AuthService = {
  login: (req) => post<AuthSession>('/auth/login', req).then(keep),
  register: (req) => post<AuthSession>('/auth/register', req).then(keep),
  async restore() {
    try {
      // Uses the httpOnly refresh cookie set by /auth/login.
      return keep(await post<AuthSession>('/auth/refresh'));
    } catch {
      return null;
    }
  },
  async logout() {
    try {
      await http.post('/auth/logout');
    } finally {
      tokenStore.set(null);
    }
  },
  requestPasswordReset: (email) => post('/auth/password-reset', { email }),
};
