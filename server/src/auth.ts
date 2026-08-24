import { betterAuth } from 'better-auth';
import { prismaAdapter } from '@better-auth/prisma-adapter';
import { db } from './db.js';

export const auth = betterAuth({
  trustedOrigins: [process.env.CLIENT_URL || 'http://localhost:5173'],
  database: prismaAdapter(db, {
    provider: 'postgresql'
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true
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
  }
});
