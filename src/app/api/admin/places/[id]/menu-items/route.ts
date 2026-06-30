// src/app/api/admin/places/[id]/menu-items/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAuth().catch(() => null);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const item = await db.menuItem.create({
    data: {
      placeId:     params.id,
      categoryId:  body.categoryId,
      name:        body.name,
      description: body.description,
      price:       body.price,
      imageUrl:    body.imageUrl,
      isAvailable: body.isAvailable ?? true,
      sortOrder:   body.sortOrder ?? 0,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}
