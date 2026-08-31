import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types/user';

// Hook for managing users API state via TanStack Query (admin only).
export function useUsers() {
  const { session, loading: authLoading } = useAuth();
  const isAdmin = session?.user.role === 'admin';

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: api.getUsers,
    enabled: isAdmin && !authLoading
  });

  return {
    users: usersQuery.data ?? [],
    loading: authLoading || (isAdmin && usersQuery.isPending),
    error: usersQuery.error instanceof Error ? usersQuery.error.message : null,
    refetch: usersQuery.refetch
  };
}
