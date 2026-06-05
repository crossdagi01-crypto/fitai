import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/admin/recipes
 * Get all recipes with filtering and pagination
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin only' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search');
    const cuisine = searchParams.get('cuisine');
    const mealType = searchParams.get('mealType');
    const isActive = searchParams.get('isActive');
    const dataSource = searchParams.get('dataSource');

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (cuisine) where.cuisine = { has: cuisine };
    if (mealType) where.mealType = { has: mealType };
    if (isActive !== null) where.isActive = isActive === 'true';
    if (dataSource) where.dataSource = dataSource;

    const [recipes, total] = await Promise.all([
      prisma.recipe.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.recipe.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      recipes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    logger.error('[RECIPES_GET_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch recipes' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/recipes
 * Create a new recipe
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin only' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      description,
      cuisine,
      mealType,
      servings,
      prepTimeMin,
      cookTimeMin,
      calories,
      proteinG,
      carbsG,
      fatG,
      fiberG,
      ingredients,
      instructions,
      dietaryTags,
      allergens,
      imageUrl,
      sourceUrl,
      isActive = true
    } = body;

    // Validate required fields
    if (!name || !cuisine || !mealType || !ingredients || !instructions) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const recipe = await prisma.recipe.create({
      data: {
        name,
        slug:
          name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') +
          '-' +
          Math.random().toString(36).substring(2, 7),
        description,
        cuisine: Array.isArray(cuisine) ? cuisine : [cuisine],
        mealType: Array.isArray(mealType) ? mealType : [mealType],
        servings: servings || 1,
        prepTimeMin: prepTimeMin || 0,
        cookTimeMin: cookTimeMin || 0,
        calories: calories || 0,
        proteinG: proteinG || 0,
        carbsG: carbsG || 0,
        fatG: fatG || 0,
        fiberG: fiberG || 0,
        ingredients: Array.isArray(ingredients) ? ingredients : [ingredients],
        instructions: Array.isArray(instructions) ? instructions : [instructions],
        dietaryTags: dietaryTags || [],
        allergens: allergens || [],
        imageUrl,
        sourceUrl,
        isActive
      }
    });

    logger.info('[RECIPE_CREATED]', { id: recipe.id });

    return NextResponse.json({
      success: true,
      recipe
    });
  } catch (error: any) {
    logger.error('[RECIPE_CREATE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create recipe' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/recipes
 * Update an existing recipe
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin only' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing required field: id' }, { status: 400 });
    }

    // Ensure arrays are properly formatted
    if (updateData.cuisine && !Array.isArray(updateData.cuisine)) {
      updateData.cuisine = [updateData.cuisine];
    }
    if (updateData.mealType && !Array.isArray(updateData.mealType)) {
      updateData.mealType = [updateData.mealType];
    }
    if (updateData.ingredients && !Array.isArray(updateData.ingredients)) {
      updateData.ingredients = [updateData.ingredients];
    }
    if (updateData.instructions && !Array.isArray(updateData.instructions)) {
      updateData.instructions = [updateData.instructions];
    }

    const recipe = await prisma.recipe.update({
      where: { id },
      data: updateData
    });

    logger.info('[RECIPE_UPDATED]', { id: recipe.id });

    return NextResponse.json({
      success: true,
      recipe
    });
  } catch (error: any) {
    logger.error('[RECIPE_UPDATE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update recipe' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/recipes
 * Delete a recipe (soft delete by setting isActive to false)
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin only' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const hardDelete = searchParams.get('hard') === 'true';

    if (!id) {
      return NextResponse.json({ error: 'Missing required parameter: id' }, { status: 400 });
    }

    if (hardDelete) {
      // Permanent delete
      await prisma.recipe.delete({
        where: { id }
      });
      logger.info('[RECIPE_DELETED_HARD]', { id });
    } else {
      // Soft delete
      await prisma.recipe.update({
        where: { id },
        data: { isActive: false }
      });
      logger.info('[RECIPE_DELETED_SOFT]', { id });
    }

    return NextResponse.json({
      success: true,
      message: hardDelete ? 'Recipe permanently deleted' : 'Recipe deactivated'
    });
  } catch (error: any) {
    logger.error('[RECIPE_DELETE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete recipe' },
      { status: 500 }
    );
  }
}
