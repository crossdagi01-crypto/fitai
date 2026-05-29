import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌍 Seeding cultural profiles...');

  // Ethiopia
  const ethiopia = await prisma.culturalProfile.upsert({
    where: { countryCode: 'ET' },
    update: {},
    create: {
      countryCode: 'ET',
      countryName: 'Ethiopia',
      commonCuisines: ['ETHIOPIAN', 'AFRICAN'],
      commonIngredients: [
        'teff',
        'berbere',
        'injera',
        'lentils',
        'chickpeas',
        'niter kibbeh',
        'mitmita'
      ],
      avoidedFoods: ['pork'],
      mealTimings: {
        breakfast: '7:00',
        lunch: '13:00',
        dinner: '20:00'
      },
      popularExercises: [
        'running',
        'bodyweight exercises',
        'soccer',
        'basketball',
        'traditional dance'
      ],
      culturalConsiderations: [
        'Orthodox Christian fasting periods (no animal products on Wednesdays and Fridays)',
        'Communal eating culture - meals often shared from one plate',
        'Preference for spicy foods with berbere spice',
        'Coffee ceremony is an important social ritual',
        'Injera (fermented flatbread) is a staple at most meals'
      ],
      primaryLanguage: 'am',
      secondaryLanguages: ['en', 'om'],
      communicationStyle: 'friendly',
      useMetric: true,
      currency: 'ETB',
      aiPersonaStyle: 'friendly'
    }
  });
  console.log('✅ Ethiopia profile created');

  // United States
  const usa = await prisma.culturalProfile.upsert({
    where: { countryCode: 'US' },
    update: {},
    create: {
      countryCode: 'US',
      countryName: 'United States',
      commonCuisines: ['AMERICAN', 'MEXICAN', 'ITALIAN', 'CHINESE', 'INTERNATIONAL'],
      commonIngredients: ['chicken', 'beef', 'cheese', 'bread', 'potatoes', 'rice'],
      avoidedFoods: [],
      mealTimings: {
        breakfast: '7:00',
        lunch: '12:00',
        dinner: '18:00'
      },
      popularExercises: ['gym training', 'running', 'cycling', 'swimming', 'CrossFit', 'yoga'],
      culturalConsiderations: [
        'Diverse dietary preferences and restrictions',
        'Strong gym and fitness culture',
        'Convenience-focused meal planning',
        'Protein-centric diet trends',
        'Meal prep culture for busy lifestyles'
      ],
      primaryLanguage: 'en',
      secondaryLanguages: ['es'],
      communicationStyle: 'motivational',
      useMetric: false,
      currency: 'USD',
      aiPersonaStyle: 'motivational'
    }
  });
  console.log('✅ United States profile created');

  console.log('\n🎉 Cultural profiles seeded successfully!');
  console.log(`   - ${ethiopia.countryName} (${ethiopia.countryCode})`);
  console.log(`   - ${usa.countryName} (${usa.countryCode})`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding cultural profiles:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
