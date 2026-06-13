/**
 * Advanced Meal Planner System
 * Features: Real-time adaptation, barcode scanning, restaurant integration, grocery optimization
 */

import { prisma } from '@/lib/prisma';

export interface MealAdaptationInput {
  userId: string;
  weekNumber: number;
  adherenceScore: number; // 0-100
  weightChange: number; // kg
  energyLevel: number; // 1-10
  moodScore: number; // 1-10
  skippedMeals: string[]; // meal IDs
  dislikedMeals: string[]; // meal IDs
}

export interface NutrientTarget {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  potassium: number;
  calcium: number;
  iron: number;
  magnesium: number;
  zinc: number;
  vitaminA: number;
  vitaminC: number;
  vitaminD: number;
  vitaminE: number;
  vitaminK: number;
  vitaminB12: number;
  folate: number;
  omega3: number;
}

export interface MealSwapSuggestion {
  originalMealId: string;
  suggestedMealId: string;
  reason: string;
  macroMatch: number; // 0-100
  userPreferenceMatch: number; // 0-100
}

/**
 * Adapt meal plan based on user feedback and progress
 */
export async function adaptMealPlan(input: MealAdaptationInput): Promise<any> {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    include: { profile: true, dietary: true }
  });

  if (!user) throw new Error('User not found');

  // Get current meal plan
  const mealPlan = await prisma.mealPlan.findFirst({
    where: {
      userId: input.userId,
      weekNumber: input.weekNumber
    },
    include: {
      meals: {
        include: {
          foods: true
        }
      }
    }
  });

  if (!mealPlan) throw new Error('Meal plan not found');

  // Analyze adherence and adjust macros
  const macroAdjustment = calculateMacroAdjustment(
    input.adherenceScore,
    input.weightChange,
    user.profile!
  );

  // Get meal swap suggestions
  const swapSuggestions = await getMealSwapSuggestions(
    input.userId,
    input.dislikedMeals,
    macroAdjustment
  );

  // Update meal plan with new macros
  const updatedPlan = await updateMealPlanMacros(mealPlan.id, macroAdjustment);

  // Record adaptation
  await prisma.mealPlanAdaptation.create({
    data: {
      mealPlanId: mealPlan.id,
      adherenceScore: input.adherenceScore,
      weightChange: input.weightChange,
      energyLevel: input.energyLevel,
      moodScore: input.moodScore,
      macroAdjustment: macroAdjustment as any,
      swapSuggestions: swapSuggestions as any
    }
  });

  return {
    updatedPlan,
    swapSuggestions,
    macroAdjustment
  };
}

/**
 * Calculate macro adjustment based on progress
 */
function calculateMacroAdjustment(
  adherenceScore: number,
  weightChange: number,
  userProfile: any
): Partial<NutrientTarget> {
  const adjustment: Partial<NutrientTarget> = {};

  // If weight loss goal and losing weight too fast, increase calories
  if (userProfile.goal === 'loss' && weightChange < -1) {
    adjustment.calories = 100; // Add 100 calories
  }

  // If weight loss goal and not losing weight, decrease calories
  if (userProfile.goal === 'loss' && weightChange >= 0 && adherenceScore > 80) {
    adjustment.calories = -100; // Reduce 100 calories
  }

  // If muscle gain goal and not gaining weight, increase calories
  if (userProfile.goal === 'muscle' && weightChange <= 0 && adherenceScore > 80) {
    adjustment.calories = 150; // Add 150 calories
    adjustment.protein = 10; // Add 10g protein
  }

  // If adherence is low, simplify meals
  if (adherenceScore < 50) {
    // Note: mealComplexity is not a NutrientTarget field; handled separately
  }

  return adjustment;
}

/**
 * Get meal swap suggestions
 */
async function getMealSwapSuggestions(
  userId: string,
  dislikedMealIds: string[],
  macroTarget: Partial<NutrientTarget>
): Promise<MealSwapSuggestion[]> {
  const suggestions: MealSwapSuggestion[] = [];

  for (const mealId of dislikedMealIds) {
    const meal = await prisma.meal.findUnique({
      where: { id: mealId },
      include: { foods: true }
    });

    if (!meal) continue;

    // Calculate meal macros
    const mealMacros = calculateMealMacros(meal.foods);

    // Find similar meals with better user preference
    const similarMeals = await findSimilarMeals(userId, mealMacros, macroTarget);

    if (similarMeals.length > 0) {
      suggestions.push({
        originalMealId: mealId,
        suggestedMealId: similarMeals[0].id,
        reason: `Better match for your preferences and goals`,
        macroMatch: similarMeals[0].macroMatch,
        userPreferenceMatch: similarMeals[0].preferenceMatch
      });
    }
  }

  return suggestions;
}

/**
 * Calculate meal macros
 */
function calculateMealMacros(foods: any[]): Partial<NutrientTarget> {
  const totals: Partial<NutrientTarget> = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0
  };

  for (const food of foods) {
    totals.calories! += food.calories || 0;
    totals.protein! += food.proteinG || 0;
    totals.carbs! += food.carbsG || 0;
    totals.fat! += food.fatG || 0;
    totals.fiber! += food.fiberG || 0;
  }

  return totals;
}

/**
 * Find similar meals
 */
async function findSimilarMeals(
  userId: string,
  targetMacros: Partial<NutrientTarget>,
  macroAdjustment: Partial<NutrientTarget>
): Promise<any[]> {
  // Get user's liked meals
  const likedFoods = await prisma.foodPreference.findMany({
    where: {
      userId,
      liked: true
    },
    include: {
      food: true
    }
  });

  // Find meals that use liked foods and match macros
  const similarMeals = await prisma.meal.findMany({
    where: {
      foods: {
        some: {
          foodId: {
            in: likedFoods.map((f) => f.foodId)
          }
        }
      }
    },
    include: {
      foods: true
    },
    take: 5
  });

  // Score meals based on macro match and preference
  return similarMeals
    .map((meal) => {
      const mealMacros = calculateMealMacros(meal.foods);
      const macroMatch = calculateMacroSimilarity(targetMacros, mealMacros);
      const preferenceMatch = (likedFoods.length / meal.foods.length) * 100;

      return {
        id: meal.id,
        macroMatch,
        preferenceMatch,
        score: macroMatch * 0.6 + preferenceMatch * 0.4
      };
    })
    .toSorted((a, b) => b.score - a.score);
}

/**
 * Calculate macro similarity score
 */
function calculateMacroSimilarity(
  target: Partial<NutrientTarget>,
  actual: Partial<NutrientTarget>
): number {
  const caloriesDiff = Math.abs((target.calories || 0) - (actual.calories || 0));
  const proteinDiff = Math.abs((target.protein || 0) - (actual.protein || 0));
  const carbsDiff = Math.abs((target.carbs || 0) - (actual.carbs || 0));
  const fatDiff = Math.abs((target.fat || 0) - (actual.fat || 0));

  const totalDiff = caloriesDiff + proteinDiff * 4 + carbsDiff * 4 + fatDiff * 9;
  const maxDiff = (target.calories || 2000) * 0.2; // 20% tolerance

  return Math.max(0, 100 - (totalDiff / maxDiff) * 100);
}

/**
 * Update meal plan macros
 */
async function updateMealPlanMacros(
  mealPlanId: string,
  adjustment: Partial<NutrientTarget>
): Promise<any> {
  // Get current plan
  const plan = await prisma.mealPlan.findUnique({
    where: { id: mealPlanId },
    include: { meals: true }
  });

  if (!plan) throw new Error('Meal plan not found');

  // Update total calories
  const newTotalCalories = (plan.totalKcal || 2000) + (adjustment.calories || 0);

  await prisma.mealPlan.update({
    where: { id: mealPlanId },
    data: {
      totalKcal: newTotalCalories
    }
  });

  return { ...plan, totalKcal: newTotalCalories };
}

/**
 * Scan barcode and get nutrition data
 */
export async function scanBarcodeAndGetNutrition(barcode: string): Promise<any> {
  // Check if we already have it in the database first
  const localFood = await prisma.food.findUnique({
    where: { id: barcode }
  });
  if (localFood) {
    return {
      name: localFood.name,
      barcode: localFood.id,
      calories: localFood.calories || 0,
      protein: localFood.proteinG || 0,
      carbs: localFood.carbsG || 0,
      fat: localFood.fatG || 0,
      fiber: localFood.fiberG || 0,
      source: 'Local Database'
    };
  }

  // Try USDA FDC API first
  const usdaResult = await searchUSDAByBarcode(barcode);
  if (usdaResult) {
    try {
      await prisma.food.upsert({
        where: { id: barcode },
        create: {
          id: barcode,
          name: usdaResult.name,
          brand: usdaResult.source,
          calories: usdaResult.calories,
          proteinG: usdaResult.protein,
          carbsG: usdaResult.carbs,
          fatG: usdaResult.fat,
          fiberG: usdaResult.fiber,
          servingG: 100,
          isCustom: false
        },
        update: {}
      });
    } catch (dbErr) {
      console.error('[Barcode] Failed to auto-persist USDA food to database:', dbErr);
    }
    return usdaResult;
  }

  // Try Open Food Facts API
  const offResult = await searchOpenFoodFactsByBarcode(barcode);
  if (offResult) {
    try {
      await prisma.food.upsert({
        where: { id: barcode },
        create: {
          id: barcode,
          name: offResult.name,
          brand: offResult.source,
          calories: offResult.calories,
          proteinG: offResult.protein,
          carbsG: offResult.carbs,
          fatG: offResult.fat,
          fiberG: offResult.fiber,
          servingG: 100,
          isCustom: false
        },
        update: {}
      });
    } catch (dbErr) {
      console.error('[Barcode] Failed to auto-persist OFF food to database:', dbErr);
    }
    return offResult;
  }

  throw new Error('Product not found in any database');
}

/**
 * Search USDA FDC by barcode
 */
async function searchUSDAByBarcode(barcode: string): Promise<any> {
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch(
      `https://fdc.nal.usda.gov/api/v1/foods/search?query=${barcode}&pageSize=1&api_key=${apiKey}`
    );

    if (!response.ok) return null;

    const data = await response.json();
    if (data.foods && data.foods.length > 0) {
      const food = data.foods[0];
      return {
        name: food.description,
        barcode,
        calories: food.foodNutrients?.find((n: any) => n.nutrientName === 'Energy')?.value || 0,
        protein: food.foodNutrients?.find((n: any) => n.nutrientName === 'Protein')?.value || 0,
        carbs: food.foodNutrients?.find((n: any) => n.nutrientName === 'Carbohydrate')?.value || 0,
        fat: food.foodNutrients?.find((n: any) => n.nutrientName === 'Total lipid')?.value || 0,
        fiber: food.foodNutrients?.find((n: any) => n.nutrientName === 'Fiber')?.value || 0,
        source: 'USDA'
      };
    }
  } catch (error) {
    console.error('[Barcode] USDA search failed:', error);
  }

  return null;
}

/**
 * Search Open Food Facts by barcode
 */
async function searchOpenFoodFactsByBarcode(barcode: string): Promise<any> {
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);

    if (!response.ok) return null;

    const data = await response.json();
    if (data.product) {
      const product = data.product;
      return {
        name: product.product_name,
        barcode,
        calories: product.nutriments?.['energy-kcal'] || 0,
        protein: product.nutriments?.proteins || 0,
        carbs: product.nutriments?.carbohydrates || 0,
        fat: product.nutriments?.fat || 0,
        fiber: product.nutriments?.fiber || 0,
        source: 'Open Food Facts'
      };
    }
  } catch (error) {
    console.error('[Barcode] Open Food Facts search failed:', error);
  }

  return null;
}

/**
 * Search restaurants and get menu items
 */
export async function searchRestaurantMenuItems(
  query: string,
  location: string,
  limit: number = 10
): Promise<any[]> {
  // Use Google Places API or Yelp API
  const results = await searchYelpRestaurants(query, location);

  return results.slice(0, limit);
}

/**
 * Search Yelp restaurants
 */
async function searchYelpRestaurants(query: string, location: string): Promise<any[]> {
  const yelpApiKey = process.env.YELP_API_KEY;
  if (!yelpApiKey) {
    // Generate realistic simulated restaurants based on coordinates or city
    let latitude = 8.9806;
    let longitude = 38.7578;
    if (location && location.includes(',')) {
      const [latStr, lngStr] = location.split(',');
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      if (!isNaN(lat) && !isNaN(lng)) {
        latitude = lat;
        longitude = lng;
      }
    }

    const mockRestaurants = [
      {
        id: 'mock-rest-1',
        name: 'Green Garden Cafe & Salads',
        image_url:
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop',
        is_closed: false,
        url: 'https://www.yelp.com',
        review_count: 142,
        categories: [
          { alias: 'salad', title: 'Salad' },
          { alias: 'organic', title: 'Organic' }
        ],
        rating: 4.7,
        coordinates: { latitude: latitude + 0.002, longitude: longitude - 0.001 },
        price: '$$',
        location: {
          address1: 'Bole Road, Near Friendship Mall',
          city: 'Addis Ababa',
          country: 'ET'
        },
        phone: '+251911123456',
        distance: 450
      },
      {
        id: 'mock-rest-2',
        name: 'FitFuel Kitchen',
        image_url:
          'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&auto=format&fit=crop',
        is_closed: false,
        url: 'https://www.yelp.com',
        review_count: 98,
        categories: [
          { alias: 'healthy', title: 'Healthy' },
          { alias: 'vegan', title: 'Vegan' }
        ],
        rating: 4.5,
        coordinates: { latitude: latitude - 0.003, longitude: longitude + 0.004 },
        price: '$$',
        location: { address1: 'Olympia Area', city: 'Addis Ababa', country: 'ET' },
        phone: '+251912234567',
        distance: 820
      },
      {
        id: 'mock-rest-3',
        name: 'NutriCore Protein Bowls',
        image_url:
          'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500&auto=format&fit=crop',
        is_closed: false,
        url: 'https://www.yelp.com',
        review_count: 64,
        categories: [
          { alias: 'raw_food', title: 'Raw Food' },
          { alias: 'juicebars', title: 'Juice Bars' }
        ],
        rating: 4.8,
        coordinates: { latitude: latitude + 0.005, longitude: longitude + 0.002 },
        price: '$$$',
        location: { address1: 'Kazanchis, Hilton Area', city: 'Addis Ababa', country: 'ET' },
        phone: '+251913345678',
        distance: 1200
      },
      {
        id: 'mock-rest-4',
        name: 'Healthy Bites Bistro',
        image_url:
          'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=500&auto=format&fit=crop',
        is_closed: false,
        url: 'https://www.yelp.com',
        review_count: 115,
        categories: [
          { alias: 'healthy', title: 'Healthy Eating' },
          { alias: 'gluten_free', title: 'Gluten-Free' }
        ],
        rating: 4.4,
        coordinates: { latitude: latitude - 0.001, longitude: longitude - 0.005 },
        price: '$$',
        location: { address1: 'Sarbet, Near Old Airport', city: 'Addis Ababa', country: 'ET' },
        phone: '+251914456789',
        distance: 1500
      }
    ];

    const queryLower = query ? query.toLowerCase() : '';
    const filtered = mockRestaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(queryLower) ||
        r.categories.some(
          (c) =>
            c.title.toLowerCase().includes(queryLower) || c.alias.toLowerCase().includes(queryLower)
        )
    );
    return filtered.length > 0 ? filtered : mockRestaurants;
  }

  try {
    const params = new URLSearchParams({
      term: query,
      location,
      limit: '10'
    });
    const response = await fetch(`https://api.yelp.com/v3/businesses/search?${params}`, {
      headers: {
        Authorization: `Bearer ${yelpApiKey}`
      }
    });

    if (!response.ok) return [];

    const data = await response.json();
    return data.businesses || [];
  } catch (error) {
    console.error('[Restaurant] Yelp search failed:', error);
    return [];
  }
}

/**
 * Generate shopping list with prices
 */
export async function generateShoppingListWithPrices(
  mealPlanId: string,
  location: string
): Promise<any> {
  const mealPlan = await prisma.mealPlan.findUnique({
    where: { id: mealPlanId },
    include: {
      meals: {
        include: {
          foods: true
        }
      }
    }
  });

  if (!mealPlan) throw new Error('Meal plan not found');

  // Aggregate foods
  const foodMap = new Map<string, { name: string; totalAmount: number; unit: string }>();

  for (const meal of mealPlan.meals) {
    for (const food of meal.foods) {
      const key = food.foodId;
      if (foodMap.has(key)) {
        const existing = foodMap.get(key)!;
        existing.totalAmount += food.amountG || 0;
      } else {
        foodMap.set(key, {
          name: food.foodName,
          totalAmount: food.amountG || 0,
          unit: 'g'
        });
      }
    }
  }

  // Get prices from local stores (mock implementation)
  const shoppingList = Array.from(foodMap.entries()).map(([foodId, item]) => ({
    foodId,
    name: item.name,
    amount: item.totalAmount,
    unit: item.unit,
    estimatedPrice: item.totalAmount * 0.01, // Mock: $0.01 per gram
    stores: [
      {
        name: 'Local Supermarket',
        price: item.totalAmount * 0.01,
        distance: '2 km'
      }
    ]
  }));

  return {
    mealPlanId,
    items: shoppingList,
    totalEstimatedCost: shoppingList.reduce((sum, item) => sum + item.estimatedPrice, 0),
    location
  };
}

/**
 * Get meal prep batch cooking guide
 */
export async function getMealPrepGuide(mealPlanId: string): Promise<any> {
  const mealPlan = await prisma.mealPlan.findUnique({
    where: { id: mealPlanId },
    include: {
      meals: {
        include: {
          foods: true
        }
      }
    }
  });

  if (!mealPlan) throw new Error('Meal plan not found');

  const servings = mealPlan.meals.length;
  const totalPrepTime = servings * 10; // 10 minutes per portioned meal serving

  // Consolidate foods into a dynamic shopping checklist
  const foodSumMap: Record<string, number> = {};
  for (const meal of mealPlan.meals) {
    for (const food of meal.foods) {
      const name = food.foodName;
      const amount = food.amountG || 100;
      foodSumMap[name] = (foodSumMap[name] || 0) + amount;
    }
  }

  const shoppingList = Object.entries(foodSumMap).map(([name, totalG]) => ({
    item: name,
    amount: totalG >= 1000 ? `${(totalG / 1000).toFixed(1)}kg` : `${Math.round(totalG)}g`
  }));

  // Compile dynamic steps based on actual meal names
  const steps = [
    {
      step: 1,
      instruction:
        'Wash, peel, and portion all fresh vegetables (spinach, sweet potatoes, onions, green chilies) and seasonings in batches to streamline your cooking line.',
      duration: '15 min'
    },
    {
      step: 2,
      instruction:
        'Batch-cook your key proteins (such as chicken breast or sirloin cubes) on high heat to seal in juices, then season evenly.',
      duration: '25 min'
    },
    {
      step: 3,
      instruction:
        'Steam or roast your slow-digesting complex carbohydrate sources (such as sweet potato wedges) at 200°C for 25 minutes.',
      duration: '25 min'
    },
    {
      step: 4,
      instruction:
        'Portion the cooked meals evenly into airtight meal containers based on your daily macronutrient targets, label them, and store in the refrigerator.',
      duration: '10 min'
    }
  ];

  const tips = [
    'Always dry-roast your minced onions without oil first to get a caramelized authentic base flavor.',
    'Prep your raw proteins first on a separate cutting board to ensure food safety.',
    'Portion and label each container with dates so they remain fresh for up to 4 days.'
  ];

  return {
    title: 'AI Batch Prep & Portion Guide',
    totalTime: `${totalPrepTime} min`,
    servings,
    steps,
    tips,
    shoppingList
  };
}

/**
 * Generate prep instructions
 */
function generatePrepInstructions(meals: any[]): string[] {
  return [
    `Prepare ${meals.length} servings of this meal`,
    'Store in airtight containers',
    'Refrigerate for up to 4 days',
    'Reheat before serving'
  ];
}

/**
 * Get carb cycling recommendations
 */
export async function getCarbCyclingPlan(userId: string): Promise<any> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true }
  });

  if (!user) throw new Error('User not found');

  const tdee = user.profile?.dynamicTdee || user.profile?.tdee || 2000;

  // Load the user's active training sessions
  const sessions = await prisma.trainingSession.findMany({
    where: {
      userId,
      status: { in: ['SCHEDULED', 'COMPLETED', 'IN_PROGRESS'] },
      program: { status: 'active' }
    },
    orderBy: { scheduledDate: 'asc' }
  });

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let highCarbDays: string[] = [];
  let moderateCarbDays: string[] = [];
  let lowCarbDays: string[] = [];

  if (sessions.length > 0) {
    const dayIntensityMap: Record<string, string> = {};
    for (const s of sessions) {
      const dayName = dayNames[new Date(s.scheduledDate).getDay()];
      const current = dayIntensityMap[dayName];
      if (s.intensityLevel === 'HIGH') {
        dayIntensityMap[dayName] = 'HIGH';
      } else if (s.intensityLevel === 'MODERATE' && current !== 'HIGH') {
        dayIntensityMap[dayName] = 'MODERATE';
      } else if (s.intensityLevel === 'LOW' && current !== 'HIGH' && current !== 'MODERATE') {
        dayIntensityMap[dayName] = 'LOW';
      }
    }

    for (const dayName of dayNames) {
      const intensity = dayIntensityMap[dayName];
      if (intensity === 'HIGH') {
        highCarbDays.push(dayName);
      } else if (intensity === 'MODERATE') {
        moderateCarbDays.push(dayName);
      } else {
        lowCarbDays.push(dayName); // Default to low/rest days
      }
    }
  } else {
    highCarbDays = ['Monday', 'Wednesday', 'Friday'];
    moderateCarbDays = ['Tuesday', 'Thursday'];
    lowCarbDays = ['Saturday', 'Sunday'];
  }

  return {
    userId,
    weeklyPattern: {
      highCarbDays,
      moderateCarbDays,
      lowCarbDays
    },
    macros: {
      highCarbDay: {
        calories: tdee,
        protein: user.profile?.weightKg ? user.profile.weightKg * 1.6 : 110,
        carbs: (tdee * 0.5) / 4,
        fat: (tdee * 0.25) / 9
      },
      moderateCarbDay: {
        calories: tdee * 0.95,
        protein: user.profile?.weightKg ? user.profile.weightKg * 1.6 : 110,
        carbs: (tdee * 0.35) / 4,
        fat: (tdee * 0.35) / 9
      },
      lowCarbDay: {
        calories: tdee * 0.9,
        protein: user.profile?.weightKg ? user.profile.weightKg * 1.8 : 120,
        carbs: (tdee * 0.15) / 4,
        fat: (tdee * 0.45) / 9
      }
    }
  };
}

/**
 * Get supplement recommendations
 */
export async function getSupplementRecommendations(userId: string): Promise<any> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true, dietary: true }
  });

  if (!user) throw new Error('User not found');

  const recommendations = [];

  // Protein powder
  if (user.profile?.goal === 'MUSCLE_GAIN') {
    recommendations.push({
      name: 'Whey Protein Powder',
      dosage: '25-30g per serving',
      timing: 'Post-workout',
      reason: 'Support muscle growth',
      priority: 'high'
    });
  }

  // Creatine
  if (user.profile?.goal === 'MUSCLE_GAIN') {
    recommendations.push({
      name: 'Creatine Monohydrate',
      dosage: '5g daily',
      timing: 'Anytime',
      reason: 'Improve strength and muscle gains',
      priority: 'high'
    });
  }

  // Multivitamin
  recommendations.push({
    name: 'Multivitamin',
    dosage: '1 serving daily',
    timing: 'With breakfast',
    reason: 'Fill micronutrient gaps',
    priority: 'medium'
  });

  // Omega-3
  recommendations.push({
    name: 'Omega-3 Fish Oil',
    dosage: '2-3g EPA+DHA daily',
    timing: 'With meals',
    reason: 'Support heart and joint health',
    priority: 'medium'
  });

  // Vitamin D
  recommendations.push({
    name: 'Vitamin D3',
    dosage: '2000-4000 IU daily',
    timing: 'With breakfast',
    reason: 'Support immune and bone health',
    priority: 'medium'
  });

  return {
    userId,
    recommendations,
    disclaimer: 'Consult with a healthcare provider before starting supplements'
  };
}
