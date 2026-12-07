import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { PageSkeleton } from '@/components/common/States';
import { homePathFor, isStaff, type Permission } from '@/config/permissions';
import { useAuth } from '@/features/auth/AuthProvider';
import { ForbiddenPage } from '@/pages/public/StatusPages';

type Area = 'staff' | 'customer' | 'partner';

/**
 * Client-side route protection for UX only. The backend must reject
 * unauthorised API calls regardless of what the UI shows.
 */
export function RequireAuth({ area, children }: { area: Area; children: ReactNode }) {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <div className="container-page py-10"><PageSkeleton /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  const ok = (area === 'staff' && isStaff(user.role)) || (area === 'customer' && user.role === 'CUSTOMER') || (area === 'partner' && user.role === 'PARTNER_USER');
  if (!ok) return <Navigate to={homePathFor(user.role)} replace />;
  return <>{children}</>;
}

export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAuth();
  return can(permission) ? <>{children}</> : <ForbiddenPage />;
}

/** Renders children only if the user has the permission. */
export function Can({ permission, children, fallback = null }: { permission: Permission; children: ReactNode; fallback?: ReactNode }) {
  const { can } = useAuth();
  return <>{can(permission) ? children : fallback}</>;
}
