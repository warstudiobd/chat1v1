import { PrismaClient, AdminRole, AdminStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // 1. Default Main Admin (credentials come from env; never hard-code secrets)
  const adminUser = process.env.SEED_ADMIN_USERNAME ?? 'admin';
  const adminPass = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPass) throw new Error('Set SEED_ADMIN_PASSWORD before seeding.');
  await prisma.adminAccount.upsert({
    where: { username: adminUser },
    update: {},
    create: {
      username: adminUser,
      passwordHash: await bcrypt.hash(adminPass, 12),
      role: AdminRole.MAIN_ADMIN,
      status: AdminStatus.ACTIVE,
      permissions: { all: true },
    },
  });

  // Tabs, categories, banners, gifts and store items are created by staff in the admin panel.
  // Nothing sample is seeded, so the app shows only real data.

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
