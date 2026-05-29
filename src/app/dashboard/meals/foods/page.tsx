import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { FoodBrowserClient } from '@/features/meals/components/food-browser-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Food Browser — FitLife AI',
  description: 'Browse, search, and manage your healthy food preferences'
};

// Seed-on-demand default healthy foods
const DEFAULT_FOODS = [
  {
    id: 'f-chicken',
    name: 'Chicken Breast (Skinless)',
    category: 'Proteins',
    calories: 165,
    proteinG: 31,
    carbsG: 0,
    fatG: 3.6,
    servingG: 100
  },
  {
    id: 'f-salmon',
    name: 'Atlantic Salmon Filet',
    category: 'Proteins',
    calories: 208,
    proteinG: 20,
    carbsG: 0,
    fatG: 13,
    servingG: 100
  },
  {
    id: 'f-beef',
    name: 'Lean Ground Beef (95/5)',
    category: 'Proteins',
    calories: 137,
    proteinG: 21.4,
    carbsG: 0,
    fatG: 5,
    servingG: 100
  },
  {
    id: 'f-eggs',
    name: 'Whole Organic Eggs',
    category: 'Proteins',
    calories: 143,
    proteinG: 12.6,
    carbsG: 0.7,
    fatG: 9.5,
    servingG: 100
  },
  {
    id: 'f-rice',
    name: 'Organic Brown Rice',
    category: 'Carbs',
    calories: 111,
    proteinG: 2.6,
    carbsG: 23,
    fatG: 0.9,
    servingG: 100
  },
  {
    id: 'f-sweet-potato',
    name: 'Baked Sweet Potato',
    category: 'Carbs',
    calories: 86,
    proteinG: 1.6,
    carbsG: 20,
    fatG: 0.1,
    servingG: 100
  },
  {
    id: 'f-oats',
    name: 'Rolled Oats (Dry)',
    category: 'Carbs',
    calories: 379,
    proteinG: 13,
    carbsG: 68,
    fatG: 6.5,
    servingG: 100
  },
  {
    id: 'f-quinoa',
    name: 'Cooked Quinoa',
    category: 'Carbs',
    calories: 120,
    proteinG: 4.4,
    carbsG: 21.3,
    fatG: 1.9,
    servingG: 100
  },
  {
    id: 'f-avocado',
    name: 'Fresh Hass Avocado',
    category: 'Fats',
    calories: 160,
    proteinG: 2,
    carbsG: 8.5,
    fatG: 14.7,
    servingG: 100
  },
  {
    id: 'f-almonds',
    name: 'Raw Whole Almonds',
    category: 'Fats',
    calories: 579,
    proteinG: 21.2,
    carbsG: 21.6,
    fatG: 49.9,
    servingG: 100
  },
  {
    id: 'f-broccoli',
    name: 'Steamed Broccoli',
    category: 'Greens',
    calories: 34,
    proteinG: 2.8,
    carbsG: 6.6,
    fatG: 0.4,
    servingG: 100
  },
  {
    id: 'f-spinach',
    name: 'Baby Spinach leaves',
    category: 'Greens',
    calories: 23,
    proteinG: 2.9,
    carbsG: 3.6,
    fatG: 0.4,
    servingG: 100
  }
];

export default async function FoodBrowserPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  // Verify and seed foods if missing in the database
  const count = await prisma.food.count();
  if (count === 0) {
    await prisma.food.createMany({
      data: DEFAULT_FOODS.map((f) => ({
        id: f.id,
        name: f.name,
        calories: f.calories,
        proteinG: f.proteinG,
        carbsG: f.carbsG,
        fatG: f.fatG,
        brand: f.category, // using brand field as category
        isFeatured: true
      }))
    });
  }

  // Fetch all foods
  const dbFoods = await prisma.food.findMany({
    orderBy: { name: 'asc' }
  });

  // Fetch active user's liked foods list
  const userPreferences = await prisma.foodPreference.findMany({
    where: { userId: session.user.id }
  });

  const likedFoodIds = new Set(userPreferences.filter((p) => p.liked).map((p) => p.foodId));

  const foods = dbFoods.map((f) => ({
    id: f.id,
    name: f.name,
    category: f.brand ?? 'Other',
    calories: f.calories ?? 0,
    proteinG: f.proteinG ?? 0,
    carbsG: f.carbsG ?? 0,
    fatG: f.fatG ?? 0,
    liked: likedFoodIds.has(f.id)
  }));

  // Fetch all active recipes
  const dbRecipes = await prisma.recipe.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  });

  const recipes = dbRecipes.map((r) => {
    let ingredientsArray: { name: string; amount: number; unit: string; notes?: string }[] = [];
    try {
      if (r.ingredients && typeof r.ingredients === 'string') {
        ingredientsArray = JSON.parse(r.ingredients);
      } else if (Array.isArray(r.ingredients)) {
        ingredientsArray = r.ingredients as any;
      }
    } catch (e) {
      console.error('Failed to parse ingredients for recipe:', r.id, e);
    }

    return {
      id: r.id,
      name: r.name,
      description: r.description ?? '',
      cuisine: r.cuisine ?? [],
      dietaryTags: r.dietaryTags ?? [],
      calories: r.calories ?? 0,
      proteinG: r.proteinG ?? 0,
      carbsG: r.carbsG ?? 0,
      fatG: r.fatG ?? 0,
      prepTimeMin: r.prepTimeMin ?? 0,
      cookTimeMin: r.cookTimeMin ?? 0,
      difficulty: (r.difficulty as 'easy' | 'medium' | 'hard') ?? 'easy',
      ingredients: ingredientsArray,
      instructions: r.instructions ?? [],
      tips: r.tips ?? [],
      imageUrl: r.imageUrl ?? null,
      videoUrl: r.videoUrl ?? null
    };
  });

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Food Browser</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Search foods and manage your dietary preferences to fine-tune your AI meal planner
          </p>
        </div>
        <FoodBrowserClient initialFoods={foods} initialRecipes={recipes} />
      </div>
    </PageContainer>
  );
}
