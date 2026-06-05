import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/admin/system-prompts
 * Get all system prompt templates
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
    const category = searchParams.get('category');
    const country = searchParams.get('country');

    const where: any = {};
    if (category && category !== 'all') {
      // Map frontend category to database category
      let dbCategory = category;
      if (category === 'COACHING') dbCategory = 'COACH_PERSONA';
      else if (category === 'SAFETY_CHECK') dbCategory = 'SAFETY_ANALYSIS';
      else if (category === 'ADAPTATION') dbCategory = 'ADAPTATION_ENGINE';
      where.category = dbCategory;
    }
    if (country && country !== 'all') {
      where.targetCountries = {
        has: country
      };
    }

    const prompts = await prisma.systemPromptTemplate.findMany({
      where,
      orderBy: { updatedAt: 'desc' }
    });

    const mappedPrompts = prompts.map((p) => {
      // Map PromptCategory back to frontend category
      let frontendCategory = p.category as string;
      if (p.category === 'COACH_PERSONA') frontendCategory = 'COACHING';
      else if (p.category === 'SAFETY_ANALYSIS') frontendCategory = 'SAFETY_CHECK';
      else if (p.category === 'ADAPTATION_ENGINE') frontendCategory = 'ADAPTATION';

      // Parse variables JSON for contextVariables
      let contextVariables: string[] = [];
      if (p.variables && typeof p.variables === 'object') {
        const varsObj = p.variables as any;
        if (Array.isArray(varsObj.contextVariables)) {
          contextVariables = varsObj.contextVariables;
        } else if (Array.isArray(varsObj)) {
          contextVariables = varsObj;
        }
      }

      return {
        id: p.id,
        name: p.name,
        category: frontendCategory,
        countryCode: p.targetCountries?.[0] || '',
        systemPrompt: p.basePrompt,
        contextVariables,
        isActive: p.isActive,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
      };
    });

    return NextResponse.json({
      success: true,
      prompts: mappedPrompts,
      total: mappedPrompts.length
    });
  } catch (error: any) {
    logger.error('[SYSTEM_PROMPTS_GET_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch system prompts' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/system-prompts
 * Create a new system prompt template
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
    const { name, category, countryCode, systemPrompt, contextVariables, isActive = true } = body;

    // Validate required fields
    if (!name || !category || !systemPrompt) {
      return NextResponse.json(
        { error: 'Missing required fields: name, category, systemPrompt' },
        { status: 400 }
      );
    }

    // Map UI category to DB category
    let dbCategory = category;
    if (category === 'COACHING') dbCategory = 'COACH_PERSONA';
    else if (category === 'SAFETY_CHECK') dbCategory = 'SAFETY_ANALYSIS';
    else if (category === 'ADAPTATION') dbCategory = 'ADAPTATION_ENGINE';

    const targetCountries = countryCode ? [countryCode] : [];

    const prompt = await prisma.systemPromptTemplate.create({
      data: {
        name,
        category: dbCategory as any,
        basePrompt: systemPrompt,
        variables: { contextVariables: contextVariables || [] },
        targetCountries,
        targetLanguages: ['en'],
        isActive
      }
    });

    logger.info('[SYSTEM_PROMPT_CREATED]', { id: prompt.id });

    return NextResponse.json({
      success: true,
      prompt: {
        id: prompt.id,
        name: prompt.name,
        category,
        countryCode,
        systemPrompt,
        contextVariables: contextVariables || [],
        isActive: prompt.isActive,
        createdAt: prompt.createdAt.toISOString(),
        updatedAt: prompt.updatedAt.toISOString()
      }
    });
  } catch (error: any) {
    logger.error('[SYSTEM_PROMPT_CREATE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create system prompt' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/system-prompts
 * Update an existing system prompt template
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
    const { id, name, category, countryCode, systemPrompt, contextVariables, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing required field: id' }, { status: 400 });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (category !== undefined) {
      let dbCategory = category;
      if (category === 'COACHING') dbCategory = 'COACH_PERSONA';
      else if (category === 'SAFETY_CHECK') dbCategory = 'SAFETY_ANALYSIS';
      else if (category === 'ADAPTATION') dbCategory = 'ADAPTATION_ENGINE';
      updateData.category = dbCategory;
    }
    if (countryCode !== undefined) {
      updateData.targetCountries = countryCode ? [countryCode] : [];
    }
    if (systemPrompt !== undefined) {
      updateData.basePrompt = systemPrompt;
    }
    if (contextVariables !== undefined) {
      updateData.variables = { contextVariables };
    }
    if (isActive !== undefined) {
      updateData.isActive = isActive;
    }

    const prompt = await prisma.systemPromptTemplate.update({
      where: { id },
      data: updateData
    });

    logger.info('[SYSTEM_PROMPT_UPDATED]', { id: prompt.id });

    return NextResponse.json({
      success: true,
      prompt
    });
  } catch (error: any) {
    logger.error('[SYSTEM_PROMPT_UPDATE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update system prompt' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/system-prompts
 * Delete a system prompt template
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

    if (!id) {
      return NextResponse.json({ error: 'Missing required parameter: id' }, { status: 400 });
    }

    await prisma.systemPromptTemplate.delete({
      where: { id }
    });

    logger.info('[SYSTEM_PROMPT_DELETED]', { id });

    return NextResponse.json({
      success: true,
      message: 'System prompt deleted successfully'
    });
  } catch (error: any) {
    logger.error('[SYSTEM_PROMPT_DELETE_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete system prompt' },
      { status: 500 }
    );
  }
}
