import axios, { type AxiosResponse } from 'axios';
import type { Ticket, TicketMessage, CreateTicketInput, UpdateTicketInput } from '../types/ticket';
import type { User, CreateUserInput, UpdateUserInput } from '../types/user';

export type TicketSortField = 'createdAt' | 'updatedAt' | 'title' | 'status';
export type SortOrder = 'asc' | 'desc';

const API_BASE = '/api';

//input: a base url + default headers
//output: a shared axios instance for all api calls
const http = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

//input: an axios error from a failed api call
//output: a message string for the UI
function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: unknown } | undefined;
    const msg = data?.error;
    if (typeof msg === 'string' && msg) return msg;
    if (msg != null) return JSON.stringify(msg);
    if (err.response) return `HTTP error ${err.response.status}`;
    return err.message;
  }
  return 'Request failed';
}

//input: a request thunk
//output: a promise of the response data (undefined for 204)
async function request<T>(run: () => Promise<AxiosResponse<T>>): Promise<T> {
  try {
    const response = await run();
    if (response.status === 204) {
      return undefined as T;
    }
    return response.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      window.location.href = '/login';
      throw new Error('نشست شما منقضی شده است. لطفاً دوباره وارد شوید.');
    }
    throw new Error(getErrorMessage(err));
  }
}

// defind apis with the routes
export const api = {
  getTickets(params?: {
    sortBy?: TicketSortField;
    sortOrder?: SortOrder;
  }): Promise<Ticket[]> {
    return request<Ticket[]>(() => http.get('/tickets', { params }));
  },

  getTicket(id: string): Promise<Ticket> {
    return request<Ticket>(() => http.get(`/tickets/${id}`));
  },

  createTicketMessage(id: string, body: string): Promise<TicketMessage> {
    return request<TicketMessage>(() => http.post(`/tickets/${id}/messages`, { body }));
  },

  createTicket(data: CreateTicketInput): Promise<Ticket> {
    return request<Ticket>(() => http.post('/tickets', data));
  },

  updateTicket(id: string, data: UpdateTicketInput): Promise<Ticket> {
    return request<Ticket>(() => http.patch(`/tickets/${id}`, data));
  },

  deleteTicket(id: string): Promise<void> {
    return request<void>(() => http.delete(`/tickets/${id}`));
  },

  getUsers(): Promise<User[]> {
    return request<User[]>(() => http.get('/users'));
  },

  createUser(data: CreateUserInput): Promise<User> {
    return request<User>(() => http.post('/users', data));
  },

  updateUser(id: string, data: UpdateUserInput): Promise<User> {
    return request<User>(() => http.patch(`/users/${id}`, data));
  },

  deleteUser(id: string): Promise<void> {
    return request<void>(() => http.delete(`/users/${id}`));
  }
};
