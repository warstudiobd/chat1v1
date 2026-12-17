import { PrismaClient, CmsSection, StoreItemType, AdminRole, AdminStatus } from '@prisma/client';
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

  // 2. Home tabs, room categories, gift categories, store categories, banners
  const cms: { section: CmsSection; title: string; sortOrder: number }[] = [
    { section: CmsSection.HOME_TAB, title: 'Hot', sortOrder: 1 },
    { section: CmsSection.HOME_TAB, title: 'Follow', sortOrder: 2 },
    { section: CmsSection.HOME_TAB, title: 'Party', sortOrder: 3 },
    { section: CmsSection.HOME_TAB, title: 'Music', sortOrder: 4 },
    { section: CmsSection.HOME_TAB, title: 'Game', sortOrder: 5 },
    { section: CmsSection.ROOM_TAG, title: 'Chat', sortOrder: 1 },
    { section: CmsSection.ROOM_TAG, title: 'Music', sortOrder: 2 },
    { section: CmsSection.ROOM_TAG, title: 'Gaming', sortOrder: 3 },
    { section: CmsSection.GIFT_CAT, title: 'Cute', sortOrder: 1 },
    { section: CmsSection.GIFT_CAT, title: 'Luxury', sortOrder: 2 },
    { section: CmsSection.GIFT_CAT, title: 'VIP', sortOrder: 3 },
    { section: CmsSection.GIFT_CAT, title: 'SVIP', sortOrder: 4 },
    { section: CmsSection.STORE_CAT, title: 'Avatar Frames', sortOrder: 1 },
    { section: CmsSection.STORE_CAT, title: 'Entry Rides', sortOrder: 2 },
    { section: CmsSection.STORE_CAT, title: 'Mic Waves', sortOrder: 3 },
    { section: CmsSection.STORE_CAT, title: 'Chat Bubbles', sortOrder: 4 },
    { section: CmsSection.STORE_CAT, title: 'Room Themes', sortOrder: 5 },
    { section: CmsSection.STORE_CAT, title: 'VIP', sortOrder: 6 },
    { section: CmsSection.STORE_CAT, title: 'SVIP', sortOrder: 7 },
    { section: CmsSection.BANNER, title: 'Welcome to Lol : Voice Chat', sortOrder: 1 },
  ];
  for (const row of cms) {
    const exists = await prisma.dynamicConfig.findFirst({ where: { section: row.section, title: row.title } });
    if (!exists) await prisma.dynamicConfig.create({ data: row });
  }

  // 3. VIP 1-7 and SVIP 1-5 store items (prices are placeholders, edit in CMS)
  const vipPrices = [0, 500, 1500, 3000, 6000, 12000, 25000, 50000];
  for (let t = 1; t <= 7; t++) {
    await upsertStore(`VIP ${t}`, StoreItemType.VIP, vipPrices[t], t);
  }
  const svipPrices = [0, 60000, 120000, 240000, 480000, 960000];
  for (let t = 1; t <= 5; t++) {
    await upsertStore(`SVIP ${t}`, StoreItemType.SVIP, svipPrices[t], t);
  }

  // 4. Sample gifts
  const gifts = [
    { name: 'Rose', coinCost: 1, diamondValue: 1, category: 'Cute' },
    { name: 'Teddy Bear', coinCost: 99, diamondValue: 80, category: 'Cute' },
    { name: 'Diamond Ring', coinCost: 999, diamondValue: 800, category: 'Luxury' },
    { name: 'Luxury Car', coinCost: 5000, diamondValue: 4000, category: 'Luxury', isLucky: true },
    { name: 'VIP Castle', coinCost: 10000, diamondValue: 8000, category: 'VIP' },
    { name: 'Galaxy Dragon', coinCost: 66666, diamondValue: 50000, category: 'SVIP' },
  ];
  for (const g of gifts) {
    const cat = await prisma.dynamicConfig.findFirst({ where: { section: CmsSection.GIFT_CAT, title: g.category } });
    const exists = await prisma.gift.findFirst({ where: { name: g.name } });
    if (!exists) {
      await prisma.gift.create({
        data: { name: g.name, coinCost: g.coinCost, diamondValue: g.diamondValue, isLucky: g.isLucky ?? false, categoryId: cat?.id },
      });
    }
  }

  console.log('Seed complete.');
}

async function upsertStore(name: string, itemType: StoreItemType, priceCoins: number, tier: number) {
  const exists = await prisma.storeItem.findFirst({ where: { name } });
  if (!exists) {
    await prisma.storeItem.create({ data: { name, itemType, priceCoins, tier, durationDays: 30 } });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
