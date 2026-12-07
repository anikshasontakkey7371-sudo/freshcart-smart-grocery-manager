import { PrismaClient, HouseholdRole, Unit, GrocerySource, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Smart Grocery List database...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@smartgrocery.app' },
    update: {},
    create: {
      email: 'demo@smartgrocery.app',
      name: 'Aarav Sharma',
      passwordHash,
      timezone: 'Asia/Kolkata',
    },
  });

  const memberUser = await prisma.user.upsert({
    where: { email: 'priya@smartgrocery.app' },
    update: {},
    create: {
      email: 'priya@smartgrocery.app',
      name: 'Priya Patel',
      passwordHash,
      timezone: 'Asia/Kolkata',
    },
  });

  let household = await prisma.household.findFirst({
    where: { name: 'Sharma Family Kitchen' },
  });

  if (!household) {
    household = await prisma.household.create({
      data: {
        name: 'Sharma Family Kitchen',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        members: {
          create: [
            { userId: demoUser.id, role: HouseholdRole.OWNER },
            { userId: memberUser.id, role: HouseholdRole.MEMBER },
          ],
        },
      },
    });
  }

  const now = new Date();
  const daysFromNow = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const itemsData = [
    {
      name: 'Whole Milk',
      category: 'Dairy',
      preferredAisle: 'Dairy & Chilled',
      defaultUnit: Unit.L,
      minStock: 2,
      barcode: '8901262010016',
      brand: 'Amul',
    },
    {
      name: 'Basmati Rice',
      category: 'Grains',
      preferredAisle: 'Grains & Pulses',
      defaultUnit: Unit.KG,
      minStock: 3,
      barcode: '8901526201112',
      brand: 'India Gate',
    },
    {
      name: 'Greek Yogurt',
      category: 'Dairy',
      preferredAisle: 'Dairy & Chilled',
      defaultUnit: Unit.PACK,
      minStock: 2,
      barcode: '8901262010092',
      brand: 'Epigamia',
    },
    {
      name: 'Tomatoes',
      category: 'Produce',
      preferredAisle: 'Fresh Produce',
      defaultUnit: Unit.KG,
      minStock: 1.5,
      barcode: null,
      brand: 'Local Farm',
    },
    {
      name: 'Olive Oil',
      category: 'Oils & Condiments',
      preferredAisle: 'Oils & Spices',
      defaultUnit: Unit.ML,
      minStock: 500,
      barcode: '8901058851234',
      brand: 'Borges',
    },
    {
      name: 'Brown Eggs',
      category: 'Dairy & Eggs',
      preferredAisle: 'Dairy & Chilled',
      defaultUnit: Unit.PIECE,
      minStock: 6,
      barcode: '8904004400123',
      brand: 'Happy Hens',
    },
  ];

  const items: Record<string, any> = {};
  for (const item of itemsData) {
    items[item.name] = await prisma.item.upsert({
      where: {
        householdId_name: {
          householdId: household.id,
          name: item.name,
        },
      },
      update: {},
      create: {
        householdId: household.id,
        ...item,
      },
    });
  }

  // Create inventory lots if none exist
  const existingLots = await prisma.inventoryLot.count({ where: { householdId: household.id } });
  if (existingLots === 0) {
    await prisma.inventoryLot.createMany({
      data: [
        {
          householdId: household.id,
          itemId: items['Whole Milk'].id,
          purchasedQuantity: 2,
          consumedQuantity: 1,
          unit: Unit.L,
          purchaseDate: daysAgo(3),
          expiryDate: daysFromNow(2),
          storeName: 'BigBasket',
          unitPrice: 68,
          currency: 'INR',
        },
        {
          householdId: household.id,
          itemId: items['Whole Milk'].id,
          purchasedQuantity: 1,
          consumedQuantity: 0,
          unit: Unit.L,
          purchaseDate: daysAgo(1),
          expiryDate: daysFromNow(5),
          storeName: 'Blinkit',
          unitPrice: 70,
          currency: 'INR',
        },
        {
          householdId: household.id,
          itemId: items['Basmati Rice'].id,
          purchasedQuantity: 5,
          consumedQuantity: 1.5,
          unit: Unit.KG,
          purchaseDate: daysAgo(15),
          expiryDate: daysFromNow(180),
          storeName: 'DMart',
          unitPrice: 125,
          currency: 'INR',
        },
        {
          householdId: household.id,
          itemId: items['Greek Yogurt'].id,
          purchasedQuantity: 2,
          consumedQuantity: 1,
          unit: Unit.PACK,
          purchaseDate: daysAgo(6),
          expiryDate: daysFromNow(1),
          storeName: 'Zepto',
          unitPrice: 60,
          currency: 'INR',
        },
        {
          householdId: household.id,
          itemId: items['Tomatoes'].id,
          purchasedQuantity: 1,
          consumedQuantity: 0.5,
          unit: Unit.KG,
          purchaseDate: daysAgo(4),
          expiryDate: daysFromNow(3),
          storeName: 'Local Market',
          unitPrice: 45,
          currency: 'INR',
        },
        {
          householdId: household.id,
          itemId: items['Brown Eggs'].id,
          purchasedQuantity: 12,
          consumedQuantity: 8,
          unit: Unit.PIECE,
          purchaseDate: daysAgo(5),
          expiryDate: daysFromNow(9),
          storeName: 'BigBasket',
          unitPrice: 12,
          currency: 'INR',
        },
      ],
    });
  }

  // Price history
  const existingPrices = await prisma.priceHistory.count({ where: { householdId: household.id } });
  if (existingPrices === 0) {
    await prisma.priceHistory.createMany({
      data: [
        { householdId: household.id, itemId: items['Whole Milk'].id, storeName: 'DMart', price: 64, currency: 'INR', quantity: 1, unit: Unit.L, recordedAt: daysAgo(25) },
        { householdId: household.id, itemId: items['Whole Milk'].id, storeName: 'BigBasket', price: 66, currency: 'INR', quantity: 1, unit: Unit.L, recordedAt: daysAgo(14) },
        { householdId: household.id, itemId: items['Whole Milk'].id, storeName: 'BigBasket', price: 68, currency: 'INR', quantity: 1, unit: Unit.L, recordedAt: daysAgo(3) },
        { householdId: household.id, itemId: items['Whole Milk'].id, storeName: 'Blinkit', price: 70, currency: 'INR', quantity: 1, unit: Unit.L, recordedAt: daysAgo(1) },
        { householdId: household.id, itemId: items['Tomatoes'].id, storeName: 'Local Market', price: 38, currency: 'INR', quantity: 1, unit: Unit.KG, recordedAt: daysAgo(20) },
        { householdId: household.id, itemId: items['Tomatoes'].id, storeName: 'Zepto', price: 52, currency: 'INR', quantity: 1, unit: Unit.KG, recordedAt: daysAgo(10) },
        { householdId: household.id, itemId: items['Tomatoes'].id, storeName: 'Local Market', price: 45, currency: 'INR', quantity: 1, unit: Unit.KG, recordedAt: daysAgo(4) },
      ],
    });
  }

  // Grocery list
  const existingLists = await prisma.groceryList.count({ where: { householdId: household.id } });
  if (existingLists === 0) {
    await prisma.groceryList.create({
      data: {
        householdId: household.id,
        name: 'Weekly Essentials',
        description: 'Regular household restock list',
        createdById: demoUser.id,
        entries: {
          create: [
            {
              itemId: items['Tomatoes'].id,
              category: 'Produce',
              aisle: 'Fresh Produce',
              quantity: 2,
              unit: Unit.KG,
              source: GrocerySource.LOW_STOCK,
            },
            {
              itemId: items['Brown Eggs'].id,
              category: 'Dairy & Eggs',
              aisle: 'Dairy & Chilled',
              quantity: 12,
              unit: Unit.PIECE,
              source: GrocerySource.LOW_STOCK,
            },
            {
              itemId: items['Olive Oil'].id,
              category: 'Oils & Condiments',
              aisle: 'Oils & Spices',
              quantity: 500,
              unit: Unit.ML,
              source: GrocerySource.MANUAL,
            },
          ],
        },
      },
    });
  }

  // Recipe
  const existingRecipes = await prisma.recipe.count({ where: { householdId: household.id } });
  if (existingRecipes === 0) {
    await prisma.recipe.create({
      data: {
        householdId: household.id,
        name: 'Tomato Egg Rice Bowl',
        description: 'Quick protein-rich weeknight dinner',
        servings: 2,
        prepMinutes: 20,
        instructions: 'Cook basmati rice. Scramble eggs with chopped tomatoes and olive oil. Serve hot.',
        ingredients: {
          create: [
            { itemId: items['Basmati Rice'].id, quantity: 0.5, unit: Unit.KG },
            { itemId: items['Tomatoes'].id, quantity: 0.5, unit: Unit.KG },
            { itemId: items['Brown Eggs'].id, quantity: 4, unit: Unit.PIECE },
            { itemId: items['Olive Oil'].id, quantity: 30, unit: Unit.ML },
          ],
        },
      },
    });
  }

  // Notification
  const existingNotifications = await prisma.notification.count({ where: { householdId: household.id } });
  if (existingNotifications === 0) {
    await prisma.notification.create({
      data: {
        householdId: household.id,
        type: NotificationType.EXPIRY_SOON,
        title: 'Greek Yogurt expiring tomorrow',
        message: '1 PACK of Greek Yogurt in your pantry expires within 24 hours.',
        dedupeKey: `seed-expiry-yogurt`,
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
