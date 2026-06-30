// src/app/api/admin/places/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const session = await requireAuth().catch(() => null);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const where = session.role === 'ADMIN' ? {} : { ownerId: session.userId };
  const places = await db.place.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { menuItems: true, reviews: true } },
    },
  });
  return NextResponse.json({ places });
}

export async function POST(req: NextRequest) {
  const session = await requireAuth().catch(() => null);
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { name, slug, description, address, workingHours, primaryColor, ownerId } = body;

  if (!name || !slug) {
    return NextResponse.json({ error: 'Название и slug обязательны' }, { status: 400 });
  }

  // Check slug uniqueness
  const existing = await db.place.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: 'Slug уже занят' }, { status: 409 });
  }

  const place = await db.place.create({
    data: { name, slug, description, address, workingHours, primaryColor, ownerId },
  });
  return NextResponse.json({ place }, { status: 201 });
}
