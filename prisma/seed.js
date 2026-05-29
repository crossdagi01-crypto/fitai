/**
 * FitLife AI — Database Seeding Script (Vanilla JS)
 * Seeds comprehensive healthy foods into the Supabase database.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const FOOD_PRESETS = [
  // ── PROTEINS ──
  {
    id: 'f-chicken',
    name: 'Chicken Breast (Skinless)',
    brand: 'Proteins',
    calories: 165,
    proteinG: 31,
    carbsG: 0,
    fatG: 3.6,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-salmon',
    name: 'Atlantic Salmon Filet',
    brand: 'Proteins',
    calories: 208,
    proteinG: 20,
    carbsG: 0,
    fatG: 13,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-beef',
    name: 'Lean Ground Beef (95/5)',
    brand: 'Proteins',
    calories: 137,
    proteinG: 21.4,
    carbsG: 0,
    fatG: 5,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-eggs',
    name: 'Whole Organic Eggs',
    brand: 'Proteins',
    calories: 143,
    proteinG: 12.6,
    carbsG: 0.7,
    fatG: 9.5,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-turkey',
    name: 'Roasted Turkey Breast',
    brand: 'Proteins',
    calories: 135,
    proteinG: 30,
    carbsG: 0,
    fatG: 1.5,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-cod',
    name: 'Wild Pacific Cod',
    brand: 'Proteins',
    calories: 82,
    proteinG: 18,
    carbsG: 0,
    fatG: 0.7,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-tofu',
    name: 'Organic Firm Tofu',
    brand: 'Proteins',
    calories: 76,
    proteinG: 8,
    carbsG: 1.9,
    fatG: 4.8,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-tempeh',
    name: 'Organic Tempeh',
    brand: 'Proteins',
    calories: 193,
    proteinG: 19,
    carbsG: 9,
    fatG: 11,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-whey',
    name: 'Whey Protein Isolate',
    brand: 'Proteins',
    calories: 120,
    proteinG: 25,
    carbsG: 2,
    fatG: 1,
    servingG: 30,
    isFeatured: true
  },
  {
    id: 'f-tuna',
    name: 'Canned Tuna (in Water)',
    brand: 'Proteins',
    calories: 116,
    proteinG: 26,
    carbsG: 0,
    fatG: 1,
    servingG: 100,
    isFeatured: false
  },

  // ── CARBS ──
  {
    id: 'f-rice',
    name: 'Organic Brown Rice',
    brand: 'Carbs',
    calories: 111,
    proteinG: 2.6,
    carbsG: 23,
    fatG: 0.9,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-sweet-potato',
    name: 'Baked Sweet Potato',
    brand: 'Carbs',
    calories: 86,
    proteinG: 1.6,
    carbsG: 20,
    fatG: 0.1,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-oats',
    name: 'Rolled Oats (Dry)',
    brand: 'Carbs',
    calories: 379,
    proteinG: 13,
    carbsG: 68,
    fatG: 6.5,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-quinoa',
    name: 'Cooked Quinoa',
    brand: 'Carbs',
    calories: 120,
    proteinG: 4.4,
    carbsG: 21.3,
    fatG: 1.9,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-pasta',
    name: 'Whole Wheat Pasta',
    brand: 'Carbs',
    calories: 124,
    proteinG: 5.3,
    carbsG: 26.5,
    fatG: 0.8,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-red-potato',
    name: 'Boiled Red Potato',
    brand: 'Carbs',
    calories: 87,
    proteinG: 2,
    carbsG: 20,
    fatG: 0.1,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-buckwheat',
    name: 'Cooked Buckwheat Groats',
    brand: 'Carbs',
    calories: 92,
    proteinG: 3.4,
    carbsG: 20,
    fatG: 0.6,
    servingG: 100,
    isFeatured: false
  },

  // ── FATS ──
  {
    id: 'f-avocado',
    name: 'Fresh Hass Avocado',
    brand: 'Fats',
    calories: 160,
    proteinG: 2,
    carbsG: 8.5,
    fatG: 14.7,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-almonds',
    name: 'Raw Whole Almonds',
    brand: 'Fats',
    calories: 579,
    proteinG: 21.2,
    carbsG: 21.6,
    fatG: 49.9,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-walnuts',
    name: 'Raw English Walnuts',
    brand: 'Fats',
    calories: 654,
    proteinG: 15.2,
    carbsG: 13.7,
    fatG: 65.2,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-olive-oil',
    name: 'Extra Virgin Olive Oil',
    brand: 'Fats',
    calories: 884,
    proteinG: 0,
    carbsG: 0,
    fatG: 100,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-peanut-butter',
    name: 'Natural Peanut Butter',
    brand: 'Fats',
    calories: 588,
    proteinG: 25,
    carbsG: 20,
    fatG: 50,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-chia',
    name: 'Organic Chia Seeds',
    brand: 'Fats',
    calories: 486,
    proteinG: 16.5,
    carbsG: 42.1,
    fatG: 30.7,
    servingG: 100,
    isFeatured: false
  },

  // ── GREENS & VEGETABLES ──
  {
    id: 'f-broccoli',
    name: 'Steamed Broccoli',
    brand: 'Greens',
    calories: 34,
    proteinG: 2.8,
    carbsG: 6.6,
    fatG: 0.4,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-spinach',
    name: 'Baby Spinach Leaves',
    brand: 'Greens',
    calories: 23,
    proteinG: 2.9,
    carbsG: 3.6,
    fatG: 0.4,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-kale',
    name: 'Raw Curly Kale',
    brand: 'Greens',
    calories: 49,
    proteinG: 4.3,
    carbsG: 8.8,
    fatG: 0.9,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-asparagus',
    name: 'Steamed Asparagus',
    brand: 'Greens',
    calories: 20,
    proteinG: 2.2,
    carbsG: 3.9,
    fatG: 0.1,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-brussels',
    name: 'Roasted Brussels Sprouts',
    brand: 'Greens',
    calories: 43,
    proteinG: 3.4,
    carbsG: 9,
    fatG: 0.3,
    servingG: 100,
    isFeatured: false
  },

  // ── FRUITS ──
  {
    id: 'f-blueberries',
    name: 'Fresh Blueberries',
    brand: 'Fruits',
    calories: 57,
    proteinG: 0.7,
    carbsG: 14,
    fatG: 0.3,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-banana',
    name: 'Fresh Yellow Banana',
    brand: 'Fruits',
    calories: 89,
    proteinG: 1.1,
    carbsG: 22.8,
    fatG: 0.3,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-apple',
    name: 'Fresh Red Apple',
    brand: 'Fruits',
    calories: 52,
    proteinG: 0.3,
    carbsG: 13.8,
    fatG: 0.2,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-strawberries',
    name: 'Fresh Strawberries',
    brand: 'Fruits',
    calories: 32,
    proteinG: 0.7,
    carbsG: 7.7,
    fatG: 0.3,
    servingG: 100,
    isFeatured: false
  },

  // ── DAIRY & ALTERNATIVES ──
  {
    id: 'f-greek-yogurt',
    name: 'Greek Yogurt (Plain 0%)',
    brand: 'Dairy',
    calories: 59,
    proteinG: 10,
    carbsG: 3.6,
    fatG: 0.4,
    servingG: 100,
    isFeatured: true
  },
  {
    id: 'f-cottage-cheese',
    name: 'Low Fat Cottage Cheese',
    brand: 'Dairy',
    calories: 81,
    proteinG: 10.4,
    carbsG: 4.8,
    fatG: 2.3,
    servingG: 100,
    isFeatured: false
  },
  {
    id: 'f-almond-milk',
    name: 'Unsweetened Almond Milk',
    brand: 'Dairy',
    calories: 15,
    proteinG: 0.6,
    carbsG: 0.3,
    fatG: 1.1,
    servingG: 100,
    isFeatured: false
  }
];

async function main() {
  console.info('🌱 Starting database seed of premium healthy foods...');

  let upsertCount = 0;
  for (const food of FOOD_PRESETS) {
    await prisma.food.upsert({
      where: { id: food.id },
      update: {
        name: food.name,
        brand: food.brand,
        calories: food.calories,
        proteinG: food.proteinG,
        carbsG: food.carbsG,
        fatG: food.fatG,
        servingG: food.servingG,
        isFeatured: food.isFeatured
      },
      create: {
        id: food.id,
        name: food.name,
        brand: food.brand,
        calories: food.calories,
        proteinG: food.proteinG,
        carbsG: food.carbsG,
        fatG: food.fatG,
        servingG: food.servingG,
        isFeatured: food.isFeatured,
        isCustom: false
      }
    });
    upsertCount++;
  }

  console.info(`✅ Successfully seeded ${upsertCount} premium healthy food gallery definitions.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
