import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import type { UserRole } from '../../types/domain';
import { hasRole } from '../../utils/academic';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { initialized, currentUser } = useAppStore();
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-sm text-slate-500">Verifying academic session...</div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/auth/signin" state={{ from: location.pathname }} replace />;
  }

  if (!hasRole(currentUser, allowedRoles)) {
    const fallback =
      currentUser.role === 'admin'
        ? '/admin'
        : currentUser.role === 'instructor'
          ? '/instructor'
          : '/student';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
