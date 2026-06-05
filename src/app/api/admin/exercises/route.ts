import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/admin/exercises
 * Get all exercises with filtering and pagination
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
    const type = searchParams.get('type');
    const category = searchParams.get('category');
    const difficulty = searchParams.get('difficulty');
    const equipment = searchParams.get('equipment');
    const isActive = searchParams.get('isActive');
    const dataSource = searchParams.get('dataSource');

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (type) where.type = type;
    if (category) where.category = category;
    if (difficulty) where.difficulty = difficulty;
    if (equipment) where.equipment = { has: equipment };
    if (isActive !== null) where.isActive = isActive === 'true';
    if (dataSource) where.dataSource = dataSource;

    const [exercises, total] = await Promise.all([
      prisma.exercise.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.exercise.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      exercises,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    logger.error('[EXERCISES_GET_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch exercises' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/exercises
 * Create a new exercise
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
      type,
      category,
      primaryMuscles,
      secondaryMuscles,
      equipment,
      difficulty,
      instructions,
      steps,
      tips,
      videoUrl,
      imageUrl,
      workoutLocation,
      isActive = true
    } = body;

    // Validate required fields
    if (!name || !type || !category || !primaryMuscles) {
      return NextResponse.json(
        { error: 'Missing required fields: name, type, category, primaryMuscles' },
        { status: 400 }
      );
    }

    const slug =
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Math.random().toString(36).substring(2, 7);

    const exercise = await prisma.exercise.create({
      data: {
        name,
        slug,
        notes: description,
        type,
        category,
        primaryMuscles: Array.isArray(primaryMuscles) ? primaryMuscles : [primaryMuscles],
        secondaryMuscles: secondaryMuscles || [],
        equipment: equipment || [],
        difficulty: difficulty || 'BEGINNER',
        instructions: instructions || [],
        steps: steps || [],
        tips: tips || [],
        videoUrl,
        imageUrl,
        workoutLocation: workoutLocation || [],
        isActive
      }
    });

    logger.info('[EXERCISE_CREATED]', { id: exercise.id });

    return NextResponse.json({
      success: true,
      exercise
    });
  } catch (error: any) {
    logger.error('[EXERCISE_CREATE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create exercise' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/exercises
 * Update an existing exercise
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
    const { id, description, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing required field: id' }, { status: 400 });
    }

    const dataToUpdate: any = { ...updateData };
    if (description !== undefined) {
      dataToUpdate.notes = description;
    }

    // Ensure arrays are properly formatted
    if (dataToUpdate.primaryMuscles && !Array.isArray(dataToUpdate.primaryMuscles)) {
      dataToUpdate.primaryMuscles = [dataToUpdate.primaryMuscles];
    }
    if (dataToUpdate.secondaryMuscles && !Array.isArray(dataToUpdate.secondaryMuscles)) {
      dataToUpdate.secondaryMuscles = [dataToUpdate.secondaryMuscles];
    }
    if (dataToUpdate.equipment && !Array.isArray(dataToUpdate.equipment)) {
      dataToUpdate.equipment = [dataToUpdate.equipment];
    }
    if (dataToUpdate.steps && !Array.isArray(dataToUpdate.steps)) {
      dataToUpdate.steps = [dataToUpdate.steps];
    }
    if (dataToUpdate.tips && !Array.isArray(dataToUpdate.tips)) {
      dataToUpdate.tips = [dataToUpdate.tips];
    }
    if (dataToUpdate.workoutLocation && !Array.isArray(dataToUpdate.workoutLocation)) {
      dataToUpdate.workoutLocation = [dataToUpdate.workoutLocation];
    }

    const exercise = await prisma.exercise.update({
      where: { id },
      data: dataToUpdate
    });

    logger.info('[EXERCISE_UPDATED]', { id: exercise.id });

    return NextResponse.json({
      success: true,
      exercise
    });
  } catch (error: any) {
    logger.error('[EXERCISE_UPDATE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update exercise' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/exercises
 * Delete an exercise (soft delete by setting isActive to false)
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
      await prisma.exercise.delete({
        where: { id }
      });
      logger.info('[EXERCISE_DELETED_HARD]', { id });
    } else {
      // Soft delete
      await prisma.exercise.update({
        where: { id },
        data: { isActive: false }
      });
      logger.info('[EXERCISE_DELETED_SOFT]', { id });
    }

    return NextResponse.json({
      success: true,
      message: hardDelete ? 'Exercise permanently deleted' : 'Exercise deactivated'
    });
  } catch (error: any) {
    logger.error('[EXERCISE_DELETE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete exercise' },
      { status: 500 }
    );
  }
}
