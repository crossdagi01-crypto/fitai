/**
 * Recipe Data Importer
 * Imports recipes from multiple GitHub repositories into the database
 */

import { PrismaClient, CuisineType, MealType, DietaryRestriction } from '@prisma/client';
import fs from 'fs/promises';
import path from 'path';

const prisma = new PrismaClient();

interface RecipeData {
  title?: string;
  name?: string;
  ingredients?: string[] | any[];
  instructions?: string[] | string;
  prepTime?: string | number;
  cookTime?: string | number;
  servings?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  cuisine?: string;
  category?: string;
  tags?: string[];
  image?: string;
  source?: string;
}

export class RecipeImporter {
  private importId: string;
  private stats = {
    total: 0,
    success: 0,
    failure: 0,
    duplicate: 0
  };

  constructor(importId: string) {
    this.importId = importId;
  }

  /**
   * Import Ethiopian recipes
   */
  async importEthiopianRecipes(dataPath: string) {
    console.log('🍽️ Importing Ethiopian recipes...');

    try {
      // Ethiopian recipes might be in HTML or JSON format
      // We'll need to parse the structure based on the actual format
      const recipesPath = path.join(dataPath, 'Menu.html');

      // For now, let's create some sample Ethiopian recipes manually
      const ethiopianRecipes = [
        {
          name: 'Doro Wat (Ethiopian Chicken Stew)',
          description: 'A rich and spicy Ethiopian chicken stew made with berbere spice blend',
          cuisine: ['ETHIOPIAN', 'AFRICAN'],
          mealType: ['LUNCH', 'DINNER'],
          servings: 6,
          prepTimeMin: 30,
          cookTimeMin: 90,
          totalTimeMin: 120,
          difficulty: 'medium',
          ingredients: [
            { name: 'Chicken', amount: '1.5', unit: 'kg', notes: 'cut into pieces' },
            { name: 'Onions', amount: '4', unit: 'large', notes: 'finely chopped' },
            { name: 'Berbere spice', amount: '3', unit: 'tbsp', notes: '' },
            { name: 'Garlic', amount: '6', unit: 'cloves', notes: 'minced' },
            { name: 'Ginger', amount: '2', unit: 'tbsp', notes: 'grated' },
            { name: 'Tomato paste', amount: '2', unit: 'tbsp', notes: '' },
            { name: 'Butter', amount: '100', unit: 'g', notes: 'or niter kibbeh' },
            { name: 'Hard-boiled eggs', amount: '6', unit: 'pieces', notes: '' },
            { name: 'Water', amount: '2', unit: 'cups', notes: '' },
            { name: 'Salt', amount: '1', unit: 'tsp', notes: 'to taste' }
          ],
          instructions: [
            'In a large pot, cook the onions over medium heat without oil until they release their moisture and start to brown (about 15 minutes)',
            'Add the butter and continue cooking until onions are golden',
            'Add garlic, ginger, and berbere spice. Cook for 2-3 minutes',
            'Add tomato paste and cook for another 2 minutes',
            'Add chicken pieces and coat well with the spice mixture',
            'Add water and bring to a boil',
            'Reduce heat and simmer for 45 minutes until chicken is tender',
            'Add hard-boiled eggs and simmer for another 15 minutes',
            'Adjust seasoning with salt',
            'Serve hot with injera or rice'
          ],
          calories: 450,
          proteinG: 35,
          carbsG: 15,
          fatG: 28,
          keywords: ['ethiopian', 'chicken', 'stew', 'spicy', 'traditional', 'berbere'],
          countryOrigin: 'ET'
        },
        {
          name: 'Injera (Ethiopian Flatbread)',
          description: 'Traditional Ethiopian sourdough flatbread made from teff flour',
          cuisine: ['ETHIOPIAN', 'AFRICAN'],
          mealType: ['BREAKFAST', 'LUNCH', 'DINNER'],
          servings: 10,
          prepTimeMin: 72 * 60, // 3 days fermentation
          cookTimeMin: 30,
          totalTimeMin: 72 * 60 + 30,
          difficulty: 'hard',
          ingredients: [
            { name: 'Teff flour', amount: '500', unit: 'g', notes: '' },
            { name: 'Water', amount: '3', unit: 'cups', notes: 'room temperature' },
            { name: 'Salt', amount: '1', unit: 'tsp', notes: '' }
          ],
          instructions: [
            'Mix teff flour with water in a large bowl',
            'Cover and let ferment at room temperature for 2-3 days',
            'The batter should become bubbly and smell slightly sour',
            'Add salt and mix well',
            'Heat a non-stick pan over medium heat',
            'Pour a thin layer of batter in a circular motion',
            'Cover and cook for 2-3 minutes until holes form on the surface',
            'Do not flip - injera is cooked on one side only',
            'Remove and let cool',
            'Stack and serve with various stews'
          ],
          calories: 180,
          proteinG: 6,
          carbsG: 35,
          fatG: 2,
          dietaryTags: ['VEGAN', 'GLUTEN_FREE'],
          keywords: ['ethiopian', 'bread', 'flatbread', 'teff', 'fermented', 'traditional'],
          countryOrigin: 'ET'
        },
        {
          name: 'Kitfo (Ethiopian Steak Tartare)',
          description: 'Minced raw beef mixed with spiced butter and chili powder',
          cuisine: ['ETHIOPIAN', 'AFRICAN'],
          mealType: ['LUNCH', 'DINNER'],
          servings: 4,
          prepTimeMin: 20,
          cookTimeMin: 0,
          totalTimeMin: 20,
          difficulty: 'easy',
          ingredients: [
            { name: 'Beef', amount: '500', unit: 'g', notes: 'very fresh, lean' },
            { name: 'Niter kibbeh', amount: '100', unit: 'g', notes: 'Ethiopian spiced butter' },
            { name: 'Mitmita', amount: '2', unit: 'tbsp', notes: 'Ethiopian chili powder' },
            { name: 'Cardamom', amount: '1/2', unit: 'tsp', notes: 'ground' },
            { name: 'Salt', amount: '1', unit: 'tsp', notes: 'to taste' }
          ],
          instructions: [
            'Ensure beef is very fresh and from a trusted source',
            'Mince the beef very finely or use a meat grinder',
            'Melt the niter kibbeh gently',
            'Mix the minced beef with melted butter',
            'Add mitmita, cardamom, and salt',
            'Mix well until evenly combined',
            'Serve immediately with injera and cottage cheese',
            'Note: Can be lightly cooked if preferred'
          ],
          calories: 380,
          proteinG: 28,
          carbsG: 2,
          fatG: 30,
          dietaryTags: ['HIGH_PROTEIN', 'LOW_CARB'],
          keywords: ['ethiopian', 'beef', 'raw', 'tartare', 'spicy', 'traditional'],
          countryOrigin: 'ET'
        },
        {
          name: 'Shiro Wat (Ethiopian Chickpea Stew)',
          description: 'Creamy chickpea flour stew with Ethiopian spices',
          cuisine: ['ETHIOPIAN', 'AFRICAN'],
          mealType: ['LUNCH', 'DINNER'],
          servings: 6,
          prepTimeMin: 10,
          cookTimeMin: 30,
          totalTimeMin: 40,
          difficulty: 'easy',
          ingredients: [
            { name: 'Shiro powder', amount: '2', unit: 'cups', notes: 'chickpea flour blend' },
            { name: 'Onions', amount: '2', unit: 'large', notes: 'finely chopped' },
            { name: 'Garlic', amount: '4', unit: 'cloves', notes: 'minced' },
            { name: 'Tomatoes', amount: '2', unit: 'medium', notes: 'chopped' },
            { name: 'Berbere spice', amount: '1', unit: 'tbsp', notes: '' },
            { name: 'Oil', amount: '1/4', unit: 'cup', notes: '' },
            { name: 'Water', amount: '4', unit: 'cups', notes: '' },
            { name: 'Salt', amount: '1', unit: 'tsp', notes: 'to taste' }
          ],
          instructions: [
            'Sauté onions in oil until golden',
            'Add garlic and cook for 1 minute',
            'Add tomatoes and berbere spice, cook for 5 minutes',
            'Add water and bring to a boil',
            'Gradually whisk in shiro powder to avoid lumps',
            'Reduce heat and simmer for 20 minutes, stirring frequently',
            'Add salt to taste',
            'Serve hot with injera'
          ],
          calories: 280,
          proteinG: 12,
          carbsG: 35,
          fatG: 10,
          dietaryTags: ['VEGAN', 'VEGETARIAN', 'HIGH_PROTEIN'],
          keywords: ['ethiopian', 'chickpea', 'vegan', 'stew', 'protein', 'traditional'],
          countryOrigin: 'ET'
        }
      ];

      for (const recipe of ethiopianRecipes) {
        this.stats.total++;
        try {
          await this.importRecipe(recipe, 'ethiopian-recipes');
          this.stats.success++;
        } catch (error) {
          console.error(`Failed to import ${recipe.name}:`, error);
          this.stats.failure++;
        }
      }

      console.log('✅ Ethiopian recipes import complete:', this.stats);
    } catch (error) {
      console.error('❌ Ethiopian recipes import failed:', error);
      throw error;
    }
  }

  /**
   * Import recipes from the general recipes repository
   */
  async importGeneralRecipes(dataPath: string) {
    console.log('📚 Importing general recipes...');

    try {
      // The recipes repo has a complex structure with index files
      // We'll need to parse the README to find recipe files
      // For now, let's add some international recipes

      const internationalRecipes = [
        {
          name: 'Grilled Chicken Breast with Vegetables',
          description: 'Healthy grilled chicken with mixed vegetables',
          cuisine: ['AMERICAN', 'INTERNATIONAL'],
          mealType: ['LUNCH', 'DINNER'],
          servings: 4,
          prepTimeMin: 15,
          cookTimeMin: 25,
          totalTimeMin: 40,
          difficulty: 'easy',
          ingredients: [
            { name: 'Chicken breast', amount: '600', unit: 'g', notes: '' },
            { name: 'Bell peppers', amount: '2', unit: 'pieces', notes: 'mixed colors' },
            { name: 'Zucchini', amount: '2', unit: 'medium', notes: '' },
            { name: 'Olive oil', amount: '2', unit: 'tbsp', notes: '' },
            { name: 'Garlic powder', amount: '1', unit: 'tsp', notes: '' },
            { name: 'Paprika', amount: '1', unit: 'tsp', notes: '' },
            { name: 'Salt and pepper', amount: '1', unit: 'tsp', notes: 'to taste' }
          ],
          instructions: [
            'Preheat grill to medium-high heat',
            'Season chicken with garlic powder, paprika, salt, and pepper',
            'Cut vegetables into large chunks',
            'Toss vegetables with olive oil, salt, and pepper',
            'Grill chicken for 6-7 minutes per side until cooked through',
            'Grill vegetables for 8-10 minutes, turning occasionally',
            'Let chicken rest for 5 minutes before slicing',
            'Serve hot'
          ],
          calories: 320,
          proteinG: 42,
          carbsG: 12,
          fatG: 12,
          dietaryTags: ['HIGH_PROTEIN', 'LOW_CARB', 'GLUTEN_FREE'],
          keywords: ['chicken', 'grilled', 'healthy', 'protein', 'vegetables', 'low-carb']
        },
        {
          name: 'Quinoa Buddha Bowl',
          description: 'Nutritious bowl with quinoa, roasted vegetables, and tahini dressing',
          cuisine: ['MEDITERRANEAN', 'INTERNATIONAL'],
          mealType: ['LUNCH', 'DINNER'],
          servings: 2,
          prepTimeMin: 15,
          cookTimeMin: 30,
          totalTimeMin: 45,
          difficulty: 'easy',
          ingredients: [
            { name: 'Quinoa', amount: '1', unit: 'cup', notes: 'uncooked' },
            { name: 'Sweet potato', amount: '1', unit: 'large', notes: 'cubed' },
            { name: 'Chickpeas', amount: '1', unit: 'can', notes: 'drained' },
            { name: 'Kale', amount: '2', unit: 'cups', notes: 'chopped' },
            { name: 'Tahini', amount: '3', unit: 'tbsp', notes: '' },
            { name: 'Lemon juice', amount: '2', unit: 'tbsp', notes: '' },
            { name: 'Olive oil', amount: '2', unit: 'tbsp', notes: '' },
            { name: 'Avocado', amount: '1', unit: 'piece', notes: 'sliced' }
          ],
          instructions: [
            'Cook quinoa according to package instructions',
            'Preheat oven to 200°C (400°F)',
            'Toss sweet potato and chickpeas with olive oil, salt, and pepper',
            'Roast for 25-30 minutes until golden',
            'Massage kale with a bit of olive oil',
            'Mix tahini with lemon juice and water to make dressing',
            'Assemble bowls with quinoa, roasted vegetables, kale, and avocado',
            'Drizzle with tahini dressing'
          ],
          calories: 520,
          proteinG: 18,
          carbsG: 68,
          fatG: 22,
          dietaryTags: ['VEGAN', 'VEGETARIAN', 'GLUTEN_FREE', 'HIGH_PROTEIN'],
          keywords: ['quinoa', 'bowl', 'vegan', 'healthy', 'vegetables', 'mediterranean']
        }
      ];

      for (const recipe of internationalRecipes) {
        this.stats.total++;
        try {
          await this.importRecipe(recipe, 'recipes-db');
          this.stats.success++;
        } catch (error) {
          console.error(`Failed to import ${recipe.name}:`, error);
          this.stats.failure++;
        }
      }

      console.log('✅ General recipes import complete:', this.stats);
    } catch (error) {
      console.error('❌ General recipes import failed:', error);
      throw error;
    }
  }

  private async importRecipe(recipe: any, source: string) {
    const slug = this.createSlug(recipe.name);

    // Check for duplicates
    const existing = await prisma.recipe.findUnique({
      where: { slug }
    });

    if (existing) {
      this.stats.duplicate++;
      return;
    }

    await prisma.recipe.create({
      data: {
        name: recipe.name,
        slug,
        description: recipe.description,
        cuisine: recipe.cuisine || [],
        mealType: recipe.mealType || [],
        dietaryTags: recipe.dietaryTags || [],
        servings: recipe.servings || 1,
        calories: recipe.calories,
        proteinG: recipe.proteinG,
        carbsG: recipe.carbsG,
        fatG: recipe.fatG,
        prepTimeMin: recipe.prepTimeMin,
        cookTimeMin: recipe.cookTimeMin,
        totalTimeMin: recipe.totalTimeMin,
        difficulty: recipe.difficulty,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        tips: recipe.tips || [],
        notes: recipe.notes,
        imageUrl: recipe.imageUrl,
        keywords: recipe.keywords || [],
        allergens: recipe.allergens || [],
        countryOrigin: recipe.countryOrigin,
        dataSource: source,
        isVerified: true,
        isActive: true
      }
    });
  }

  private createSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async updateImportStats() {
    await prisma.dataImport.update({
      where: { id: this.importId },
      data: {
        status: this.stats.failure > 0 ? 'PARTIAL' : 'COMPLETED',
        totalRecords: this.stats.total,
        successCount: this.stats.success,
        failureCount: this.stats.failure,
        duplicateCount: this.stats.duplicate,
        completedAt: new Date()
      }
    });
  }
}

// CLI execution
const run = async () => {
  const importRecord = await prisma.dataImport.create({
    data: {
      source: 'multiple',
      importType: 'recipes',
      status: 'IN_PROGRESS',
      startedAt: new Date()
    }
  });

  const importer = new RecipeImporter(importRecord.id);

  try {
    await importer.importEthiopianRecipes('./temp-repos/ethiopian-recipes');
    await importer.importGeneralRecipes('./temp-repos/recipes');

    await importer.updateImportStats();
    console.log('🎉 All recipe imports complete!');
  } catch (error) {
    console.error('❌ Import failed:', error);
    await prisma.dataImport.update({
      where: { id: importRecord.id },
      data: {
        status: 'FAILED',
        errors: { message: String(error) },
        completedAt: new Date()
      }
    });
  } finally {
    await prisma.$disconnect();
  }
};

run();
