import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { MealPlanClient } from '@/features/meals/components/meal-plan-client';
import type { Metadata } from 'next';
import { calculateMacros } from '@/lib/utils/tdee';

export const metadata: Metadata = {
  title: 'Meal Plan — FitLife AI',
  description: 'Your AI-generated meal plan with dynamic macro tracking'
};

export default async function MealsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const [allPlans, profile] = await Promise.all([
    dbSafe(
      () =>
        prisma.mealPlan.findMany({
          where: { userId: session.user.id, status: { not: 'ARCHIVED' } },
          orderBy: { weekNumber: 'asc' },
          include: {
            meals: {
              include: { foods: true },
              orderBy: [{ dayNumber: 'asc' }, { mealNumber: 'asc' }]
            }
          }
        }),
      []
    ),
    dbSafe(() => prisma.userProfile.findUnique({ where: { userId: session.user.id } }), null)
  ]);

  // Serialize plans for the client component
  const serializedPlans = allPlans.map((plan) => {
    const weekPlan = Array.from({ length: 7 }, (_, i) => {
      const dayNum = i + 1;
      const dayMeals = (plan.meals ?? []).filter((m) => m.dayNumber === dayNum);
      return {
        dayNumber: dayNum,
        meals: dayMeals.map((m) => ({
          id: m.id,
          mealName: m.mealName,
          mealNumber: m.mealNumber,
          scheduledAt: m.scheduledAt,
          totalKcal: m.totalKcal,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
          foods: m.foods.map((f) => ({
            foodName: f.foodName,
            amountG: f.amountG,
            calories: f.calories,
            proteinG: f.proteinG
          }))
        })),
        totalKcal: dayMeals.reduce((sum, m) => sum + (m.totalKcal ?? 0), 0),
        proteinG: dayMeals.reduce((sum, m) => sum + (m.proteinG ?? 0), 0)
      };
    });

    return {
      id: plan.id,
      weekNumber: plan.weekNumber,
      weekPlan,
      notes: plan.notes,
      totalKcal: plan.totalKcal,
      proteinG: plan.proteinG,
      carbsG: plan.carbsG,
      fatG: plan.fatG
    };
  });

  const hasPlan = serializedPlans.length > 0;
  const activePlan = serializedPlans[0] || null;

  const calculated = calculateMacros(
    profile?.weightKg ?? 70,
    profile?.bodyFatPct ?? null,
    profile?.goal ?? 'HEALTHY',
    profile?.tdee ?? 2000
  );

  const targetKcal = activePlan
    ? (activePlan.totalKcal ?? calculated.calories)
    : calculated.calories;
  const targetProtein = activePlan
    ? Math.round(activePlan.proteinG ?? calculated.protein)
    : calculated.protein;
  const targetCarbs = activePlan
    ? Math.round(activePlan.carbsG ?? calculated.carbs)
    : calculated.carbs;
  const targetFat = activePlan ? Math.round(activePlan.fatG ?? calculated.fat) : calculated.fat;

  // Query live popular recipes from the Supabase database
  let dbRecipes = await dbSafe(
    () => prisma.recipe.findMany({ take: 4, orderBy: { createdAt: 'desc' } }),
    [] as any[]
  );

  // Auto-seed default gourmet recipes if the database table is empty
  if (dbRecipes.length === 0) {
    try {
      await prisma.recipe.createMany({
        data: [
          {
            name: 'Sautéed Beef Tibs',
            slug: 'sauteed-beef-tibs',
            description:
              'Tender beef sirloin cubes sautéed on extremely high heat with sweet red onions, slivered garlic, fresh rosemary sprigs, and green chilies. A lean, muscle-building classic.',
            cuisine: ['ETHIOPIAN', 'AFRICAN'],
            mealType: ['LUNCH', 'DINNER'],
            dietaryTags: ['HIGH_PROTEIN', 'GLUTEN_FREE', 'LOW_CARB', 'HALAL'],
            calories: 320,
            proteinG: 28,
            carbsG: 8,
            fatG: 20,
            prepTimeMin: 10,
            cookTimeMin: 15,
            totalTimeMin: 25,
            difficulty: 'medium',
            ingredients: [
              { name: 'Beef sirloin or ribeye (cubed)', amount: 500, unit: 'g' },
              { name: 'Red onion (sliced)', amount: 1, unit: 'large' },
              { name: 'Garlic (slivered)', amount: 4, unit: 'cloves' },
              { name: 'Green chilies (sliced)', amount: 2, unit: 'whole' },
              { name: 'Fresh rosemary sprigs', amount: 2, unit: 'pieces' }
            ],
            instructions: [
              'Sear the dry beef sirloin cubes on high heat for 3 minutes without moving to locking in juices.',
              'Toss in sliced red onions, garlic slivers, and rosemary leaves; stir-fry rapidly for 4-5 minutes.',
              'Add sliced green chilies and season with salt and pepper. Cook for 2 more minutes and serve hot.'
            ],
            tips: [
              'Keep the pan extremely hot to get a perfect dark brown sear instead of steaming the meat.',
              'Serve with a side of fresh cottage cheese (Ayib) or avocado slices to balance the rich heat.'
            ],
            dataSource: 'custom'
          },
          {
            name: 'Lean Grilled Chicken & Sweet Potato',
            slug: 'lean-grilled-chicken-sweet-potato',
            description:
              'Herb-marinated grilled chicken breast served alongside crispy oven-roasted sweet potato wedges and fresh steamed garlic spinach. The gold standard for athletic recovery.',
            cuisine: ['INTERNATIONAL'],
            mealType: ['LUNCH', 'DINNER'],
            dietaryTags: ['HIGH_PROTEIN', 'LOW_FAT', 'GLUTEN_FREE', 'DAIRY_FREE'],
            calories: 450,
            proteinG: 42,
            carbsG: 38,
            fatG: 12,
            prepTimeMin: 15,
            cookTimeMin: 25,
            totalTimeMin: 40,
            difficulty: 'medium',
            ingredients: [
              { name: 'Chicken breast (skinless)', amount: 400, unit: 'g' },
              { name: 'Sweet potato (wedges)', amount: 300, unit: 'g' },
              { name: 'Fresh spinach', amount: 4, unit: 'cups' },
              { name: 'Olive oil', amount: 1.5, unit: 'tbsp' }
            ],
            instructions: [
              'Toss sweet potato wedges in olive oil and bake at 200°C (400°F) for 25 minutes until golden.',
              'Season chicken breast with paprika and oregano; grill for 6-7 minutes per side until cooked.',
              'Sauté garlic and wilt the spinach in a hot pan. Slice chicken breast and plate everything beautifully.'
            ],
            tips: [
              'Pound the chicken breast to an even thickness before grilling to ensure perfect uniform cooking.',
              'Sweet potatoes provide rich slow-digesting complex carbohydrates for prolonged glycogen replenishment.'
            ],
            dataSource: 'custom'
          },
          {
            name: 'Greek Yogurt Berry Parfait',
            slug: 'greek-yogurt-berry-parfait',
            description:
              'A layered, probiotic-packed protein delight featuring thick Greek yogurt, natural sweet berries, slow-digesting oats, chia seed fiber, and local organic honey.',
            cuisine: ['MEDITERRANEAN'],
            mealType: ['BREAKFAST', 'SNACK'],
            dietaryTags: ['HIGH_PROTEIN', 'VEGETARIAN'],
            calories: 260,
            proteinG: 18,
            carbsG: 32,
            fatG: 6,
            prepTimeMin: 5,
            cookTimeMin: 0,
            totalTimeMin: 5,
            difficulty: 'easy',
            ingredients: [
              { name: 'Plain Greek yogurt', amount: 1, unit: 'cup' },
              { name: 'Mixed fresh berries', amount: 0.5, unit: 'cup' },
              { name: 'Rolled oats', amount: 3, unit: 'tbsp' },
              { name: 'Chia seeds', amount: 1, unit: 'tsp' },
              { name: 'Honey', amount: 1, unit: 'tsp' }
            ],
            instructions: [
              'Layer half a cup of thick plain Greek yogurt in a glass or bowl.',
              'Add a layer of mixed berries, rolled oats, and a sprinkle of chia seeds.',
              'Add the remaining yogurt, top with more berries and oats, and drizzle with honey just before serving.'
            ],
            tips: [
              'Choose unsweetened Greek yogurt to avoid added sugars; sweeten naturally with organic honey and fresh berries.',
              'Prepare this inside a small mason jar the night before for an effortless, instant breakfast-to-go.'
            ],
            dataSource: 'custom'
          },
          {
            name: 'Authentic Shiro Wat',
            slug: 'authentic-shiro-wat',
            description:
              'A rich, silky traditional Ethiopian spiced chickpea stew slow-cooked with aromatic Berbere spice, minced red onions, and served warm on teff injera. Vegan-friendly and nutrient-dense.',
            cuisine: ['ETHIOPIAN', 'AFRICAN'],
            mealType: ['LUNCH', 'DINNER'],
            dietaryTags: ['VEGAN', 'VEGETARIAN', 'GLUTEN_FREE', 'DAIRY_FREE'],
            calories: 240,
            proteinG: 12,
            carbsG: 32,
            fatG: 8,
            prepTimeMin: 10,
            cookTimeMin: 25,
            totalTimeMin: 35,
            difficulty: 'easy',
            ingredients: [
              { name: 'Shiro powder (ground chickpeas)', amount: 1, unit: 'cup' },
              { name: 'Red onion (finely minced)', amount: 2, unit: 'large' },
              { name: 'Berbere spice blend', amount: 2, unit: 'tbsp' },
              { name: 'Vegetable oil', amount: 4, unit: 'tbsp' },
              { name: 'Water (warm)', amount: 3, unit: 'cups' }
            ],
            instructions: [
              'Dry-cook minced onions on medium heat for 5 minutes until soft and caramelized.',
              'Add vegetable oil and Berbere; cook for another 5 minutes to bloom the spices.',
              'Whisk in warm water, then slowly rain in Shiro powder while whisking continuously.',
              'Simmer on low heat for 15 minutes until it thickens to a smooth, velvety batter. Garnish with green chilies.'
            ],
            tips: [
              'Dry-roasting the onions without oil first is the secret to obtaining a authentic caramelized stew base.',
              'Teff injera is highly recommended as a serving base as it is naturally gluten-free and extremely iron-rich.'
            ],
            dataSource: 'custom'
          }
        ]
      });

      dbRecipes = await prisma.recipe.findMany({
        take: 4,
        orderBy: { createdAt: 'desc' }
      });
    } catch (e) {
      console.error('[RECIPES_AUTO_SEED_ERROR]', e);
    }
  }

  // Format and serialize recipes to match the frontend expectations perfectly
  const serializedRecipes = dbRecipes.map((r) => ({
    name: r.name,
    description: r.description ?? '',
    cuisine: r.cuisine.map((c: string) => c.toLowerCase().replace('_', ' ')),
    dietaryTags: r.dietaryTags.map((t: string) => t.toLowerCase().replace('_', ' ')),
    calories: r.calories ?? 0,
    proteinG: Math.round(r.proteinG ?? 0),
    carbsG: Math.round(r.carbsG ?? 0),
    fatG: Math.round(r.fatG ?? 0),
    prepTimeMin: r.prepTimeMin ?? 0,
    cookTimeMin: r.cookTimeMin ?? 0,
    difficulty: (r.difficulty || 'easy') as 'easy' | 'medium' | 'hard',
    ingredients: (r.ingredients as any) || [],
    instructions: r.instructions,
    tips: r.tips,
    imageUrl: r.imageUrl,
    videoUrl: r.videoUrl
  }));

  return (
    <PageContainer>
      <div className='space-y-8'>
        <MealPlanClient
          allPlans={serializedPlans}
          targetKcal={targetKcal}
          targetProtein={targetProtein}
          targetCarbs={targetCarbs}
          targetFat={targetFat}
          hasplan={hasPlan}
          generating={false}
        />
      </div>
    </PageContainer>
  );
}
