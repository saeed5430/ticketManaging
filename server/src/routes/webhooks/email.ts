import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../../db.js';

export const emailWebhookRouter = Router();

export const emailWebhookLimiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false
});

const emailPayloadSchema = z.object({
  messageId: z.string().min(1).max(500),
  from: z.string().email().max(320),
  fromName: z.string().max(200).optional(),
  subject: z.string().min(1).max(2000),
  bodyText: z.string().max(5000).optional(),
  receivedAt: z.string().datetime().optional()
});

function isValidSecret(req: Request): boolean {
  const expected = process.env.EMAIL_WEBHOOK_SECRET;
  if (!expected) return false;
  const provided = req.header('x-webhook-secret');
  if (!provided || provided.length !== expected.length) return false;
  // Constant-time comparison to avoid timing attacks.
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0;
}

emailWebhookRouter.post(
  '/',
  async (req: Request, res: Response): Promise<void> => {
    if (!isValidSecret(req)) {
      res.status(401).json({ error: 'Invalid webhook secret' });
      return;
    }

    const result = emailPayloadSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: result.error.flatten() });
      return;
    }

    const { messageId, from, subject, bodyText } = result.data;

    const existing = await db.ticket.findUnique({
      where: { emailMessageId: messageId },
      select: { id: true }
    });
    if (existing) {
      res.status(200).json({ duplicate: true, id: existing.id });
      return;
    }

    const ticket = await db.ticket.create({
      data: {
        title: subject.slice(0, 200),
        description: bodyText,
        status: 'open',
        category: null,
        source: 'email',
        requesterEmail: from,
        emailMessageId: messageId
      }
    });

    res.status(201).json({ id: ticket.id });
  }
);
