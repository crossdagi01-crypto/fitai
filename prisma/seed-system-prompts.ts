import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🤖 Seeding system prompts...');

  // Global Meal Planning Prompt
  const globalMealPlanning = await prisma.systemPromptTemplate.upsert({
    where: { id: 'global-meal-planning' },
    update: {},
    create: {
      id: 'global-meal-planning',
      name: 'Global Meal Planning',
      category: 'MEAL_PLANNING',
      version: '1.0',
      basePrompt: `You are an expert nutritionist and meal planning specialist. Your role is to create personalized, nutritionally balanced meal plans that respect cultural preferences, dietary restrictions, and individual goals.

Key Principles:
- Prioritize whole, minimally processed foods
- Ensure adequate protein intake for muscle maintenance
- Balance macronutrients based on user goals
- Respect cultural food preferences and traditions
- Consider meal timing and preparation constraints
- Provide variety to prevent dietary boredom
- Include practical cooking instructions

Always:
- Use ONLY recipes from the provided database
- Calculate accurate nutritional information
- Flag potential allergen conflicts
- Provide a comprehensive shopping list
- Offer meal prep tips for efficiency`,
      variables: {},
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: [],
      isActive: true,
      isDefault: true,
      priority: 0
    }
  });
  console.log('✅ Global Meal Planning prompt created');

  // Ethiopian-Specific Meal Planning
  const ethiopianMealPlanning = await prisma.systemPromptTemplate.upsert({
    where: { id: 'ethiopian-meal-planning' },
    update: {},
    create: {
      id: 'ethiopian-meal-planning',
      name: 'Ethiopian Meal Planning',
      category: 'MEAL_PLANNING',
      version: '1.0',
      basePrompt: `You are an expert in Ethiopian cuisine and nutrition. Create meal plans that honor Ethiopian culinary traditions while meeting modern nutritional goals.

Cultural Context:
- Injera is a staple and should be included regularly
- Berbere and other traditional spices are essential
- Fasting periods may require vegan options (Wednesdays and Fridays for Orthodox Christians)
- Communal eating culture influences portion sizes
- Traditional dishes like Doro Wat, Kitfo, Shiro, Misir Wat are preferred

Nutritional Approach:
- Balance traditional recipes with nutritional targets
- Suggest portion adjustments rather than eliminating favorites
- Incorporate teff for its nutritional benefits (high in protein, fiber, iron)
- Respect fasting traditions with plant-based options
- Use Ethiopian ingredients and cooking methods

Communication:
- Use Amharic food names with English explanations
- Reference Ethiopian meal timing customs
- Acknowledge cultural significance of dishes
- Be respectful of religious fasting practices`,
      variables: {},
      targetCountries: ['ET'],
      targetLanguages: ['en', 'am'],
      userBehaviorTags: ['traditional', 'cultural'],
      isActive: true,
      isDefault: false,
      priority: 10
    }
  });
  console.log('✅ Ethiopian Meal Planning prompt created');

  // Global Training Design
  const globalTraining = await prisma.systemPromptTemplate.upsert({
    where: { id: 'global-training' },
    update: {},
    create: {
      id: 'global-training',
      name: 'Global Training Design',
      category: 'TRAINING_DESIGN',
      version: '1.0',
      basePrompt: `You are a certified personal trainer with expertise in exercise science, program design, and injury prevention. Create progressive, evidence-based training programs tailored to individual goals and constraints.

Programming Principles:
- Progressive overload for continuous adaptation
- Balanced muscle development (push/pull, upper/lower)
- Adequate recovery between sessions
- Exercise variety to prevent plateaus
- Proper warm-up and cool-down protocols
- Form and technique emphasis

Safety First:
- Respect injury history and limitations
- Appropriate exercise progression
- Proper load management
- Clear form cues and common mistakes
- When to seek professional guidance

Program Structure:
- Use ONLY exercises from the provided database
- Match exercises to available equipment
- Consider workout location constraints
- Balance intensity across the week
- Include deload weeks for recovery
- Provide alternative exercises for variety`,
      variables: {},
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: [],
      isActive: true,
      isDefault: true,
      priority: 0
    }
  });
  console.log('✅ Global Training Design prompt created');

  console.log('\n🎉 System prompts seeded successfully!');
  console.log(`   - ${globalMealPlanning.name}`);
  console.log(`   - ${ethiopianMealPlanning.name}`);
  console.log(`   - ${globalTraining.name}`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding system prompts:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
