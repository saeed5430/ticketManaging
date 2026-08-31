import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import type { Ticket, CreateTicketInput, UpdateTicketInput } from '../types/ticket';

// Hook for managing ticket API state via TanStack Query.
export function useTickets() {
  const queryClient = useQueryClient();

  const ticketsQuery = useQuery({
    queryKey: ['tickets'],
    queryFn: api.getTickets
  });

  const applyTicketList = (updater: (old: Ticket[]) => Ticket[]) => {
    queryClient.setQueryData<Ticket[]>(['tickets'], (old) => (old ? updater(old) : old));
  };

  const createMutation = useMutation({
    mutationFn: (data: CreateTicketInput) => api.createTicket(data),
    onSuccess: (newTicket) => applyTicketList((old) => [newTicket, ...old])
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTicketInput }) => api.updateTicket(id, data),
    onSuccess: (updatedTicket) =>
      applyTicketList((old) => old.map((t) => (t.id === updatedTicket.id ? updatedTicket : t)))
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteTicket(id),
    onSuccess: (_data, id) => applyTicketList((old) => old.filter((t) => t.id !== id))
  });

  return {
    tickets: ticketsQuery.data ?? [],
    loading: ticketsQuery.isPending,
    error: ticketsQuery.error instanceof Error ? ticketsQuery.error.message : null,
    refetch: ticketsQuery.refetch,
    createTicket: (data: CreateTicketInput) => createMutation.mutateAsync(data),
    updateTicket: (id: string, data: UpdateTicketInput) => updateMutation.mutateAsync({ id, data }),
    deleteTicket: (id: string) => deleteMutation.mutateAsync(id)
  };
}
