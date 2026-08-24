import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import type { Ticket, CreateTicketInput, UpdateTicketInput } from '../types/ticket';

// Hook for managing ticket API state in React.
export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getTickets();
      setTickets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت تیکت‌ها با خطا مواجه شد');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const createTicket = async (data: CreateTicketInput): Promise<Ticket> => {
    const newTicket = await api.createTicket(data);
    setTickets(prev => [newTicket, ...prev]);
    return newTicket;
  };

  const updateTicket = async (id: string, data: UpdateTicketInput): Promise<Ticket> => {
    const updatedTicket = await api.updateTicket(id, data);
    setTickets(prev => prev.map(t => t.id === id ? updatedTicket : t));
    return updatedTicket;
  };

  const deleteTicket = async (id: string): Promise<void> => {
    await api.deleteTicket(id);
    setTickets(prev => prev.filter(t => t.id !== id));
  };

  return {
    tickets,
    loading,
    error,
    refetch: fetchTickets,
    createTicket,
    updateTicket,
    deleteTicket
  };
}