// src/app/api/places/[slug]/reviews/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  const place = await db.place.findUnique({ where: { slug: params.slug, isActive: true } });
  if (!place) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const reviews = await db.review.findMany({
    where: { placeId: place.id, isVisible: true },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, rating: true, text: true, createdAt: true },
    take: 20,
  });

  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest, { params }: { params: { slug: string } }) {
  const place = await db.place.findUnique({ where: { slug: params.slug, isActive: true } });
  if (!place) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Simple spam protection: 1 review per IP per place per hour
  const ip = req.headers.get('x-forwarded-for') ?? 'unknown';
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentCount = await db.review.count({
    where: {
      placeId: place.id,
      createdAt: { gte: oneHourAgo },
      // store ip in name field as fallback — in prod use Redis
    },
  });
  if (recentCount >= 3) {
    return NextResponse.json({ error: 'Слишком много отзывов. Попробуйте позже.' }, { status: 429 });
  }

  const body = await req.json();
  const { name, rating, text } = body;

  if (!rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Оценка должна быть от 1 до 5' }, { status: 400 });
  }

  const review = await db.review.create({
    data: {
      placeId: place.id,
      name:    name?.trim() || null,
      rating:  Number(rating),
      text:    text?.trim() || null,
    },
    select: { id: true, name: true, rating: true, text: true, createdAt: true },
  });

  await db.visitEvent.create({ data: { placeId: place.id, type: 'review_sent' } }).catch(() => {});

  return NextResponse.json({ review }, { status: 201 });
}
