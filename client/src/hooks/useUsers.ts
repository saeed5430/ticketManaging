import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { User, CreateUserInput, UpdateUserInput } from '../types/user';

// Hook for managing users API state via TanStack Query (admin only).
export function useUsers() {
  const queryClient = useQueryClient();
  const { session, loading: authLoading } = useAuth();
  const isAdmin = session?.user.role === 'admin';

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: api.getUsers,
    enabled: isAdmin && !authLoading
  });

  const applyUserList = (updater: (old: User[]) => User[]) => {
    queryClient.setQueryData<User[]>(['users'], (old) => (old ? updater(old) : old));
  };

  const createMutation = useMutation({
    mutationFn: (data: CreateUserInput) => api.createUser(data),
    onSuccess: (newUser) => {
      applyUserList((old) => [newUser, ...old]);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserInput }) =>
      api.updateUser(id, data),
    onSuccess: (updatedUser) => {
      applyUserList((old) => old.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteUser(id),
    onSuccess: (_data, id) => {
      // Soft-deleted users disappear from the list (server already filters them).
      applyUserList((old) => old.filter((u) => u.id !== id));
    }
  });

  return {
    users: usersQuery.data ?? [],
    loading: authLoading || (isAdmin && usersQuery.isPending),
    error: usersQuery.error instanceof Error ? usersQuery.error.message : null,
    refetch: usersQuery.refetch,
    createUser: (data: CreateUserInput) => createMutation.mutateAsync(data),
    creating: createMutation.isPending,
    updateUser: (id: string, data: UpdateUserInput) => updateMutation.mutateAsync({ id, data }),
    updating: updateMutation.isPending,
    deleteUser: (id: string) => deleteMutation.mutateAsync(id),
    deleting: deleteMutation.isPending
  };
}
