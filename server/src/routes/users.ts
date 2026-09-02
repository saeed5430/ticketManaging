import { Router, type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { hashPassword } from 'better-auth/crypto';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);

const createUserSchema = z.object({
  name: z.string().trim().min(3).max(100),
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(128)
});

const updateUserSchema = z.object({
  name: z.string().trim().min(3).max(100),
  email: z.string().trim().toLowerCase().email().max(255),
  // Optional: when omitted the current password is kept.
  password: z.string().min(8).max(128).optional()
});

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === 'P2002'
  );
}

function isRecordNotFound(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === 'P2025'
  );
}

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  emailVerified: true,
  image: true,
} as const;

// Soft-deleted users are hidden from the list.
usersRouter.get('/', requireRole('admin'), async (_req: Request, res: Response) => {
  const users = await db.user.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    select: userSelect,
  });
  res.json(users);
});

// Create an agent user (admin only). Role is forced to 'agent' — admins are
// provisioned via seed only. Credentials follow the seed pattern so better-auth
// email/password sign-in works for the new user.
usersRouter.post('/', requireRole('admin'), async (req: Request, res: Response) => {
  const result = createUserSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.flatten() });
  }

  const { name, email, password } = result.data;

  try {
    const passwordHash = await hashPassword(password);
    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          id: randomUUID(),
          name,
          email,
          role: 'agent',
          emailVerified: false
        },
        select: userSelect
      });
      await tx.account.create({
        data: {
          id: randomUUID(),
          issuer: 'local:credential',
          accountId: created.id,
          providerId: 'credential',
          userId: created.id,
          password: passwordHash
        }
      });
      return created;
    });

    res.status(201).json(user);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }
    console.error('Failed to create user:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Soft-delete a user (admin only, agents only):
// - stamps deletedAt on the user (user data is kept),
// - revokes all of the user's sessions so the browser is signed out on its
//   next request,
// - rejects deleting admins.
usersRouter.delete('/:id', requireRole('admin'), async (req: Request<{ id: string }>, res: Response) => {
  const targetId = req.params.id;

  try {
    const target = await db.user.findUnique({ where: { id: targetId } });
    if (!target) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (target.role === 'admin') {
      return res.status(403).json({ error: 'Admins cannot be deleted' });
    }
    if (target.deletedAt) {
      return res.status(409).json({ error: 'User already deleted' });
    }

    await db.$transaction([
      db.user.update({ where: { id: targetId }, data: { deletedAt: new Date() } }),
      db.session.deleteMany({ where: { userId: targetId } })
    ]);

    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete user:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a user (admin only): name/email, plus optional password reset.
// Role is intentionally not editable here — admins are provisioned via seed only.
usersRouter.patch('/:id', requireRole('admin'), async (req: Request<{ id: string }>, res: Response) => {
  const result = updateUserSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.flatten() });
  }

  const { name, email, password } = result.data;

  try {
    const user = await db.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.params.id },
        data: { name, email },
        select: userSelect
      });

      if (password) {
        const passwordHash = await hashPassword(password);
        const credentialAccount = await tx.account.findFirst({
          where: { userId: updated.id, providerId: 'credential' }
        });
        if (credentialAccount) {
          await tx.account.update({
            where: { id: credentialAccount.id },
            data: { password: passwordHash }
          });
        } else {
          await tx.account.create({
            data: {
              id: randomUUID(),
              issuer: 'local:credential',
              accountId: updated.id,
              providerId: 'credential',
              userId: updated.id,
              password: passwordHash
            }
          });
        }
      }

      return updated;
    });

    res.json(user);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }
    if (isRecordNotFound(err)) {
      return res.status(404).json({ error: 'User not found' });
    }
    console.error('Failed to update user:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});