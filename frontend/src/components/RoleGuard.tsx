import React from 'react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}

const RoleGuard: React.FC<RoleGuardProps> = ({ children, allowedRoles }) => {
  const { user } = useAuth();

  const normalizedUserRole = user?.role?.toString().replace(/\s+/g, '').toLowerCase();
  const normalizedAllowedRoles = allowedRoles.map(r => r?.toString().replace(/\s+/g, '').toLowerCase());

  if (!user || !normalizedUserRole || !normalizedAllowedRoles.includes(normalizedUserRole)) {
    return null;
  }

  return <>{children}</>;
};

export default RoleGuard;
