import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const fanPasswordHash = await bcrypt.hash('password123', 10);
  const adminPasswordHash = await bcrypt.hash('admin12345', 10);

  await prisma.user.upsert({
    where: { email: 'fan@example.com' },
    update: {},
    create: {
      name: 'Test Fan',
      email: 'fan@example.com',
      passwordHash: fanPasswordHash,
      role: 'fan',
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Match Admin',
      email: 'admin@example.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
    },
  });

  await prisma.match.upsert({
    where: { id: 'demo' },
    update: {},
    create: {
      id: 'demo',
      teamA: 'India',
      teamB: 'Australia',
      status: 'LIVE',
      currentInnings: 1,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      currentOver: 0,
    },
  });

  console.log('Seed completed: fan@example.com, admin@example.com, and match "demo"');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
