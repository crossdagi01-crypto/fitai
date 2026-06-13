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

  console.info('🌱 Seeding Gyms...');
  const GYM_PRESETS = [
    {
      id: 'g-iron-paradise',
      name: 'Iron Paradise Gym',
      description:
        'A premium strength training facility with state-of-the-art weights and elite coaching.',
      address: 'Bole Road, near Friendship Mall, Addis Ababa',
      latitude: 9.032,
      longitude: 38.75,
      contactNumber: '+251 911 223 344',
      website: 'https://ironparadise.example.com',
      imageUrl:
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=500',
      amenities: [
        'Cardio Area',
        'Free Weights',
        'Sauna',
        'Personal Trainers',
        'Lockers',
        'Showers'
      ],
      pricing: [
        { period: 'Monthly', price: '1500 ETB' },
        { period: 'Quarterly', price: '4000 ETB' },
        { period: 'Annual', price: '14000 ETB' }
      ],
      openingHours: { weekdays: '6:00 AM - 10:00 PM', weekends: '8:00 AM - 8:00 PM' }
    },
    {
      id: 'g-pulse-fitness',
      name: 'Pulse Fitness & Aquatics Center',
      description:
        'Full-service wellness club offering fitness classes, swimming pools, and recovery zones.',
      address: 'CMC Road, opposite Gibson School, Addis Ababa',
      latitude: 9.02,
      longitude: 38.765,
      contactNumber: '+251 911 556 677',
      website: 'https://pulsefitness.example.com',
      imageUrl:
        'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&q=80&w=500',
      amenities: [
        'Swimming Pool',
        'Sauna & Steam',
        'Yoga Studio',
        'Group Classes',
        'Cardio',
        'Cafe'
      ],
      pricing: [
        { period: 'Monthly', price: '2500 ETB' },
        { period: 'Annual', price: '24000 ETB' }
      ],
      openingHours: { weekdays: '5:30 AM - 9:30 PM', weekends: '7:00 AM - 9:00 PM' }
    },
    {
      id: 'g-vigor-crossfit',
      name: 'Vigor CrossFit Box',
      description: 'High-intensity functional group workout box designed to challenge your limits.',
      address: 'Sarbet, next to Egypt Embassy, Addis Ababa',
      latitude: 9.015,
      longitude: 38.745,
      contactNumber: '+251 912 334 455',
      website: 'https://vigorcrossfit.example.com',
      imageUrl:
        'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=500',
      amenities: ['CrossFit Rig', 'Olympic Lifting Platforms', 'Lockers', 'Showers', 'Protein Bar'],
      pricing: [
        { period: 'Monthly', price: '1800 ETB' },
        { period: '10-Session Pass', price: '2000 ETB' }
      ],
      openingHours: { weekdays: '6:00 AM - 9:00 PM', weekends: '9:00 AM - 5:00 PM' }
    }
  ];

  for (const gym of GYM_PRESETS) {
    await prisma.gym.upsert({
      where: { id: gym.id },
      update: gym,
      create: gym
    });
  }
  console.info('✅ Successfully seeded gyms.');

  console.info('🌱 Seeding Healthy Food Providers...');
  const FOOD_PROVIDERS = [
    {
      id: 'fp-green-leaf',
      name: 'The Green Leaf Cafe',
      description:
        'Vibrant whole-food cafe specializing in macro-friendly salads, grain bowls, and matcha.',
      address: 'Bole Atlas, Behind hotel, Addis Ababa',
      latitude: 9.03,
      longitude: 38.755,
      contactNumber: '+251 911 889 900',
      website: 'https://greenleaf.example.com',
      imageUrl:
        'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=500',
      type: 'CAFE',
      deliveryEnabled: true,
      deliveryDetails:
        'Free delivery within Bole for orders above 300 ETB. Standard fee 80 ETB elsewhere.',
      menuHighlights: [
        {
          name: 'Keto Chicken Avocado Salad',
          price: '320 ETB',
          kcal: 450,
          protein: 35,
          carbs: 8,
          fat: 28
        },
        {
          name: 'Warm Quinoa & Salmon Bowl',
          price: '480 ETB',
          kcal: 580,
          protein: 32,
          carbs: 45,
          fat: 18
        }
      ],
      openingHours: { daily: '7:30 AM - 9:30 PM' }
    },
    {
      id: 'fp-pure-juice',
      name: 'Pure Juice & Salad Bar',
      description:
        'Quick-service healthy spot for cold-pressed juices, protein shakes, and custom wraps.',
      address: 'Megenagna Plaza, Ground Floor, Addis Ababa',
      latitude: 9.022,
      longitude: 38.76,
      contactNumber: '+251 922 445 566',
      website: 'https://purejuice.example.com',
      imageUrl:
        'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=500',
      type: 'JUICE_BAR',
      deliveryEnabled: true,
      deliveryDetails: 'Delivery available through local couriers. Operating radius 5km.',
      menuHighlights: [
        {
          name: 'Green Monster Detox Juice',
          price: '180 ETB',
          kcal: 120,
          protein: 2,
          carbs: 25,
          fat: 0
        },
        {
          name: 'Elite Whey Protein Shake',
          price: '250 ETB',
          kcal: 320,
          protein: 30,
          carbs: 12,
          fat: 4
        }
      ],
      openingHours: { daily: '8:00 AM - 8:30 PM' }
    },
    {
      id: 'fp-fitplate',
      name: 'FitPlate Healthy Kitchen',
      description:
        'Gourmet calorie-controlled meals designed by in-house nutritionists for fitness goals.',
      address: 'Old Airport Road, Next to Golf Club, Addis Ababa',
      latitude: 9.01,
      longitude: 38.74,
      contactNumber: '+251 911 001 122',
      website: 'https://fitplate.example.com',
      imageUrl:
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=500',
      type: 'RESTAURANT',
      deliveryEnabled: false,
      deliveryDetails: 'Dine-in and takeaway only.',
      menuHighlights: [
        {
          name: 'Lean Beef & Sweet Potato Plate',
          price: '450 ETB',
          kcal: 620,
          protein: 45,
          carbs: 55,
          fat: 12
        },
        {
          name: 'High-Protein Vegan Lentil Curry',
          price: '280 ETB',
          kcal: 410,
          protein: 22,
          carbs: 60,
          fat: 8
        }
      ],
      openingHours: { daily: '11:00 AM - 10:00 PM' }
    }
  ];

  for (const fp of FOOD_PROVIDERS) {
    await prisma.foodProvider.upsert({
      where: { id: fp.id },
      update: fp,
      create: fp
    });
  }
  console.info('✅ Successfully seeded food providers.');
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
