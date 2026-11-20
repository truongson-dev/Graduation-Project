import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useMe } from '@/features/auth/api/auth';
import { PageSkeleton } from '@/components/layout/PageSkeleton';

export function RequireAdmin({ children }: { children: ReactNode }) {
  const me = useMe();

  if (me.isPending) {
    return <PageSkeleton />;
  }

  if (me.isError || !me.data?.roles?.includes('admin')) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
}
