import type { ReactNode } from 'react';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import type { Partner } from '@/types';
import { useMyPartner } from './queries';

/** Loads the signed-in partner's record (scoped by the server) before rendering a partner page. */
export function WithPartner({ children }: { children: (p: Partner) => ReactNode }) {
  const { data, isLoading, error, refetch } = useMyPartner();
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  return <>{children(data)}</>;
}
