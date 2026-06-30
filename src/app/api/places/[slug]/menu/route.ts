// src/app/api/places/[slug]/menu/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  const place = await db.place.findUnique({ where: { slug: params.slug, isActive: true } });
  if (!place) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const categories = await db.category.findMany({
    where: { placeId: place.id },
    orderBy: { sortOrder: 'asc' },
    include: {
      items: {
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true, name: true, description: true,
          price: true, imageUrl: true, isAvailable: true,
        },
      },
    },
  });

  // Track menu view
  await db.visitEvent.create({ data: { placeId: place.id, type: 'menu_view' } }).catch(() => {});

  return NextResponse.json({ categories });
}
