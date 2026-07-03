'use client';
// ─────────────────────────────────────────────────────────
// src/hooks/useAuth.ts  — auth hook + guards
// ─────────────────────────────────────────────────────────
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store';

/** Redirect to login if not authenticated */
export function useRequireAuth(redirectTo = '/auth/login') {
  const { isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();
  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(redirectTo);
  }, [isAuthenticated, isLoading]);
  return { isAuthenticated, isLoading };
}

/** Redirect to home if already authenticated */
export function useRequireGuest(redirectTo = '/dashboard') {
  const { isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();
  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace(redirectTo);
  }, [isAuthenticated, isLoading]);
  return { isAuthenticated, isLoading };
}

/** Redirect if role is insufficient */
export function useRequireRole(role: 'admin' | 'staff' | 'manager', redirectTo = '/') {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();
  const HIERARCHY: Record<string, number> = { customer: 1, staff: 2, manager: 3, admin: 4, super_admin: 5 };
  const required = HIERARCHY[role] || 0;
  const has = HIERARCHY[user?.role || ''] || 0;
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || has < required)) router.replace(redirectTo);
  }, [isAuthenticated, isLoading, user]);
  return { authorized: has >= required, isLoading };
}

export { useAuthStore };
