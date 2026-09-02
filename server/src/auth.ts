import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { prismaAdapter } from '@better-auth/prisma-adapter';
import { db } from './db.js';

const isProd = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

if (isProd && !process.env.CLIENT_URL) {
  throw new Error('CLIENT_URL environment variable is required in production');
}

export const auth = betterAuth({
  trustedOrigins: [
    process.env.CLIENT_URL || 'http://localhost:5173',
    // Vite bumps its dev port (5174, 5175, ...) when 5173 is already taken
    ...(isProd ? [] : ['http://localhost:*', 'http://127.0.0.1:*']),
  ],
  database: prismaAdapter(db, {
    provider: 'postgresql'
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true
  },
  advanced: {
    useSecureCookies: isProd
  },
  rateLimit: {
    enabled: !isTest,
    window: 60,
    max: 100,
    storage: 'memory',
    customRules: {
      '/sign-in/email': {
        window: 60,
        max: 5
      }
    }
  },
  // Expose the existing Prisma `role` column on the session response.
  // input:false prevents clients from setting their own role.
  user: {
    additionalFields: {
      role: {
        type: ['admin', 'agent'],
        required: false,
        defaultValue: 'agent',
        input: false
      }
    }
  },
  // Soft-deleted users must not be able to sign in again.
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { deletedAt: true }
          });
          if (user?.deletedAt) {
            throw APIError.from('FORBIDDEN', {
              message: 'This account has been deleted',
              code: 'ACCOUNT_DELETED'
            });
          }
          return { data: session };
        }
      }
    }
  }
});
