import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from 'better-auth/crypto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const ADMIN_EMAIL = process.env.ADMIN_EMAIL!;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD!;

const MIN_ADMIN_PASSWORD_LENGTH = 12;

async function seedAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment');
  }

  if (ADMIN_PASSWORD.length < MIN_ADMIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters (got ${ADMIN_PASSWORD.length})`
    );
  }

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: 'admin' },
    create: {
      id: randomUUID(),
      name: 'Admin',
      email: ADMIN_EMAIL,
      emailVerified: true,
      role: 'admin'
    }
  });

  const existingAccount = await prisma.account.findFirst({
    where: { userId: admin.id, providerId: 'credential' }
  });

  if (existingAccount) {
    if (process.env.SEED_RESET_PASSWORD === 'true') {
      const passwordHash = await hashPassword(ADMIN_PASSWORD);
      await prisma.account.update({
        where: { id: existingAccount.id },
        data: { password: passwordHash }
      });
      console.log('Admin password was reset via SEED_RESET_PASSWORD');
    } else {
      console.log('Admin account already exists, password left unchanged');
    }
  } else {
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    await prisma.account.create({
      data: {
        id: randomUUID(),
        issuer: 'local:credential',
        accountId: admin.id,
        providerId: 'credential',
        userId: admin.id,
        password: passwordHash
      }
    });
  }

  console.log(`Seeded admin: ${admin.email}`);
}

async function main() {
  await seedAdmin();

  const count = await prisma.ticket.count();
  if (count === 0) {
    await prisma.ticket.createMany({
      data: [
        {
          title: 'Fix login bug',
          description: 'Users cannot login with Google OAuth',
          status: 'open',
          category: 'technical',
          source: 'manual'
        },
        {
          title: 'Add dark mode',
          description: 'Implement dark/light theme toggle',
          status: 'in_progress',
          category: 'general',
          source: 'manual'
        },
        {
          title: 'Refund for duplicate charge',
          description: 'Customer was charged twice for the same order',
          status: 'closed',
          category: 'refund',
          source: 'email',
          requesterEmail: 'customer@example.com',
          emailMessageId: 'seed-message-1'
        }
      ]
    });
    console.log('Seeded 3 tickets');
  } else {
    console.log('Tickets already seeded, skipping');
  }}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
