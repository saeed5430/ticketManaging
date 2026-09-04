import { useQuery } from '@tanstack/react-query';
import { api, type TicketSortField, type SortOrder } from '../services/api';
import type { Ticket } from '../types/ticket';

// Hook for fetching tickets with server-side sorting via TanStack Query.
export function useTickets(sortBy: TicketSortField = 'createdAt', sortOrder: SortOrder = 'desc') {
  const ticketsQuery = useQuery({
    queryKey: ['tickets', { sortBy, sortOrder }],
    queryFn: () => api.getTickets({ sortBy, sortOrder })
  });

  return {
    tickets: ticketsQuery.data ?? ([] as Ticket[]),
    loading: ticketsQuery.isPending,
    error: ticketsQuery.error instanceof Error ? ticketsQuery.error.message : null,
    refetch: ticketsQuery.refetch
  };
}
