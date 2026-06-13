import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';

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

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = request.nextUrl;

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 10);
  const roles = searchParams.get('roles') ?? undefined;
  const search = searchParams.get('search') ?? undefined;
  const sort = searchParams.get('sort') ?? undefined;

  const where: any = {
    deletedAt: null
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } }
    ];
  }

  if (roles) {
    const rolesArray = String(roles)
      .split(/[.,]/)
      .filter(Boolean)
      .map((r) => r.trim().toUpperCase());

    if (rolesArray.length > 0) {
      where.role = {
        in: rolesArray as UserRole[]
      };
    }
  }

  let orderBy: any = { createdAt: 'desc' };

  if (sort) {
    try {
      const sortItems = JSON.parse(sort) as { id: string; desc: boolean }[];
      if (sortItems.length > 0) {
        const { id, desc } = sortItems[0];
        const direction = desc ? 'desc' : 'asc';

        if (id === 'email') {
          orderBy = { email: direction };
        } else if (id === 'role') {
          orderBy = { role: direction };
        } else if (id === 'created_at' || id === 'createdAt') {
          orderBy = { createdAt: direction };
        } else if (id === 'updated_at' || id === 'updatedAt') {
          orderBy = { updatedAt: direction };
        } else if (id === 'name') {
          orderBy = { name: direction };
        }
      }
    } catch {
      // ignore invalid sort param
    }
  }

  const skip = (page - 1) * limit;

  try {
    const [totalUsers, dbUsers] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy,
        skip,
        take: limit
      })
    ]);

    const users = dbUsers.map(formatDbUser);

    return NextResponse.json({
      success: true,
      time: new Date().toISOString(),
      message: 'Real database records retrieved successfully',
      total_users: totalUsers,
      offset: skip,
      limit,
      users
    });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = `${body.first_name || ''} ${body.last_name || ''}`.trim();

    // Validate role
    let role: UserRole = UserRole.CLIENT;
    if (body.role && Object.values(UserRole).includes(body.role.toUpperCase() as any)) {
      role = body.role.toUpperCase() as UserRole;
    }

    const newUser = await prisma.user.create({
      data: {
        name,
        email: body.email,
        role
      }
    });

    return NextResponse.json(
      {
        success: true,
        message: 'User created successfully',
        user: formatDbUser(newUser)
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
