export type TicketStatus = 'open' | 'in_progress' | 'closed';
export type TicketCategory = 'general' | 'technical' | 'refund';
export type TicketSource = 'manual' | 'email';
export type MessageAuthor = 'user' | 'agent';

export interface TicketAssignee {
  id: string;
  name: string;
  email: string;
}

export interface TicketMessage {
  id: string;
  author: MessageAuthor;
  body: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  title: string;
  description?: string;
  status: TicketStatus;
  category: TicketCategory | null;
  source: TicketSource;
  requesterEmail?: string | null;
  assignee: TicketAssignee | null;
  messages?: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketInput {
  title: string;
  description?: string;
  status: TicketStatus;
  category?: TicketCategory | null;
}

export interface UpdateTicketInput {
  title?: string;
  description?: string;
  status?: TicketStatus;
  category?: TicketCategory | null;
  assigneeId?: string | null;
}
