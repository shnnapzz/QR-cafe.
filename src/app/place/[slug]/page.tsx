// src/app/place/[slug]/page.tsx
// Главная публичная страница заведения — открывается по QR коду

import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import PlaceClient from './PlaceClient';
import type { Metadata } from 'next';

interface Props { params: { slug: string } }

async function getPlace(slug: string) {
  const place = await db.place.findUnique({
    where: { slug, isActive: true },
    include: {
      categories: {
        orderBy: { sortOrder: 'asc' },
        include: {
          items: {
            where: { isAvailable: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
      promotions: {
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      },
      reviews: {
        where: { isVisible: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });
  return place;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const place = await db.place.findUnique({ where: { slug: params.slug } });
  return {
    title:       place ? `${place.name} — QR Cafe` : 'QR Cafe',
    description: place?.description ?? undefined,
    themeColor:  place?.primaryColor ?? '#2d6478',
  };
}

export default async function PlacePage({ params }: Props) {
  const place = await getPlace(params.slug);
  if (!place) notFound();

  // Track page view server-side
  await db.visitEvent.create({
    data: { placeId: place.id, type: 'page_view' },
  }).catch(() => {});

  // Avg rating
  const ratingAgg = await db.review.aggregate({
    where: { placeId: place.id, isVisible: true },
    _avg: { rating: true },
    _count: true,
  });

  const placeData = {
    ...place,
    avgRating:   ratingAgg._avg.rating,
    reviewCount: ratingAgg._count,
    // Serialize Decimal to string for JSON
    categories:  place.categories.map(cat => ({
      ...cat,
      items: cat.items.map(item => ({
        ...item,
        price: item.price.toString(),
      })),
    })),
  };

  return <PlaceClient place={placeData} />;
}
