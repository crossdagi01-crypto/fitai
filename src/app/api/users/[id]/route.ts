import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';

type Params = { params: Promise<{ id: string }> };

function formatDbUser(dbUser: any) {
  const nameParts = (dbUser.name || '').trim().split(/\s+/);
  const first_name = nameParts[0] || '';
  const last_name = nameParts.slice(1).join(' ') || '';

  return {
    id: dbUser.id,
    first_name,
    last_name,
    email: dbUser.email,
    phone: '',
    status: dbUser.deletedAt ? 'Inactive' : 'Active',
    role: dbUser.role,
    created_at: dbUser.createdAt.toISOString(),
    updated_at: dbUser.updatedAt.toISOString()
  };
}

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const name = `${body.first_name || ''} ${body.last_name || ''}`.trim();

    // Validate role
    let role: UserRole = UserRole.CLIENT;
    if (body.role && Object.values(UserRole).includes(body.role.toUpperCase() as any)) {
      role = body.role.toUpperCase() as UserRole;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        name,
        email: body.email,
        role
      }
    });

    return NextResponse.json({
      success: true,
      message: 'User updated successfully',
      user: formatDbUser(updatedUser)
    });
  } catch (err: any) {
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Perform soft deletion transaction
    await prisma.$transaction([
      prisma.account.deleteMany({ where: { userId: id } }),
      prisma.session.deleteMany({ where: { userId: id } }),
      prisma.user.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          email: `deleted_${id}_${Date.now()}@fitlife.deleted`
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (err: any) {
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
