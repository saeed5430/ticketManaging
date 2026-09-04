import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const ticketsRouter = Router();

ticketsRouter.use(requireAuth);

const categorySchema = z.enum(['general', 'technical', 'refund']);

const createTicketSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(['open', 'in_progress', 'closed']).default('open'),
  category: categorySchema.nullable().optional()
});

const updateTicketSchema = createTicketSchema
  .extend({
    category: categorySchema.nullish(),
    assigneeId: z.string().uuid().nullable()
  })
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: 'At least one field must be provided' }
  );

function isRecordNotFound(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === 'P2025'
  );
}

const SORTABLE_FIELDS = ['createdAt', 'updatedAt', 'title', 'status'] as const;
type SortableField = (typeof SORTABLE_FIELDS)[number];

const listQuerySchema = z.object({
  status: z.enum(['open', 'in_progress', 'closed']).optional(),
  category: categorySchema.optional(),
  sortBy: z.enum(SORTABLE_FIELDS).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional()
});

ticketsRouter.get('/', async (req: Request, res: Response) => {
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    return res.status(400).json({ error: query.error.flatten() });
  }

  // Server-side sorting; newest (createdAt desc) by default.
  const sortBy: SortableField = query.data.sortBy ?? 'createdAt';
  const sortOrder = query.data.sortOrder ?? 'desc';

  const tickets = await db.ticket.findMany({
    where: {
      ...(query.data.status ? { status: query.data.status } : {}),
      ...(query.data.category ? { category: query.data.category } : {})
    },
    orderBy: { [sortBy]: sortOrder },
    include: {
      assignee: { select: { id: true, name: true, email: true } }
    }
  });
  res.json(tickets);
});

ticketsRouter.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const ticket = await db.ticket.findUnique({
    where: { id: req.params.id },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      messages: { orderBy: { createdAt: 'asc' } }
    }
  });
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }
  res.json(ticket);
});

ticketsRouter.post('/', async (req: Request, res: Response) => {
  const result = createTicketSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.flatten() });
  }

  const newTicket = await db.ticket.create({
    data: result.data
  });

  res.status(201).json(newTicket);
});

ticketsRouter.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const result = updateTicketSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.flatten() });
  }

  // Only admins may reassign a ticket.
  const { assigneeId, ...rest } = result.data;
  if (assigneeId !== undefined && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can reassign tickets' });
  }
  if (assigneeId) {
    const assignee = await db.user.findFirst({
      where: { id: assigneeId, deletedAt: null }
    });
    if (!assignee) {
      return res.status(400).json({ error: 'Assignee not found' });
    }
  }

  try {
    const updatedTicket = await db.ticket.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(assigneeId !== undefined ? { assigneeId } : {}),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        messages: { orderBy: { createdAt: 'asc' } }
      }
    });
    res.json(updatedTicket);
  } catch (err) {
    if (isRecordNotFound(err)) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    console.error('Failed to update ticket:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const createMessageSchema = z.object({
  body: z.string().trim().min(1).max(5000)
});

ticketsRouter.post('/:id/messages', async (req: Request<{ id: string }>, res: Response) => {
  const result = createMessageSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.flatten() });
  }

  try {
    const ticket = await db.ticket.findUnique({
      where: { id: req.params.id },
      select: { id: true }
    });
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    const message = await db.ticketMessage.create({
      data: {
        ticketId: req.params.id,
        author: 'agent',
        body: result.data.body
      }
    });
    res.status(201).json(message);
  } catch (err) {
    console.error('Failed to create message:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

ticketsRouter.delete('/:id', requireRole('admin'), async (req: Request<{ id: string }>, res: Response) => {
  try {
    await db.ticket.delete({
      where: { id: req.params.id }
    });
    res.status(204).send();
  } catch (err) {
    if (isRecordNotFound(err)) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    console.error('Failed to delete ticket:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});
