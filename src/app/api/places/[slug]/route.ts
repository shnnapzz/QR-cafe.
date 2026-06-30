// src/app/api/places/[slug]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  const place = await db.place.findUnique({
    where: { slug: params.slug, isActive: true },
    select: {
      id: true, name: true, slug: true, description: true,
      address: true, workingHours: true, logoUrl: true,
      coverUrl: true, primaryColor: true,
      _count: { select: { reviews: { where: { isVisible: true } } } },
    },
  });
  if (!place) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Track page view
  await db.visitEvent.create({ data: { placeId: place.id, type: 'page_view' } }).catch(() => {});

  // Average rating
  const ratingAgg = await db.review.aggregate({
    where: { placeId: place.id, isVisible: true },
    _avg: { rating: true },
    _count: true,
  });

  return NextResponse.json({
    ...place,
    avgRating: ratingAgg._avg.rating ? Math.round(ratingAgg._avg.rating * 10) / 10 : null,
    reviewCount: ratingAgg._count,
  });
}
