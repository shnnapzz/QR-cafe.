// src/app/api/admin/places/[id]/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAuth().catch(() => null);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const events = await db.visitEvent.groupBy({
    by: ['type'],
    where: { placeId: params.id },
    _count: true,
  });

  const stats: Record<string, number> = {};
  for (const e of events) stats[e.type] = e._count;

  const reviewCount = await db.review.count({ where: { placeId: params.id } });
  const avgRating   = await db.review.aggregate({
    where: { placeId: params.id, isVisible: true },
    _avg: { rating: true },
  });

  // Last 7 days views
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weeklyViews = await db.visitEvent.count({
    where: { placeId: params.id, type: 'page_view', createdAt: { gte: weekAgo } },
  });

  return NextResponse.json({
    total:       stats,
    reviewCount,
    avgRating:   avgRating._avg.rating,
    weeklyViews,
  });
}
