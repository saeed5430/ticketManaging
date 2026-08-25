import type { Ticket, CreateTicketInput, UpdateTicketInput } from '../types/ticket';

const API_BASE = '/api';
//input: a api url like: /api/ticket/1 + header
//output: a promise of a response
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers
    },
    ...options
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = '/login';
      throw new Error('نشست شما منقضی شده است. لطفاً دوباره وارد شوید.');
    }

    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP error ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// defind apis with the routes
export const api = {
  async getTickets(): Promise<Ticket[]> {
    return fetchJson<Ticket[]>(`${API_BASE}/tickets`);
  },

  async getTicket(id: string): Promise<Ticket> {
    return fetchJson<Ticket>(`${API_BASE}/tickets/${id}`);
  },

  async createTicket(data: CreateTicketInput): Promise<Ticket> {
    return fetchJson<Ticket>(`${API_BASE}/tickets`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateTicket(id: string, data: UpdateTicketInput): Promise<Ticket> {
    return fetchJson<Ticket>(`${API_BASE}/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  async deleteTicket(id: string): Promise<void> {
    return fetchJson<void>(`${API_BASE}/tickets/${id}`, {
      method: 'DELETE'
    });
  }
};