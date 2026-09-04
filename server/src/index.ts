import 'dotenv/config';
import express, { type Application, type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth.js';
import { ticketsRouter } from './routes/tickets.js';
import { usersRouter } from './routes/users.js';
import { emailWebhookRouter, emailWebhookLimiter } from './routes/webhooks/email.js';

const app: Application = express();
const PORT = process.env.PORT || 3001;

const isProd = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

if (isProd && !process.env.EMAIL_WEBHOOK_SECRET) {
  throw new Error('EMAIL_WEBHOOK_SECRET must be set in production');
}

app.use(helmet());

app.use(cors({
  origin: [
    process.env.CLIENT_URL || 'http://localhost:5173',
    // Vite bumps its dev port (5174, 5175, ...) when 5173 is already taken
    ...(isProd ? [] : [/^https?:\/\/(localhost|127\.0\.0\.1):\d+$/]),
  ],
  credentials: true
}));

app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const ticketsLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/tickets', ...(isTest ? [] : [ticketsLimiter]), ticketsRouter);
app.use('/api/users', usersRouter);
app.use('/api/webhooks/email', ...(isTest ? [] : [emailWebhookLimiter]), emailWebhookRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export { app };