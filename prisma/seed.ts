// prisma/seed.ts
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@qrcafe.local' },
    update: {},
    create: {
      email: 'admin@qrcafe.local',
      passwordHash: await bcrypt.hash('admin123', 10),
      role: Role.ADMIN,
    },
  });

  // Owner user
  const owner = await prisma.user.upsert({
    where: { email: 'bereg@qrcafe.local' },
    update: {},
    create: {
      email: 'bereg@qrcafe.local',
      passwordHash: await bcrypt.hash('bereg123', 10),
      role: Role.OWNER,
    },
  });

  // Test place — Кофейня «Берег»
  const place = await prisma.place.upsert({
    where: { slug: 'bereg' },
    update: {},
    create: {
      name: 'Кофейня «Берег»',
      slug: 'bereg',
      description: 'Уютная кофейня на набережной. Открытая терраса с видом на море, домашняя выпечка.',
      address: 'Набережная им. Айвазовского, 12, Феодосия',
      workingHours: 'Пн–Вс: 08:00 – 22:00',
      primaryColor: '#2d6478',
      ownerId: owner.id,
    },
  });

  // Categories
  const [catDrinks, catFood, catDesserts] = await Promise.all([
    prisma.category.upsert({
      where: { id: 'cat-drinks' },
      update: {},
      create: { id: 'cat-drinks', placeId: place.id, name: 'Напитки', sortOrder: 0 },
    }),
    prisma.category.upsert({
      where: { id: 'cat-food' },
      update: {},
      create: { id: 'cat-food', placeId: place.id, name: 'Еда', sortOrder: 1 },
    }),
    prisma.category.upsert({
      where: { id: 'cat-desserts' },
      update: {},
      create: { id: 'cat-desserts', placeId: place.id, name: 'Десерты', sortOrder: 2 },
    }),
  ]);

  // Menu items
  const menuItems = [
    { id: 'mi-1', categoryId: catDrinks.id, name: 'Эспрессо', description: 'Классический крепкий кофе', price: 120, sortOrder: 0 },
    { id: 'mi-2', categoryId: catDrinks.id, name: 'Капучино', description: 'Эспрессо с молочной пенкой', price: 180, sortOrder: 1 },
    { id: 'mi-3', categoryId: catDrinks.id, name: 'Латте', description: 'Мягкий кофе с молоком', price: 200, sortOrder: 2 },
    { id: 'mi-4', categoryId: catDrinks.id, name: 'Чай травяной', description: 'Сбор крымских трав', price: 150, sortOrder: 3 },
    { id: 'mi-5', categoryId: catDrinks.id, name: 'Свежевыжатый сок', description: 'Апельсин или яблоко', price: 220, sortOrder: 4 },
    { id: 'mi-6', categoryId: catFood.id,   name: 'Сэндвич с лососем', description: 'С творожным сыром и зеленью', price: 320, sortOrder: 0 },
    { id: 'mi-7', categoryId: catFood.id,   name: 'Авокадо тост', description: 'На ржаном хлебе с яйцом пашот', price: 280, sortOrder: 1 },
    { id: 'mi-8', categoryId: catFood.id,   name: 'Круассан', description: 'Масляный, свежий', price: 160, sortOrder: 2 },
    { id: 'mi-9', categoryId: catDesserts.id, name: 'Чизкейк', description: 'Нью-йоркский, с ягодным соусом', price: 240, sortOrder: 0 },
    { id: 'mi-10', categoryId: catDesserts.id, name: 'Тирамису', description: 'Классический итальянский', price: 260, sortOrder: 1 },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { id: item.id },
      update: {},
      create: { ...item, placeId: place.id },
    });
  }

  // Promotions
  await prisma.promotion.upsert({
    where: { id: 'promo-1' },
    update: {},
    create: {
      id: 'promo-1',
      placeId: place.id,
      title: 'Счастливые часы',
      description: 'С 10:00 до 12:00 все напитки -20%. Начни день правильно!',
      activeFrom: new Date('2026-06-01'),
      activeTo: new Date('2026-08-31'),
      isActive: true,
    },
  });

  await prisma.promotion.upsert({
    where: { id: 'promo-2' },
    update: {},
    create: {
      id: 'promo-2',
      placeId: place.id,
      title: 'Комбо завтрак',
      description: 'Кофе + круассан = 250 рублей. Каждый день до 11:00.',
      activeFrom: new Date('2026-06-01'),
      activeTo: new Date('2026-12-31'),
      isActive: true,
    },
  });

  // Reviews
  const reviews = [
    { id: 'rv-1', name: 'Анна', rating: 5, text: 'Отличное место! Вид на море, вкусный кофе. Буду возвращаться.' },
    { id: 'rv-2', name: 'Михаил', rating: 4, text: 'Хороший капучино, уютная атмосфера. Немного шумно в выходные.' },
    { id: 'rv-3', name: null, rating: 5, text: 'Лучший чизкейк в городе!' },
  ];

  for (const rv of reviews) {
    await prisma.review.upsert({
      where: { id: rv.id },
      update: {},
      create: { ...rv, placeId: place.id },
    });
  }

  console.log('✅ Seed complete');
  console.log(`   Admin: admin@qrcafe.local / admin123`);
  console.log(`   Owner: bereg@qrcafe.local / bereg123`);
  console.log(`   Place: /place/bereg`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
