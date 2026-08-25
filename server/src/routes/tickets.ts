import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const ticketsRouter = Router();

ticketsRouter.use(requireAuth);

const createTicketSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(['open', 'in_progress', 'closed']).default('open'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium')
});

const updateTicketSchema = createTicketSchema.partial().refine(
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

ticketsRouter.get('/', async (_req: Request, res: Response) => {
  const tickets = await db.ticket.findMany({
    orderBy: { createdAt: 'desc' }
  });
  res.json(tickets);
});

ticketsRouter.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const ticket = await db.ticket.findUnique({
    where: { id: req.params.id }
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

  try {
    const updatedTicket = await db.ticket.update({
      where: { id: req.params.id },
      data: result.data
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
