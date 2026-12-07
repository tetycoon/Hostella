import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { can as canFn, type Permission } from '@/config/permissions';
import { api, type LoginRequest, type RegisterRequest } from '@/services';
import { SESSION_EXPIRED_EVENT } from '@/services/auth/tokenStore';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  status: 'loading' | 'authenticated' | 'anonymous';
  login: (req: LoginRequest) => Promise<User>;
  register: (req: RegisterRequest) => Promise<User>;
  logout: () => Promise<void>;
  can: (p: Permission) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('loading');

  useEffect(() => {
    let alive = true;
    api.auth.restore().then((s) => {
      if (!alive) return;
      setUser(s?.user ?? null);
      setStatus(s ? 'authenticated' : 'anonymous');
    });
    const onExpired = () => {
      setUser(null);
      setStatus('anonymous');
      qc.clear();
      toast.info('Your session has ended. Please sign in again.');
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => { alive = false; window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired); };
  }, [qc]);

  const login = useCallback(async (req: LoginRequest) => {
    const s = await api.auth.login(req);
    qc.clear();
    setUser(s.user);
    setStatus('authenticated');
    return s.user;
  }, [qc]);

  const register = useCallback(async (req: RegisterRequest) => {
    const s = await api.auth.register(req);
    qc.clear();
    setUser(s.user);
    setStatus('authenticated');
    return s.user;
  }, [qc]);

  const logout = useCallback(async () => {
    await api.auth.logout();
    qc.clear();
    setUser(null);
    setStatus('anonymous');
  }, [qc]);

  const value = useMemo<AuthState>(() => ({ user, status, login, register, logout, can: (p) => canFn(user, p) }), [user, status, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
